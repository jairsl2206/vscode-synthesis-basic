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
exports.SynthesisCompletionProvider = void 0;
const vscode = __importStar(require("vscode"));
const BASIC_KEYWORDS = [
    'SUB', 'END SUB', 'FUNCTION', 'FEND', 'END FUNCTION', 'DEF', 'END DEF', 'DEF FN',
    'IF', 'THEN', 'ELSE', 'ELSEIF', 'ENDIF', 'BEGIN', 'END',
    'FOR', 'TO', 'STEP', 'NEXT',
    'WHILE', 'WEND',
    'GOTO', 'GOSUB', 'RETURN', 'CALL', 'EXIT SUB', 'EXIT FUNCTION',
    'DIM', 'GLOBAL', 'LOCAL', 'STATIC', 'PUBLIC', 'PRIVATE', 'EXTERNAL',
    'ON ERROR GOTO', 'ON ASYNC ERROR CALL', 'RESUME', 'RESUME RETRY',
    'AND', 'OR', 'NOT', 'XOR', 'MOD', 'IMP', 'EQV',
    'TRUE', 'FALSE', 'NULL', 'OK', 'CANCEL', 'FALLA',
    'STRING', 'INTEGER*1', 'INTEGER*2', 'INTEGER*4', 'REAL',
    'COMMON', 'CHAIN',
    '%INCLUDE', '%ENVIRON', '%DEBUG', '%NOLIST', '%LIST', '%EJECT', '%PAGE'
];
const BASIC_BUILTINS = [
    { name: 'str$', detail: 'Converts number to string' },
    { name: 'val', detail: 'Converts string to number' },
    { name: 'len', detail: 'Returns string length' },
    { name: 'ucase$', detail: 'Converts to uppercase' },
    { name: 'lcase$', detail: 'Converts to lowercase' },
    { name: 'chr$', detail: 'Returns character from ASCII code' },
    { name: 'asc', detail: 'Returns ASCII code of character' },
    { name: 'left$', detail: 'Returns leftmost N characters' },
    { name: 'right$', detail: 'Returns rightmost N characters' },
    { name: 'mid$', detail: 'Returns substring from string' },
    { name: 'trim$', detail: 'Removes leading/trailing spaces' },
    { name: 'ltrim$', detail: 'Removes leading spaces' },
    { name: 'rtrim$', detail: 'Removes trailing spaces' },
    { name: 'string$', detail: 'Creates string of repeated characters' },
    { name: 'translate$', detail: 'Translates characters using mapping table' },
    { name: 'pack$', detail: 'Compresses string representation' },
    { name: 'unpack$', detail: 'Decompresses packed string' },
    { name: 'sadd', detail: 'Returns string address' },
    { name: 'match', detail: 'Pattern matching — returns position' },
    { name: 'pos', detail: 'Finds substring position' },
    { name: 'int', detail: 'Returns integer part (real)' },
    { name: 'int%', detail: 'Returns integer part (integer)' },
    { name: 'abs', detail: 'Returns absolute value' },
    { name: 'sqr', detail: 'Returns square root' },
    { name: 'sgn', detail: 'Returns sign of number' },
    { name: 'sin', detail: 'Sine function' },
    { name: 'cos', detail: 'Cosine function' },
    { name: 'tan', detail: 'Tangent function' },
    { name: 'atn', detail: 'Arctangent function' },
    { name: 'log', detail: 'Natural logarithm' },
    { name: 'exp', detail: 'Exponential function' },
    { name: 'rnd', detail: 'Random number' },
    { name: 'round', detail: 'Rounds to nearest integer' },
    { name: 'float', detail: 'Converts integer to real' },
    { name: 'peek', detail: 'Reads byte from memory' },
    { name: 'varptr', detail: 'Returns variable address' },
    { name: 'fre', detail: 'Returns free memory' },
    { name: 'mfre', detail: 'Returns maximum free memory block' },
    { name: 'size', detail: 'Returns size of variable' },
    { name: 'ptrrtn', detail: 'Returns pointer value' },
    { name: 'shift', detail: 'Arithmetic right shift' },
    { name: 'conchar%', detail: 'Console character available' },
    { name: 'constat%', detail: 'Console status' },
    { name: 'event%', detail: 'Event detection' },
    { name: 'get', detail: 'Read from I/O buffer' },
    { name: 'getlong', detail: 'Read long integer from memory' },
    { name: 'inkey', detail: 'Read keyboard character' },
    { name: 'tab', detail: 'Tab position for PRINT' },
    { name: 'date$', detail: 'Returns current date' },
    { name: 'time$', detail: 'Returns current time' },
    { name: 'command$', detail: 'Returns command-line arguments' },
    { name: 'err', detail: 'Returns error code (2 chars)' },
    { name: 'errf%', detail: 'Returns additional error info' },
    { name: 'errn', detail: 'Returns error number (hex)' },
    { name: 'errl', detail: 'Returns error line number' }
];
function isAfterLabelTrigger(lineText, position) {
    const textBeforeCursor = lineText.substring(0, position.character).toUpperCase();
    return /\b(GOTO|GOSUB|RESUME|ON\s+ERROR\s+GOTO)\s+[A-Z._$%?]*$/.test(textBeforeCursor);
}
class SynthesisCompletionProvider {
    constructor(index) {
        this.index = index;
    }
    async provideCompletionItems(document, position, token, context) {
        await this.index.ensureBuilt();
        const wordRange = document.getWordRangeAtPosition(position, /[\w.?$%]+/);
        const partial = wordRange ? document.getText(wordRange).toLowerCase() : '';
        const currentLine = position.line + 1;
        const currentBlock = this.index.getBlockAtLine(document.uri, currentLine);
        const currentLineText = document.lineAt(position.line).text;
        const seen = new Set();
        const items = [];
        const allSymbols = this.index.getAllSymbols();
        for (const entry of allSymbols) {
            if (token.isCancellationRequested)
                break;
            const sym = entry.symbol;
            // Labels are handled separately and only after GOTO/GOSUB/RESUME triggers.
            if (sym.kind === 'label')
                continue;
            const name = sym.name;
            const lowerName = name.toLowerCase();
            if (partial && !lowerName.startsWith(partial))
                continue;
            if (seen.has(lowerName))
                continue;
            seen.add(lowerName);
            const isCurrentFile = entry.uri.fsPath.toLowerCase() === document.uri.fsPath.toLowerCase();
            // Locals/returnType only from the current block of the current file.
            if (sym.kind === 'local' || sym.kind === 'returnType') {
                if (!isCurrentFile)
                    continue;
                if (sym.containingBlock !== currentBlock)
                    continue;
            }
            // Skip private symbols from other files
            if (sym.scope === 'private' && !isCurrentFile)
                continue;
            let kind;
            switch (sym.kind) {
                case 'sub':
                    kind = vscode.CompletionItemKind.Method;
                    break;
                case 'def':
                case 'function':
                    kind = vscode.CompletionItemKind.Function;
                    break;
                case 'global':
                case 'local':
                case 'returnType':
                    kind = vscode.CompletionItemKind.Variable;
                    break;
                default:
                    kind = vscode.CompletionItemKind.Reference;
            }
            const item = new vscode.CompletionItem(name, kind);
            item.detail = `${sym.scope.toUpperCase()} ${sym.kind.toUpperCase()}`;
            if (sym.params) {
                item.detail += ` (${sym.params})`;
            }
            if (sym.returnType) {
                item.detail += ` ${sym.returnType}`;
            }
            if (sym.arraySize) {
                item.detail += `(${sym.arraySize})`;
            }
            let docString = `**${sym.name}**  \n`;
            docString += `*${sym.scope} ${sym.kind}*`;
            if (sym.returnType)
                docString += ` ${sym.returnType}`;
            docString += `  \n`;
            if (sym.containingBlock) {
                docString += `In: \`${sym.containingBlock}\`  \n`;
            }
            docString += `Defined in \`${vscode.workspace.asRelativePath(entry.uri)}:${sym.line}\``;
            item.documentation = new vscode.MarkdownString(docString);
            if (sym.kind === 'sub' || sym.kind === 'function' || sym.kind === 'def') {
                if (sym.params) {
                    item.insertText = name + '(';
                }
            }
            // Sort priority: locals first, then globals, then public, then others
            if (sym.kind === 'local' || sym.kind === 'returnType') {
                item.sortText = '0_' + name;
            }
            else if (sym.kind === 'global') {
                item.sortText = '1_' + name;
            }
            else if (sym.scope === 'public') {
                item.sortText = '2_' + name;
            }
            else {
                item.sortText = '3_' + name;
            }
            items.push(item);
        }
        // Labels from current file: only after GOTO, GOSUB, RESUME
        if (isAfterLabelTrigger(currentLineText, position)) {
            const fileSymbols = this.index.getFileSymbols(document.uri);
            for (const sym of fileSymbols) {
                if (token.isCancellationRequested)
                    break;
                if (sym.kind !== 'label')
                    continue;
                const lowerName = sym.name.toLowerCase();
                if (partial && !lowerName.startsWith(partial))
                    continue;
                if (seen.has(lowerName))
                    continue;
                seen.add(lowerName);
                const item = new vscode.CompletionItem(sym.name, vscode.CompletionItemKind.Constant);
                item.detail = `LABEL`;
                if (sym.containingBlock) {
                    item.detail += ` in ${sym.containingBlock}`;
                }
                item.documentation = new vscode.MarkdownString(`**${sym.name}**  \n` +
                    `*label*  \n` +
                    `Line: ${sym.line}`);
                item.sortText = '0_' + sym.name;
                items.push(item);
            }
        }
        // Add built-in functions
        for (const builtin of BASIC_BUILTINS) {
            if (token.isCancellationRequested)
                break;
            const lowerName = builtin.name.toLowerCase();
            if (partial && !lowerName.startsWith(partial))
                continue;
            if (seen.has(lowerName))
                continue;
            seen.add(lowerName);
            const item = new vscode.CompletionItem(builtin.name, vscode.CompletionItemKind.Function);
            item.detail = `Built-in — ${builtin.detail}`;
            item.documentation = new vscode.MarkdownString(`**${builtin.name}**  \n` +
                `*built-in function*  \n` +
                `${builtin.detail}`);
            item.sortText = '7_' + builtin.name;
            items.push(item);
        }
        // Add keywords
        for (const keyword of BASIC_KEYWORDS) {
            if (token.isCancellationRequested)
                break;
            const lowerKw = keyword.toLowerCase();
            if (partial && !lowerKw.startsWith(partial))
                continue;
            if (seen.has(lowerKw))
                continue;
            seen.add(lowerKw);
            const item = new vscode.CompletionItem(keyword, vscode.CompletionItemKind.Keyword);
            item.detail = 'Keyword';
            item.sortText = '8_' + keyword;
            items.push(item);
        }
        return items.slice(0, 200);
    }
}
exports.SynthesisCompletionProvider = SynthesisCompletionProvider;
//# sourceMappingURL=completionProvider.js.map