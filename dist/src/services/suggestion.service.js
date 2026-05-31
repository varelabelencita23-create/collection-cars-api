"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteSuggestion = exports.getSuggestions = exports.createSuggestion = void 0;
const Suggestion_model_1 = __importDefault(require("../models/Suggestion.model"));
const POPULATE_USER = { path: "user", select: "name email role" };
const createSuggestion = async (data) => {
    return Suggestion_model_1.default.create(data);
};
exports.createSuggestion = createSuggestion;
const getSuggestions = async () => {
    return Suggestion_model_1.default.find().sort({ createdAt: -1 }).populate(POPULATE_USER);
};
exports.getSuggestions = getSuggestions;
const deleteSuggestion = async (id) => {
    const suggestion = await Suggestion_model_1.default.findByIdAndDelete(id);
    if (!suggestion)
        throw new Error("Suggestion not found");
};
exports.deleteSuggestion = deleteSuggestion;
//# sourceMappingURL=suggestion.service.js.map