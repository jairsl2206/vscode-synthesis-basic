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
exports.SynthesisWorkspaceSymbolProvider = void 0;
const vscode = __importStar(require("vscode"));
const utils_1 = require("./utils");
class SynthesisWorkspaceSymbolProvider {
    constructor(index) {
        this.index = index;
    }
    async provideWorkspaceSymbols(query, token) {
        await this.index.ensureBuilt();
        const allSymbols = this.index.getAllSymbols();
        const lowerQuery = query.toLowerCase();
        const results = [];
        const seen = new Set();
        for (const entry of allSymbols) {
            if (token.isCancellationRequested)
                break;
            const name = entry.symbol.name.toLowerCase();
            if (!name.includes(lowerQuery)) {
                const parts = lowerQuery.split(/\s+/).filter(p => p);
                if (!parts.every(p => name.includes(p)))
                    continue;
            }
            const key = `${entry.symbol.name}|${entry.uri.fsPath}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            const kind = (0, utils_1.symbolKindToVSCodeKind)(entry.symbol.kind);
            let containerName = vscode.workspace.asRelativePath(entry.uri);
            const location = new vscode.Location(entry.uri, new vscode.Range(new vscode.Position(entry.symbol.line - 1, Math.max(0, entry.symbol.column - 1)), new vscode.Position(entry.symbol.line - 1, entry.symbol.column - 1 + entry.symbol.name.length)));
            const symInfo = new vscode.SymbolInformation(entry.symbol.name, kind, containerName, location);
            results.push(symInfo);
        }
        return results.slice(0, 200);
    }
}
exports.SynthesisWorkspaceSymbolProvider = SynthesisWorkspaceSymbolProvider;
//# sourceMappingURL=workspaceSymbolProvider.js.map