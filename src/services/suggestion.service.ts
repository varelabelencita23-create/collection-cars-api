import Suggestion from "../models/Suggestion.model";

const POPULATE_USER = { path: "user", select: "name email role" };

export const createSuggestion = async (data: { user: string; message: string }) => {
  return Suggestion.create(data);
};

export const getSuggestions = async () => {
  return Suggestion.find().sort({ createdAt: -1 }).populate(POPULATE_USER);
};

export const deleteSuggestion = async (id: string) => {
  const suggestion = await Suggestion.findByIdAndDelete(id);
  if (!suggestion) throw new Error("Suggestion not found");
};
