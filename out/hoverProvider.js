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
exports.SynthesisHoverProvider = void 0;
const vscode = __importStar(require("vscode"));
const utils_1 = require("./utils");
class SynthesisHoverProvider {
    constructor(index) {
        this.index = index;
    }
    async provideHover(document, position, token) {
        await this.index.ensureBuilt();
        const wordInfo = (0, utils_1.findWordAtPosition)(document, position);
        if (!wordInfo)
            return undefined;
        const entry = this.index.resolveDefinition(wordInfo.word, document.uri, position.line + 1);
        const entries = entry ? [entry] : this.index.getSymbolEntries(wordInfo.word);
        if (entries.length === 0)
            return undefined;
        const marks = [];
        for (const entry of entries) {
            const sym = entry.symbol;
            const relativePath = vscode.workspace.asRelativePath(entry.uri);
            const md = new vscode.MarkdownString();
            md.isTrusted = true;
            md.supportHtml = true;
            let header = '';
            switch (sym.kind) {
                case 'sub':
                    header = `**SUB** \`${sym.name}\``;
                    break;
                case 'def':
                    header = `**DEF** \`${sym.name}\``;
                    break;
                case 'function':
                    header = `**FUNCTION** \`${sym.name}\``;
                    break;
                case 'global':
                    header = `**GLOBAL** \`${sym.name}\``;
                    break;
                case 'local':
                    header = `**LOCAL** \`${sym.name}\``;
                    break;
                case 'returnType':
                    header = `**RETURN** \`${sym.name}\``;
                    break;
                case 'label':
                    header = `**LABEL** \`${sym.name}\``;
                    break;
            }
            md.appendMarkdown(header);
            md.appendMarkdown(`  \n`);
            if (sym.params) {
                md.appendMarkdown(`Parameters: \`(${sym.params})\`  \n`);
            }
            if (sym.returnType) {
                md.appendMarkdown(`Type: \`${sym.returnType}\`  \n`);
            }
            if (sym.arraySize) {
                md.appendMarkdown(`Array: \`(${sym.arraySize})\`  \n`);
            }
            if (sym.kind === 'local') {
                if (sym.containingBlock) {
                    md.appendMarkdown(`In: \`${sym.containingBlock}\`  \n`);
                }
            }
            else if (sym.kind === 'returnType') {
                if (sym.containingBlock) {
                    md.appendMarkdown(`Return variable of \`${sym.containingBlock}\`  \n`);
                }
            }
            else if (sym.kind === 'label') {
                if (sym.containingBlock) {
                    md.appendMarkdown(`In: \`${sym.containingBlock}\`  \n`);
                }
            }
            const scopeBadge = sym.scope === 'public' ? '🌐 PUBLIC' :
                sym.scope === 'external' ? '📡 EXTERNAL' : '🔒 PRIVATE';
            md.appendMarkdown(`Scope: ${scopeBadge}  \n`);
            md.appendMarkdown(`File: \`${relativePath}:${sym.line}\`  \n`);
            md.appendMarkdown(`Line: ${sym.line}, Col: ${sym.column}  \n`);
            if (sym.scope === 'external') {
                md.appendMarkdown(`\n---\n`);
                md.appendMarkdown(`*EXTERNAL declaration — definition is in another module or platform runtime.*\n`);
            }
            marks.push(md);
        }
        if (marks.length === 0)
            return undefined;
        return new vscode.Hover(marks, wordInfo.range);
    }
}
exports.SynthesisHoverProvider = SynthesisHoverProvider;
//# sourceMappingURL=hoverProvider.js.map