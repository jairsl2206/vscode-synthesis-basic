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
exports.SynthesisCodeLensProvider = void 0;
const vscode = __importStar(require("vscode"));
class SynthesisCodeLensProvider {
    constructor(index) {
        this.index = index;
        this._onDidChangeCodeLenses = new vscode.EventEmitter();
        this.onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;
    }
    refresh() {
        this._onDidChangeCodeLenses.fire();
    }
    async provideCodeLenses(document, token) {
        await this.index.ensureBuilt();
        const symbols = this.index.getFileSymbols(document.uri);
        if (symbols.length === 0)
            return [];
        const lenses = [];
        for (const sym of symbols) {
            if (token.isCancellationRequested)
                break;
            if (sym.kind === 'global') {
                const range = new vscode.Range(new vscode.Position(sym.line - 1, Math.max(0, sym.column - 1)), new vscode.Position(sym.line - 1, sym.column - 1 + sym.name.length));
                const typeStr = sym.returnType || '';
                const arrayStr = sym.arraySize ? `(${sym.arraySize})` : '';
                lenses.push(new vscode.CodeLens(range, {
                    title: `$(symbol-variable) GLOBAL ${typeStr}${arrayStr}`,
                    tooltip: `Global variable: ${sym.name}`,
                    command: 'editor.action.referenceSearch.trigger',
                    arguments: []
                }));
                continue;
            }
            if (sym.kind !== 'sub' && sym.kind !== 'def' && sym.kind !== 'function')
                continue;
            const range = new vscode.Range(new vscode.Position(sym.line - 1, Math.max(0, sym.column - 1)), new vscode.Position(sym.line - 1, sym.column - 1 + sym.name.length));
            const scopeLabel = sym.scope === 'public' ? '$(globe) PUBLIC' :
                sym.scope === 'external' ? '$(broadcast) EXTERNAL' : '$(lock) PRIVATE';
            const kindLabel = sym.kind === 'sub' ? 'SUB' :
                sym.kind === 'def' ? 'DEF' : 'FUNCTION';
            const paramsLabel = sym.params ? `(${sym.params})` : '';
            lenses.push(new vscode.CodeLens(range, {
                title: `${scopeLabel} ${kindLabel} ${paramsLabel}`,
                tooltip: `Click for references | Shift+F12 to find all usages`,
                command: 'editor.action.referenceSearch.trigger',
                arguments: []
            }));
        }
        return lenses;
    }
}
exports.SynthesisCodeLensProvider = SynthesisCodeLensProvider;
//# sourceMappingURL=codeLensProvider.js.map