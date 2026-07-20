"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SymbolIndex = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const parser_1 = require("./parser");
const utils_1 = require("./utils");
class SymbolIndex {
    constructor() {
        this.symbolMap = new Map();
        this.fileSymbols = new Map();
        this.fileMap = new Map();
        this.isBuilt = false;
        this.buildPromise = null;
        this.disposables = [];
    }
    dispose() {
        for (const d of this.disposables)
            d.dispose();
    }
    async ensureBuilt() {
        if (this.isBuilt)
            return;
        if (this.buildPromise)
            return this.buildPromise;
        this.buildPromise = this.rebuild();
        return this.buildPromise;
    }
    async rebuild() {
        this.isBuilt = false;
        this.buildPromise = this.buildInternal();
        return this.buildPromise;
    }
    async buildInternal() {
        const files = await vscode.workspace.findFiles('**/*.{BAS,bas,J86,j86}', '{**/node_modules/**,**/.git/**,**/out/**}');
        this.symbolMap.clear();
        this.fileSymbols.clear();
        this.fileMap.clear();
        for (const uri of files) {
            const name = path.basename(uri.fsPath).toLowerCase();
            this.fileMap.set(name, uri);
        }
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Window,
            title: 'Indexing Synthesis Basic symbols...'
        }, async (progress) => {
            const total = files.length;
            for (let idx = 0; idx < total; idx++) {
                const uri = files[idx];
                if (idx % 20 === 0) {
                    progress.report({ increment: 100 * 20 / total, message: `${idx}/${total}` });
                }
                await this.indexFile(uri);
            }
        });
        this.isBuilt = true;
        this.buildPromise = null;
    }
    decodeFileContent(raw) {
        if (typeof TextDecoder !== 'undefined') {
            try {
                return new TextDecoder('windows-1250').decode(raw);
            }
            catch { /* TextDecoder not available or encoding unsupported */ }
        }
        return Buffer.from(raw).toString('latin1');
    }
    async indexFile(uri) {
        try {
            const raw = await vscode.workspace.fs.readFile(uri);
            const content = this.decodeFileContent(raw);
            const { symbols, includes } = (0, parser_1.parseFile)(content, uri);
            this.fileSymbols.set(uri.fsPath.toLowerCase(), { uri, symbols, includes });
            for (const sym of symbols) {
                const key = (0, utils_1.normalizeName)(sym.name);
                if (!this.symbolMap.has(key)) {
                    this.symbolMap.set(key, []);
                }
                const entries = this.symbolMap.get(key);
                if (!entries.some(e => e.uri.fsPath === uri.fsPath && e.symbol.line === sym.line)) {
                    entries.push({ symbol: sym, uri });
                }
            }
        }
        catch {
        }
    }
    reindexFile(uri) {
        const oldPath = uri.fsPath.toLowerCase();
        const oldSymbols = this.fileSymbols.get(oldPath);
        if (oldSymbols) {
            for (const sym of oldSymbols.symbols) {
                const key = (0, utils_1.normalizeName)(sym.name);
                const entries = this.symbolMap.get(key);
                if (entries) {
                    const idx = entries.findIndex(e => e.uri.fsPath === uri.fsPath && e.symbol.line === sym.line);
                    if (idx >= 0)
                        entries.splice(idx, 1);
                    if (entries.length === 0)
                        this.symbolMap.delete(key);
                }
            }
        }
        const name = path.basename(uri.fsPath).toLowerCase();
        this.fileMap.set(name, uri);
        this.indexFile(uri);
    }
    removeFile(uri) {
        const oldPath = uri.fsPath.toLowerCase();
        const oldSymbols = this.fileSymbols.get(oldPath);
        if (oldSymbols) {
            for (const sym of oldSymbols.symbols) {
                const key = (0, utils_1.normalizeName)(sym.name);
                const entries = this.symbolMap.get(key);
                if (entries) {
                    const idx = entries.findIndex(e => e.uri.fsPath === uri.fsPath && e.symbol.line === sym.line);
                    if (idx >= 0)
                        entries.splice(idx, 1);
                    if (entries.length === 0)
                        this.symbolMap.delete(key);
                }
            }
            this.fileSymbols.delete(oldPath);
        }
        const name = path.basename(uri.fsPath).toLowerCase();
        this.fileMap.delete(name);
    }
    getSymbolEntries(name) {
        return this.symbolMap.get((0, utils_1.normalizeName)(name)) || [];
    }
    getFileSymbols(uri) {
        return this.fileSymbols.get(uri.fsPath.toLowerCase())?.symbols || [];
    }
    getAllSymbols() {
        const result = [];
        for (const entries of this.symbolMap.values()) {
            result.push(...entries);
        }
        return result;
    }
    getBlockAtLine(uri, lineNumber) {
        const symbols = this.getFileSymbols(uri);
        for (const sym of symbols) {
            if (sym.kind === 'sub' || sym.kind === 'function' || sym.kind === 'def') {
                if (sym.line <= lineNumber && (sym.endLine === null || sym.endLine >= lineNumber)) {
                    return sym.name;
                }
            }
        }
        return null;
    }
    bestEntry(entries, currentUri) {
        if (entries.length === 0)
            return undefined;
        if (entries.length === 1)
            return entries[0];
        const currentPath = currentUri?.fsPath.toLowerCase();
        const scored = entries.map(e => {
            const hasBody = e.symbol.endLine !== null;
            const isCurrentFile = currentPath ? e.uri.fsPath.toLowerCase() === currentPath : false;
            const isNotExternal = e.symbol.scope !== 'external';
            const isImpl = e.symbol.kind === 'sub' || e.symbol.kind === 'function';
            const blockSize = hasBody ? (e.symbol.endLine - e.symbol.line) : 0;
            let score;
            if (isImpl && hasBody && isCurrentFile)
                score = 0;
            else if (isImpl && hasBody)
                score = 1;
            else if (hasBody && isCurrentFile)
                score = 2;
            else if (hasBody)
                score = 3;
            else if (isNotExternal && isCurrentFile)
                score = 4;
            else if (isNotExternal)
                score = 5;
            else if (isCurrentFile)
                score = 6;
            else
                score = 7;
            return { entry: e, score, blockSize };
        });
        // Primary: lower score wins. Secondary tiebreaker: larger block wins
        // (a stub has very few lines; the real implementation has many more).
        scored.sort((a, b) => a.score !== b.score ? a.score - b.score : b.blockSize - a.blockSize);
        return scored[0].entry;
    }
    resolveDefinition(name, currentUri, currentLine) {
        const entries = this.getSymbolEntries(name);
        // 1. Local/returnType in current block
        if (currentUri && currentLine) {
            const currentBlock = this.getBlockAtLine(currentUri, currentLine);
            if (currentBlock) {
                const localInBlock = entries.find(e => e.uri.fsPath.toLowerCase() === currentUri.fsPath.toLowerCase() &&
                    (e.symbol.kind === 'local' || e.symbol.kind === 'returnType') &&
                    e.symbol.containingBlock === currentBlock);
                if (localInBlock)
                    return localInBlock;
            }
            // 2. Label in current file
            const labelInFile = entries.find(e => e.uri.fsPath.toLowerCase() === currentUri.fsPath.toLowerCase() &&
                e.symbol.kind === 'label');
            if (labelInFile)
                return labelInFile;
        }
        // 3. Public symbol in workspace
        if (entries.length > 0) {
            const pub = this.bestEntry(entries.filter(e => e.symbol.scope === 'public'), currentUri);
            if (pub)
                return pub;
            // 4. Private symbol in current file
            if (currentUri) {
                const sameFilePrivate = this.bestEntry(entries.filter(e => e.uri.fsPath.toLowerCase() === currentUri.fsPath.toLowerCase()
                    && e.symbol.scope === 'private'), currentUri);
                if (sameFilePrivate)
                    return sameFilePrivate;
            }
        }
        // 5. Any exact-name symbol (before trying name variants)
        if (entries.length > 0) {
            return this.bestEntry(entries, currentUri) || entries[0];
        }
        // 6. Name variants (with/without ? and $) — only as fallback
        for (const nameVariant of this.generateNameVariants(name)) {
            if (nameVariant === name.toLowerCase())
                continue;
            const variantEntries = this.symbolMap.get(nameVariant);
            if (variantEntries) {
                const pubVariant = this.bestEntry(variantEntries.filter(e => e.symbol.scope === 'public'), currentUri);
                if (pubVariant)
                    return pubVariant;
                if (currentUri) {
                    const privVariant = this.bestEntry(variantEntries.filter(e => e.uri.fsPath.toLowerCase() === currentUri.fsPath.toLowerCase()
                        && e.symbol.scope === 'private'), currentUri);
                    if (privVariant)
                        return privVariant;
                }
            }
        }
        // 7. Module suffix resolution (MODULE.foo → foo)
        if (name.includes('.')) {
            const dotIndex = name.lastIndexOf('.');
            const suffix = name.substring(dotIndex + 1);
            if (suffix) {
                const suffixEntries = this.symbolMap.get((0, utils_1.normalizeName)(suffix));
                if (suffixEntries) {
                    const pubSuffix = this.bestEntry(suffixEntries.filter(e => e.symbol.scope === 'public'), currentUri);
                    if (pubSuffix)
                        return pubSuffix;
                    return this.bestEntry(suffixEntries, currentUri) || suffixEntries[0];
                }
            }
        }
        // 8. Fallback (safety net, normally unreachable after step 5)
        if (entries.length > 0) {
            return this.bestEntry(entries, currentUri) || entries[0];
        }
        return undefined;
    }
    generateNameVariants(name) {
        const lower = name.toLowerCase();
        const variants = [];
        if (lower.startsWith('?')) {
            variants.push(lower.substring(1));
        }
        else {
            variants.push('?' + lower);
        }
        if (lower.endsWith('$')) {
            variants.push(lower.substring(0, lower.length - 1));
        }
        else {
            variants.push(lower + '$');
        }
        return variants;
    }
    async findReferences(name) {
        const locations = [];
        const normalized = (0, utils_1.normalizeName)(name);
        const entries = this.getSymbolEntries(name);
        const seen = new Set();
        for (const entry of entries) {
            const pos = new vscode.Position(entry.symbol.line - 1, Math.max(0, entry.symbol.column - 1));
            const key = `${entry.uri.fsPath}:${pos.line}:${pos.character}`;
            if (!seen.has(key)) {
                seen.add(key);
                locations.push(new vscode.Location(entry.uri, pos));
            }
        }
        for (const [filePath, fileSym] of this.fileSymbols) {
            try {
                const raw = await vscode.workspace.fs.readFile(fileSym.uri);
                const content = this.decodeFileContent(raw);
                const lines = content.split('\n');
                for (let i = 0; i < lines.length; i++) {
                    const stripped = lines[i].split('!')[0];
                    const escaped = (0, utils_1.escapeRegex)(normalized);
                    const regex = new RegExp(`(?<![a-zA-Z0-9_.?$%])${escaped}(?![a-zA-Z0-9_.?$%])`, 'gi');
                    let match;
                    while ((match = regex.exec(stripped)) !== null) {
                        const matchIndex = match.index;
                        const key = `${filePath}:${i}:${matchIndex}`;
                        const isDecl = entries.some(e => e.uri.fsPath.toLowerCase() === filePath.toLowerCase()
                            && e.symbol.line === i + 1
                            && Math.abs(e.symbol.column - 1 - matchIndex) <= 2);
                        if (!isDecl && !seen.has(key)) {
                            seen.add(key);
                            locations.push(new vscode.Location(fileSym.uri, new vscode.Position(i, matchIndex)));
                        }
                    }
                }
            }
            catch {
                continue;
            }
        }
        return locations;
    }
    resolveInclude(filename) {
        const lower = filename.toLowerCase();
        if (path.extname(lower))
            return this.fileMap.get(lower);
        for (const ext of ['.j86', '.bas']) {
            const hit = this.fileMap.get(lower + ext);
            if (hit)
                return hit;
        }
        return undefined;
    }
    getFileUri(filename) {
        return this.fileMap.get(filename.toLowerCase());
    }
}
exports.SymbolIndex = SymbolIndex;
//# sourceMappingURL=symbolIndex.js.map