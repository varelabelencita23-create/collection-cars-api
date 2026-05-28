import { Request, Response } from "express";
import * as suggestionService from "../services/suggestion.service";

export const createSuggestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { message } = req.body;
    const user = req.user!.id;

    if (!message || !message.trim()) {
      res.status(400).json({ success: false, message: "El mensaje es requerido" });
      return;
    }

    const suggestion = await suggestionService.createSuggestion({ user, message: message.trim() });
    res.status(201).json({ success: true, suggestion });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al crear sugerencia";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getSuggestions = async (_req: Request, res: Response): Promise<void> => {
  try {
    const suggestions = await suggestionService.getSuggestions();
    res.status(200).json({ success: true, suggestions });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al obtener sugerencias";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteSuggestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    await suggestionService.deleteSuggestion(id);
    res.status(200).json({ success: true, message: "Sugerencia eliminada correctamente" });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al eliminar sugerencia";
    const statusCode = msg === "Suggestion not found" ? 404 : 500;
    res.status(statusCode).json({ success: false, message: msg });
  }
};
