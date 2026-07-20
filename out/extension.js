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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const symbolIndex_1 = require("./symbolIndex");
const definitionProvider_1 = require("./definitionProvider");
const referenceProvider_1 = require("./referenceProvider");
const documentSymbolProvider_1 = require("./documentSymbolProvider");
const workspaceSymbolProvider_1 = require("./workspaceSymbolProvider");
const hoverProvider_1 = require("./hoverProvider");
const codeLensProvider_1 = require("./codeLensProvider");
const completionProvider_1 = require("./completionProvider");
const signatureHelpProvider_1 = require("./signatureHelpProvider");
let symbolIndex;
let codeLensProvider;
function activate(context) {
    symbolIndex = new symbolIndex_1.SymbolIndex();
    const fileWatcher = vscode.workspace.createFileSystemWatcher('**/*.{BAS,bas,J86,j86}');
    const debounceTimers = new Map();
    const scheduleReindex = (uri) => {
        const key = uri.fsPath;
        const existing = debounceTimers.get(key);
        if (existing)
            clearTimeout(existing);
        debounceTimers.set(key, setTimeout(async () => {
            debounceTimers.delete(key);
            try {
                await vscode.workspace.fs.stat(uri);
                symbolIndex.reindexFile(uri);
            }
            catch {
                symbolIndex.removeFile(uri);
            }
            codeLensProvider.refresh();
        }, 500));
    };
    context.subscriptions.push(fileWatcher, fileWatcher.onDidChange(uri => scheduleReindex(uri)), fileWatcher.onDidCreate(uri => scheduleReindex(uri)), fileWatcher.onDidDelete(uri => symbolIndex.removeFile(uri)));
    context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(e => {
        if (e.document.languageId === 'synthesisBasic') {
            scheduleReindex(e.document.uri);
        }
    }));
    context.subscriptions.push(vscode.languages.registerDefinitionProvider({ language: 'synthesisBasic' }, new definitionProvider_1.SynthesisDefinitionProvider(symbolIndex)));
    context.subscriptions.push(vscode.languages.registerReferenceProvider({ language: 'synthesisBasic' }, new referenceProvider_1.SynthesisReferenceProvider(symbolIndex)));
    context.subscriptions.push(vscode.languages.registerDocumentSymbolProvider({ language: 'synthesisBasic' }, new documentSymbolProvider_1.SynthesisDocumentSymbolProvider(symbolIndex)));
    context.subscriptions.push(vscode.languages.registerWorkspaceSymbolProvider(new workspaceSymbolProvider_1.SynthesisWorkspaceSymbolProvider(symbolIndex)));
    context.subscriptions.push(vscode.languages.registerHoverProvider({ language: 'synthesisBasic' }, new hoverProvider_1.SynthesisHoverProvider(symbolIndex)));
    codeLensProvider = new codeLensProvider_1.SynthesisCodeLensProvider(symbolIndex);
    context.subscriptions.push(vscode.languages.registerCodeLensProvider({ language: 'synthesisBasic' }, codeLensProvider));
    context.subscriptions.push(vscode.languages.registerCompletionItemProvider({ language: 'synthesisBasic' }, new completionProvider_1.SynthesisCompletionProvider(symbolIndex), '.', '?', '('));
    context.subscriptions.push(vscode.languages.registerSignatureHelpProvider({ language: 'synthesisBasic' }, new signatureHelpProvider_1.SynthesisSignatureHelpProvider(symbolIndex), '(', ','));
    context.subscriptions.push(vscode.commands.registerCommand('synthesisBasic.indexWorkspace', async () => {
        await symbolIndex.rebuild();
        const all = symbolIndex.getAllSymbols();
        codeLensProvider.refresh();
        vscode.window.showInformationMessage(`Synthesis Basic: indexed ${all.length} symbols across workspace`);
    }));
    context.subscriptions.push(vscode.commands.registerCommand('synthesisBasic.goToDefinition', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document.languageId !== 'synthesisBasic')
            return;
        await symbolIndex.ensureBuilt();
        await vscode.commands.executeCommand('editor.action.revealDefinition');
    }));
    context.subscriptions.push(vscode.commands.registerCommand('synthesisBasic.findReferences', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document.languageId !== 'synthesisBasic')
            return;
        await symbolIndex.ensureBuilt();
        await vscode.commands.executeCommand('editor.action.referenceSearch.trigger');
    }));
    context.subscriptions.push({ dispose: () => symbolIndex.dispose() });
}
function deactivate() {
    symbolIndex?.dispose();
}
//# sourceMappingURL=extension.js.map