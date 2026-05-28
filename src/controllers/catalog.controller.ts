import { Request, Response } from "express";
import * as catalogService from "../services/catalog.service";

export const getCatalogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { seller, page, limit } = req.query;
    const result = await catalogService.getCatalogs({
      seller: typeof seller === "string" ? seller : undefined,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching catalogs";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getMyCatalogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const catalogs = await catalogService.getMyCatalogs(req.user!.id);
    res.status(200).json({ success: true, catalogs });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching catalogs";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getCatalogById = async (req: Request, res: Response): Promise<void> => {
  try {
    const catalog = await catalogService.getCatalogById(req.params.id as string);
    res.status(200).json({ success: true, catalog });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Catalog not found";
    const status = msg === "Catalog not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

export const createCatalog = async (req: Request, res: Response): Promise<void> => {
  try {
    const bannerFile = req.file as Express.Multer.File | undefined;
    const catalog = await catalogService.createCatalog(req.body, bannerFile, req.user!.id);
    res.status(201).json({ success: true, catalog });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error creating catalog";
    res.status(400).json({ success: false, message: msg });
  }
};

export const updateCatalog = async (req: Request, res: Response): Promise<void> => {
  try {
    const bannerFile = req.file as Express.Multer.File | undefined;
    const catalog = await catalogService.updateCatalog(
      req.params.id as string,
      req.body,
      bannerFile,
      req.user!.id,
      req.user!.role
    );
    res.status(200).json({ success: true, catalog });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error updating catalog";
    const status =
      msg === "Forbidden" ? 403 : msg === "Catalog not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

export const deleteCatalog = async (req: Request, res: Response): Promise<void> => {
  try {
    await catalogService.deleteCatalog(req.params.id as string, req.user!.id, req.user!.role);
    res.status(200).json({ success: true, message: "Catálogo eliminado" });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error deleting catalog";
    const status = msg === "Forbidden" ? 403 : 404;
    res.status(status).json({ success: false, message: msg });
  }
};
