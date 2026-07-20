"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SynthesisReferenceProvider = void 0;
const utils_1 = require("./utils");
class SynthesisReferenceProvider {
    constructor(index) {
        this.index = index;
    }
    async provideReferences(document, position, context, token) {
        await this.index.ensureBuilt();
        const wordInfo = (0, utils_1.findWordAtPosition)(document, position);
        if (!wordInfo)
            return undefined;
        const locations = await this.index.findReferences(wordInfo.word);
        if (locations.length === 0)
            return undefined;
        return locations;
    }
}
exports.SynthesisReferenceProvider = SynthesisReferenceProvider;
//# sourceMappingURL=referenceProvider.js.map