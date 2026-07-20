"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseFile = parseFile;
const utils_1 = require("./utils");
const SUB_PATTERN = /^sub\s+([\w.?$]+)\s*(?:\(([^)]*)\))?\s*((?:(?:public|external|private|recursive|static)\s*)+)?\s*$/i;
const DEF_PATTERN = /^def\s+(\??[\w.$]+)\s*(?:\(([^)]*)\))?\s*((?:(?:public|external|private|recursive|static)\s*)+)?\s*$/i;
const FUNC_PATTERN = /^function\s+(\??[\w.$]+)\s*(?:\(([^)]*)\))?\s*((?:(?:public|external|private|recursive|static)\s*)+)?\s*$/i;
const INCLUDE_PATTERN = /^%include\s+(\S+)/i;
const LOCAL_VAR_LINE = /^(integer(\s*\*\s*[124])?|string|real)\s+(.+)$/i;
const GLOBAL_VAR_LINE = /^(integer(\s*\*\s*[124])?|string|real)\s+(global|external|public)\s+(.+)$/i;
const VAR_NAME_PIECE = /^([\w.$?%]+)\s*(?:\(([^)]*)\))?\s*$/;
const DIM_PATTERN = /^dim\s+(.+)$/i;
const LABEL_PATTERN = /^([\w.$]+)\s*:\s*$/;
// Block-end markers. SUB closes with END SUB. FUNCTION closes with END FUNCTION or FEND.
// DEF closes with FEND (Synthesis BASIC convention; END DEF is tolerated as fallback).
const END_SUB = /^end\s+sub\b/i;
const END_FUNCTION = /^end\s+function\b/i;
const END_DEF = /^end\s+def\b/i;
const FEND = /^fend\b/i;
function normalizeScope(scope) {
    if (!scope)
        return 'private';
    const s = scope.toLowerCase();
    if (/\bpublic\b/.test(s))
        return 'public';
    if (/\bexternal\b/.test(s))
        return 'external';
    if (/\bglobal\b/.test(s))
        return 'public';
    return 'private';
}
function buildLogicalLines(rawLines) {
    const result = [];
    let i = 0;
    while (i < rawLines.length) {
        const parts = [];
        const columnOffsets = [];
        const startLine = i + 1;
        let offset = 0;
        while (i < rawLines.length) {
            const stripped = (0, utils_1.stripComments)(rawLines[i]);
            const trimmed = stripped.trimEnd();
            if (trimmed.endsWith('\\')) {
                const part = trimmed.substring(0, trimmed.length - 1).trim();
                if (part) {
                    parts.push(part);
                    columnOffsets.push(offset);
                    offset += part.length + 1;
                }
                i++;
            }
            else {
                const part = trimmed.trim();
                if (part) {
                    parts.push(part);
                    columnOffsets.push(offset);
                }
                i++;
                break;
            }
        }
        const text = parts.join(' ');
        if (text) {
            result.push({ text, startLine, columnOffsets });
        }
    }
    return result;
}
function splitVarList(varList) {
    const result = [];
    const parts = varList.split(',');
    for (const part of parts) {
        const trimmed = part.trim();
        const m = VAR_NAME_PIECE.exec(trimmed);
        if (m) {
            result.push({ name: m[1], arraySize: m[2]?.trim() || null });
        }
    }
    return result;
}
// Find the position of `name` in `text` starting at `fromIndex`, using identifier
// word-boundaries so that "i" inside "integer" or "index" is not picked up.
function findNamePos(text, name, fromIndex) {
    if (!name)
        return -1;
    const escaped = (0, utils_1.escapeRegex)(name);
    const regex = new RegExp(`(?<![\\w.$?%])${escaped}(?![\\w.$?%])`, 'g');
    regex.lastIndex = Math.max(0, fromIndex);
    const m = regex.exec(text);
    if (m)
        return m.index;
    return text.indexOf(name, fromIndex);
}
function resolveLine(ll, namePosInText) {
    if (ll.columnOffsets.length <= 1)
        return ll.startLine;
    for (let i = 0; i < ll.columnOffsets.length; i++) {
        const start = ll.columnOffsets[i];
        const end = i + 1 < ll.columnOffsets.length ? ll.columnOffsets[i + 1] - 1 : ll.text.length;
        if (namePosInText >= start && namePosInText <= end) {
            return ll.startLine + i;
        }
    }
    return ll.startLine;
}
function parseFile(text, uri) {
    const rawLines = text.split('\n');
    const logicalLines = buildLogicalLines(rawLines);
    const symbols = [];
    const includes = [];
    let currentBlock = null;
    const pendingBlockSymbols = [];
    for (const ll of logicalLines) {
        const stripped = ll.text;
        if (!stripped)
            continue;
        const lower = stripped.toLowerCase();
        const inclMatch = INCLUDE_PATTERN.exec(stripped);
        if (inclMatch) {
            includes.push(inclMatch[1]);
            continue;
        }
        // Determine which kind of END marker (if any) this line is.
        // FEND closes either DEF or FUNCTION. END SUB only closes SUB.
        // END FUNCTION only closes FUNCTION. END DEF (rare) closes DEF.
        let endKind = null;
        if (END_SUB.test(stripped))
            endKind = 'sub';
        else if (END_FUNCTION.test(stripped))
            endKind = 'function';
        else if (END_DEF.test(stripped))
            endKind = 'def';
        else if (FEND.test(stripped))
            endKind = 'fend';
        if (endKind !== null) {
            if (pendingBlockSymbols.length > 0) {
                const top = pendingBlockSymbols[pendingBlockSymbols.length - 1];
                const matches = endKind === 'fend' ? (top.kind === 'def' || top.kind === 'function') :
                    top.kind === endKind;
                if (matches) {
                    top.endLine = ll.startLine;
                    pendingBlockSymbols.pop();
                }
                else {
                    // Mismatched END marker — recover by closing the current block
                    // anyway so subsequent symbols don't get attached to a stale block.
                    top.endLine = ll.startLine;
                    pendingBlockSymbols.pop();
                }
            }
            const newTop = pendingBlockSymbols[pendingBlockSymbols.length - 1];
            currentBlock = newTop
                ? { name: newTop.name, kind: newTop.kind }
                : null;
            continue;
        }
        if (!currentBlock && lower.startsWith('sub ')) {
            const m = SUB_PATTERN.exec(stripped);
            if (m) {
                const sym = {
                    name: m[1],
                    kind: 'sub',
                    scope: normalizeScope(m[3]),
                    params: m[2]?.trim() || null,
                    returnType: null,
                    line: ll.startLine,
                    column: stripped.indexOf(m[1]) + 1,
                    filePath: uri.fsPath,
                    containingBlock: null,
                    arraySize: null,
                    endLine: null
                };
                symbols.push(sym);
                pendingBlockSymbols.push(sym);
                currentBlock = { name: m[1], kind: 'sub' };
                continue;
            }
        }
        if (!currentBlock && lower.startsWith('def ')) {
            const m = DEF_PATTERN.exec(stripped);
            if (m) {
                const sym = {
                    name: m[1],
                    kind: 'def',
                    scope: normalizeScope(m[3]),
                    params: m[2]?.trim() || null,
                    returnType: null,
                    line: ll.startLine,
                    column: stripped.indexOf(m[1]) + 1,
                    filePath: uri.fsPath,
                    containingBlock: null,
                    arraySize: null,
                    endLine: null
                };
                symbols.push(sym);
                pendingBlockSymbols.push(sym);
                currentBlock = { name: m[1], kind: 'def' };
                continue;
            }
        }
        if (!currentBlock && lower.startsWith('function ')) {
            const m = FUNC_PATTERN.exec(stripped);
            if (m) {
                const sym = {
                    name: m[1],
                    kind: 'function',
                    scope: normalizeScope(m[3]),
                    params: m[2]?.trim() || null,
                    returnType: null,
                    line: ll.startLine,
                    column: stripped.indexOf(m[1]) + 1,
                    filePath: uri.fsPath,
                    containingBlock: null,
                    arraySize: null,
                    endLine: null
                };
                symbols.push(sym);
                pendingBlockSymbols.push(sym);
                currentBlock = { name: m[1], kind: 'function' };
                continue;
            }
        }
        const globalMatch = GLOBAL_VAR_LINE.exec(stripped);
        if (globalMatch) {
            const typeName = globalMatch[1];
            const scope = normalizeScope(globalMatch[3]);
            const varList = globalMatch[4];
            const names = splitVarList(varList);
            let searchFrom = stripped.length - varList.length;
            for (const { name, arraySize } of names) {
                const namePos = findNamePos(stripped, name, searchFrom);
                const lineNum = resolveLine(ll, namePos);
                symbols.push({
                    name,
                    kind: 'global',
                    scope,
                    params: null,
                    returnType: typeName,
                    line: lineNum,
                    column: namePos + 1,
                    filePath: uri.fsPath,
                    containingBlock: null,
                    arraySize: arraySize || null,
                    endLine: null
                });
                searchFrom = namePos + name.length;
            }
            continue;
        }
        const dimMatch = DIM_PATTERN.exec(stripped);
        if (dimMatch) {
            const dimExpr = dimMatch[1];
            const dimNames = splitVarList(dimExpr);
            let searchFrom = stripped.length - dimExpr.length;
            for (const { name, arraySize } of dimNames) {
                const namePos = findNamePos(stripped, name, searchFrom);
                const lineNum = resolveLine(ll, namePos);
                symbols.push({
                    name,
                    kind: currentBlock ? 'local' : 'global',
                    scope: currentBlock ? 'private' : 'public',
                    params: null,
                    returnType: null,
                    line: lineNum,
                    column: namePos + 1,
                    filePath: uri.fsPath,
                    containingBlock: currentBlock?.name || null,
                    arraySize: arraySize || null,
                    endLine: null
                });
                searchFrom = namePos + name.length;
            }
            continue;
        }
        // Top-level variable declaration (type without global keyword, outside any block)
        if (!currentBlock && !lower.includes('global')) {
            const topMatch = LOCAL_VAR_LINE.exec(stripped);
            if (topMatch) {
                const typeName = topMatch[1];
                const varList = topMatch[3];
                const names = splitVarList(varList);
                let searchFrom = stripped.length - varList.length;
                for (const { name, arraySize } of names) {
                    const namePos = findNamePos(stripped, name, searchFrom);
                    const lineNum = resolveLine(ll, namePos);
                    symbols.push({
                        name,
                        kind: 'global',
                        scope: 'public',
                        params: null,
                        returnType: typeName,
                        line: lineNum,
                        column: namePos + 1,
                        filePath: uri.fsPath,
                        containingBlock: null,
                        arraySize: arraySize || null,
                        endLine: null
                    });
                    searchFrom = namePos + name.length;
                }
                continue;
            }
        }
        if (currentBlock && !lower.includes('global')) {
            const localMatch = LOCAL_VAR_LINE.exec(stripped);
            if (localMatch) {
                const typeName = localMatch[1];
                const varList = localMatch[3];
                const names = splitVarList(varList);
                let searchFrom = stripped.length - varList.length;
                for (const { name, arraySize } of names) {
                    const blockName = currentBlock.name;
                    const kind = (name === blockName || '?' + name === blockName)
                        ? 'returnType' : 'local';
                    const namePos = findNamePos(stripped, name, searchFrom);
                    const lineNum = resolveLine(ll, namePos);
                    symbols.push({
                        name,
                        kind,
                        scope: 'private',
                        params: null,
                        returnType: typeName,
                        line: lineNum,
                        column: namePos + 1,
                        filePath: uri.fsPath,
                        containingBlock: blockName,
                        arraySize: arraySize || null,
                        endLine: null
                    });
                    searchFrom = namePos + name.length;
                }
                continue;
            }
        }
        if (LABEL_PATTERN.test(stripped)) {
            const m = LABEL_PATTERN.exec(stripped);
            // Real Synthesis BASIC labels live at column 1 of the original line.
            // Indented "name:" sequences are not labels (avoid false positives
            // from inline expressions trimmed during logical-line building).
            const rawLine = rawLines[ll.startLine - 1] ?? '';
            const startsAtCol1 = rawLine.length > 0 && !/^\s/.test(rawLine);
            if (m && startsAtCol1) {
                symbols.push({
                    name: m[1],
                    kind: 'label',
                    scope: 'private',
                    params: null,
                    returnType: null,
                    line: ll.startLine,
                    column: 1,
                    filePath: uri.fsPath,
                    containingBlock: currentBlock?.name || null,
                    arraySize: null,
                    endLine: null
                });
                continue;
            }
        }
    }
    return { symbols, includes };
}
//# sourceMappingURL=parser.js.map