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
exports.SynthesisDefinitionProvider = void 0;
const vscode = __importStar(require("vscode"));
const utils_1 = require("./utils");
class SynthesisDefinitionProvider {
    constructor(index) {
        this.index = index;
    }
    async provideDefinition(document, position, token) {
        await this.index.ensureBuilt();
        const wordInfo = (0, utils_1.findWordAtPosition)(document, position);
        if (!wordInfo)
            return undefined;
        const line = document.lineAt(position.line).text;
        const includeMatch = /^%include\s+(\S+)/i.exec(line.trim());
        if (includeMatch && wordInfo.word.toLowerCase() === includeMatch[1].toLowerCase()) {
            const incUri = this.index.resolveInclude(wordInfo.word);
            if (incUri) {
                return new vscode.Location(incUri, new vscode.Position(0, 0));
            }
        }
        const entry = this.index.resolveDefinition(wordInfo.word, document.uri, position.line + 1);
        if (!entry)
            return undefined;
        const targetRange = new vscode.Range(new vscode.Position(entry.symbol.line - 1, Math.max(0, entry.symbol.column - 1)), new vscode.Position(entry.symbol.line - 1, entry.symbol.column - 1 + entry.symbol.name.length));
        return new vscode.Location(entry.uri, targetRange);
    }
}
exports.SynthesisDefinitionProvider = SynthesisDefinitionProvider;
//# sourceMappingURL=definitionProvider.js.map