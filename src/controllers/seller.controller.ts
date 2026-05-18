import { Request, Response } from "express";
import * as sellerService from "../services/seller.service";

/**
 * @desc    Submit a seller request
 * @route   POST /api/sellers/request
 * @access  Private/Buyer
 */
export const createSellerRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const request = await sellerService.createSellerRequest(
      req.user!.id,
      req.body,
      {
        idDocument: files?.idDocument,
        productPhoto1: files?.productPhoto1,
        productPhoto2: files?.productPhoto2,
      }
    );
    res.status(201).json({ success: true, request });
  } catch (error: unknown) {
    console.error("[createSellerRequest]", error);
    const msg = error instanceof Error ? error.message : "Error creating request";
    res.status(400).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get all seller requests
 * @route   GET /api/sellers/requests
 * @access  Private/Admin
 */
export const getAllRequests = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const requests = await sellerService.getAllRequests(typeof status === "string" ? status : undefined);
    res.status(200).json({ success: true, requests });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching requests";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Approve a seller request
 * @route   PUT /api/sellers/requests/:id/approve
 * @access  Private/Admin
 */
export const approveRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const request = await sellerService.approveRequest(req.params.id as string);
    res.status(200).json({ success: true, request });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error approving request";
    const status = msg === "Request not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Reject a seller request
 * @route   PUT /api/sellers/requests/:id/reject
 * @access  Private/Admin
 */
export const rejectRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const { comment } = req.body;
    const request = await sellerService.rejectRequest(req.params.id as string, comment);
    res.status(200).json({ success: true, request });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error rejecting request";
    const status = msg === "Request not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Pause an approved seller (hides their products)
 * @route   PATCH /api/seller-requests/:id/pause
 * @access  Private/Admin
 */
export const pauseSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await sellerService.pauseSeller(req.params.id as string);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    console.error("[pauseSeller]", req.params.id, error);
    const msg = error instanceof Error ? error.message : "Error pausing seller";
    const status = msg === "Request not found" || msg === "User not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Reactivate a paused seller (re-shows their products)
 * @route   PATCH /api/seller-requests/:id/reactivate
 * @access  Private/Admin
 */
export const reactivateSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await sellerService.reactivateSeller(req.params.id as string);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    console.error("[reactivateSeller]", req.params.id, error);
    const msg = error instanceof Error ? error.message : "Error reactivating seller";
    const status = msg === "Request not found" || msg === "User not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Soft-delete a seller and all their products
 * @route   DELETE /api/seller-requests/:id
 * @access  Private/Admin
 */
export const deleteSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await sellerService.deleteSeller(req.params.id as string);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    console.error("[deleteSeller]", req.params.id, error);
    const msg = error instanceof Error ? error.message : "Error deleting seller";
    const status = msg === "Request not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};
