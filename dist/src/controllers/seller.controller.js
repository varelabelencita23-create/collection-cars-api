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
exports.deleteSeller = exports.reactivateSeller = exports.pauseSeller = exports.rejectRequest = exports.approveRequest = exports.getAllRequests = exports.createSellerRequest = void 0;
const sellerService = __importStar(require("../services/seller.service"));
/**
 * @desc    Submit a seller request
 * @route   POST /api/sellers/request
 * @access  Private/Buyer
 */
const createSellerRequest = async (req, res) => {
    try {
        const files = req.files;
        const request = await sellerService.createSellerRequest(req.user.id, req.body, {
            idDocument: files?.idDocument,
            productPhoto1: files?.productPhoto1,
            productPhoto2: files?.productPhoto2,
        });
        res.status(201).json({ success: true, request });
    }
    catch (error) {
        console.error("[createSellerRequest]", error);
        const msg = error instanceof Error ? error.message : "Error creating request";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.createSellerRequest = createSellerRequest;
/**
 * @desc    Get all seller requests
 * @route   GET /api/sellers/requests
 * @access  Private/Admin
 */
const getAllRequests = async (req, res) => {
    try {
        const { status } = req.query;
        const requests = await sellerService.getAllRequests(typeof status === "string" ? status : undefined);
        res.status(200).json({ success: true, requests });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching requests";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getAllRequests = getAllRequests;
/**
 * @desc    Approve a seller request
 * @route   PUT /api/sellers/requests/:id/approve
 * @access  Private/Admin
 */
const approveRequest = async (req, res) => {
    try {
        const request = await sellerService.approveRequest(req.params.id);
        res.status(200).json({ success: true, request });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error approving request";
        const status = msg === "Request not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.approveRequest = approveRequest;
/**
 * @desc    Reject a seller request
 * @route   PUT /api/sellers/requests/:id/reject
 * @access  Private/Admin
 */
const rejectRequest = async (req, res) => {
    try {
        const { comment } = req.body;
        const request = await sellerService.rejectRequest(req.params.id, comment);
        res.status(200).json({ success: true, request });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error rejecting request";
        const status = msg === "Request not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.rejectRequest = rejectRequest;
/**
 * @desc    Pause an approved seller (hides their products)
 * @route   PATCH /api/seller-requests/:id/pause
 * @access  Private/Admin
 */
const pauseSeller = async (req, res) => {
    try {
        const result = await sellerService.pauseSeller(req.params.id);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        console.error("[pauseSeller]", req.params.id, error);
        const msg = error instanceof Error ? error.message : "Error pausing seller";
        const status = msg === "Request not found" || msg === "User not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.pauseSeller = pauseSeller;
/**
 * @desc    Reactivate a paused seller (re-shows their products)
 * @route   PATCH /api/seller-requests/:id/reactivate
 * @access  Private/Admin
 */
const reactivateSeller = async (req, res) => {
    try {
        const result = await sellerService.reactivateSeller(req.params.id);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        console.error("[reactivateSeller]", req.params.id, error);
        const msg = error instanceof Error ? error.message : "Error reactivating seller";
        const status = msg === "Request not found" || msg === "User not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.reactivateSeller = reactivateSeller;
/**
 * @desc    Soft-delete a seller and all their products
 * @route   DELETE /api/seller-requests/:id
 * @access  Private/Admin
 */
const deleteSeller = async (req, res) => {
    try {
        const result = await sellerService.deleteSeller(req.params.id);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        console.error("[deleteSeller]", req.params.id, error);
        const msg = error instanceof Error ? error.message : "Error deleting seller";
        const status = msg === "Request not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.deleteSeller = deleteSeller;
//# sourceMappingURL=seller.controller.js.map