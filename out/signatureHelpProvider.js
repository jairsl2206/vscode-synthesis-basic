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
exports.SynthesisSignatureHelpProvider = void 0;
const vscode = __importStar(require("vscode"));
class SynthesisSignatureHelpProvider {
    constructor(index) {
        this.index = index;
    }
    async provideSignatureHelp(document, position, token, context) {
        await this.index.ensureBuilt();
        const line = document.lineAt(position.line).text;
        const textBefore = line.substring(0, position.character);
        // Walk backwards from position, tracking balanced parentheses
        let depth = 0;
        let parenStart = -1;
        for (let i = textBefore.length - 1; i >= 0; i--) {
            const ch = textBefore[i];
            if (ch === ')') {
                depth++;
            }
            else if (ch === '(') {
                if (depth === 0) {
                    parenStart = i;
                    break;
                }
                depth--;
            }
        }
        if (parenStart < 0)
            return undefined;
        // Extract identifier before the '('
        const beforeParen = textBefore.substring(0, parenStart);
        const identMatch = /([\w.$?%]+)\s*$/.exec(beforeParen);
        if (!identMatch)
            return undefined;
        const functionName = identMatch[1];
        const entry = this.index.resolveDefinition(functionName, document.uri, position.line + 1);
        if (!entry)
            return undefined;
        if (entry.symbol.kind !== 'sub' && entry.symbol.kind !== 'function' && entry.symbol.kind !== 'def') {
            return undefined;
        }
        if (!entry.symbol.params)
            return undefined;
        // Parse parameters
        const paramNames = entry.symbol.params.split(',').map(p => p.trim()).filter(p => p);
        // Calculate active parameter: count commas between '(' and cursor
        const afterParen = textBefore.substring(parenStart + 1);
        let activeParam = 0;
        let parenNesting = 0;
        for (let i = 0; i < afterParen.length; i++) {
            const ch = afterParen[i];
            if (ch === '(')
                parenNesting++;
            else if (ch === ')')
                parenNesting--;
            else if (ch === ',' && parenNesting === 0)
                activeParam++;
        }
        const sigInfo = new vscode.SignatureInformation(`${entry.symbol.name}(${entry.symbol.params})`, new vscode.MarkdownString(`**${entry.symbol.name}**  \n` +
            `*${entry.symbol.scope} ${entry.symbol.kind}*  \n` +
            `Defined in \`${vscode.workspace.asRelativePath(entry.uri)}:${entry.symbol.line}\``));
        sigInfo.parameters = paramNames.map(name => new vscode.ParameterInformation(name));
        const help = new vscode.SignatureHelp();
        help.signatures = [sigInfo];
        help.activeSignature = 0;
        help.activeParameter = paramNames.length > 0
            ? Math.max(0, Math.min(activeParam, paramNames.length - 1))
            : 0;
        return help;
    }
}
exports.SynthesisSignatureHelpProvider = SynthesisSignatureHelpProvider;
//# sourceMappingURL=signatureHelpProvider.js.map