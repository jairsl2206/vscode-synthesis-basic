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
exports.WORD_CHARS = void 0;
exports.normalizeName = normalizeName;
exports.stripComments = stripComments;
exports.escapeRegex = escapeRegex;
exports.findWordAtPosition = findWordAtPosition;
exports.symbolKindToVSCodeKind = symbolKindToVSCodeKind;
const vscode = __importStar(require("vscode"));
function normalizeName(name) {
    return name.toLowerCase().trim();
}
function stripComments(line) {
    let inString = false;
    for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') {
            inString = !inString;
        }
        else if (line[i] === '!' && !inString) {
            return line.substring(0, i);
        }
    }
    return line;
}
function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function findWordAtPosition(document, position) {
    const customWordPattern = /[\w.?$%]+/;
    const range = document.getWordRangeAtPosition(position, customWordPattern);
    if (!range)
        return null;
    return { word: document.getText(range), range };
}
function symbolKindToVSCodeKind(kind) {
    switch (kind) {
        case 'sub':
        case 'def':
        case 'function':
            return vscode.SymbolKind.Function;
        case 'global':
        case 'local':
        case 'returnType':
            return vscode.SymbolKind.Variable;
        case 'label':
            return vscode.SymbolKind.Key;
        default:
            return vscode.SymbolKind.Function;
    }
}
exports.WORD_CHARS = /[a-zA-Z0-9_.?$%]/;
//# sourceMappingURL=utils.js.map