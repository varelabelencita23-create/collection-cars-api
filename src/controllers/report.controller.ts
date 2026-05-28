import { Request, Response } from "express";
import * as reportService from "../services/report.service";
import { REPORT_REASONS, ReportStatus } from "../models/Report.model";

export const createReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const { targetType, targetId, reason, description } = req.body;
    const reporter = req.user!.id;

    if (!targetType || !targetId || !reason) {
      res.status(400).json({ success: false, message: "targetType, targetId y reason son requeridos" });
      return;
    }

    if (!["product", "user", "store"].includes(targetType)) {
      res.status(400).json({ success: false, message: "targetType inválido" });
      return;
    }

    if (!REPORT_REASONS.includes(reason)) {
      res.status(400).json({ success: false, message: "reason inválido" });
      return;
    }

    const report = await reportService.createReport({ reporter, targetType, targetId, reason, description });
    res.status(201).json({ success: true, report });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al crear reporte";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getReports = async (req: Request, res: Response): Promise<void> => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const reports = await reportService.getReports(status);
    res.status(200).json({ success: true, reports });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al obtener reportes";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateReportStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const status: string = String(req.body.status ?? "");

    if (!["pending", "reviewed", "dismissed"].includes(status)) {
      res.status(400).json({ success: false, message: "status inválido" });
      return;
    }

    const report = await reportService.updateReportStatus(id, status as ReportStatus);
    res.status(200).json({ success: true, report });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al actualizar reporte";
    const statusCode = msg === "Report not found" ? 404 : 500;
    res.status(statusCode).json({ success: false, message: msg });
  }
};

export const deleteReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    await reportService.deleteReport(id);
    res.status(200).json({ success: true, message: "Reporte eliminado correctamente" });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al eliminar reporte";
    const statusCode = msg === "Report not found" ? 404 : 500;
    res.status(statusCode).json({ success: false, message: msg });
  }
};
