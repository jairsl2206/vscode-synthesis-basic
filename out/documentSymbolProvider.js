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
exports.SynthesisDocumentSymbolProvider = void 0;
const vscode = __importStar(require("vscode"));
const utils_1 = require("./utils");
class SynthesisDocumentSymbolProvider {
    constructor(index) {
        this.index = index;
    }
    async provideDocumentSymbols(document, token) {
        await this.index.ensureBuilt();
        const symbols = this.index.getFileSymbols(document.uri);
        if (symbols.length === 0)
            return [];
        const documentSymbols = [];
        // Filter sub/function/def as top-level containers
        const blockSymbols = symbols.filter(s => s.kind === 'sub' || s.kind === 'def' || s.kind === 'function');
        for (const sym of blockSymbols) {
            if (token.isCancellationRequested)
                break;
            const kind = (0, utils_1.symbolKindToVSCodeKind)(sym.kind);
            const startLine = sym.line - 1;
            const endLine = sym.endLine ? sym.endLine - 1 : startLine;
            const range = new vscode.Range(new vscode.Position(startLine, 0), new vscode.Position(endLine, Number.MAX_SAFE_INTEGER));
            const selectionRange = new vscode.Range(new vscode.Position(startLine, Math.max(0, sym.column - 1)), new vscode.Position(startLine, sym.column - 1 + sym.name.length));
            let detail = `${sym.scope}`;
            if (sym.params)
                detail += `(${sym.params})`;
            const docSym = new vscode.DocumentSymbol(sym.name, detail, kind, range, selectionRange);
            // Children: locals, labels, returnType within this block
            const children = symbols.filter(s => s.containingBlock === sym.name && s !== sym);
            children.sort((a, b) => a.line - b.line);
            for (const child of children) {
                if (token.isCancellationRequested)
                    break;
                const childKind = (0, utils_1.symbolKindToVSCodeKind)(child.kind);
                const childRange = new vscode.Range(new vscode.Position(child.line - 1, Math.max(0, child.column - 1)), new vscode.Position(child.line - 1, child.column - 1 + child.name.length));
                let childDetail = child.returnType || '';
                if (child.arraySize)
                    childDetail += `(${child.arraySize})`;
                const childSym = new vscode.DocumentSymbol(child.name, childDetail || child.kind, childKind, childRange, childRange);
                docSym.children.push(childSym);
            }
            documentSymbols.push(docSym);
        }
        // Global variables (outside any block)
        const globalSymbols = symbols.filter(s => s.kind === 'global' && !s.containingBlock);
        if (globalSymbols.length > 0) {
            const varsContainer = new vscode.DocumentSymbol('Global Variables', `${globalSymbols.length} variable(s)`, vscode.SymbolKind.Module, new vscode.Range(0, 0, 0, 0), new vscode.Range(0, 0, 0, 0));
            for (const sym of globalSymbols) {
                if (token.isCancellationRequested)
                    break;
                const range = new vscode.Range(new vscode.Position(sym.line - 1, Math.max(0, sym.column - 1)), new vscode.Position(sym.line - 1, sym.column - 1 + sym.name.length));
                let detail = sym.returnType || 'GLOBAL';
                if (sym.arraySize)
                    detail += `(${sym.arraySize})`;
                const child = new vscode.DocumentSymbol(sym.name, detail, vscode.SymbolKind.Variable, range, range);
                varsContainer.children.push(child);
            }
            documentSymbols.push(varsContainer);
        }
        // Free-floating labels (outside any block)
        const looseLabels = symbols.filter(s => s.kind === 'label' && !s.containingBlock);
        for (const sym of looseLabels) {
            if (token.isCancellationRequested)
                break;
            const range = new vscode.Range(new vscode.Position(sym.line - 1, Math.max(0, sym.column - 1)), new vscode.Position(sym.line - 1, sym.column - 1 + sym.name.length));
            documentSymbols.push(new vscode.DocumentSymbol(sym.name + ':', 'Label', vscode.SymbolKind.Key, range, range));
        }
        return documentSymbols;
    }
}
exports.SynthesisDocumentSymbolProvider = SynthesisDocumentSymbolProvider;
//# sourceMappingURL=documentSymbolProvider.js.map