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
exports.degradeSeller = exports.deleteUser = exports.reactivateSeller = exports.pauseSeller = exports.suspendUser = exports.getBuyers = exports.getAdmins = exports.getSellers = exports.updateProfileById = exports.updateProfile = void 0;
const userService = __importStar(require("../services/user.service"));
/**
 * @desc    Update the authenticated user's name and/or avatar
 * @route   PUT /api/users/me
 * @access  Private
 */
const updateProfile = async (req, res) => {
    try {
        const avatarFile = req.file;
        const updateData = {};
        if (req.body.name !== undefined)
            updateData.name = req.body.name;
        if (req.body.phone !== undefined)
            updateData.phone = req.body.phone;
        if (req.body.email !== undefined)
            updateData.email = req.body.email;
        if (req.body.whatsappNumber !== undefined)
            updateData.whatsappNumber = req.body.whatsappNumber;
        if (req.body.removeAvatar === "true")
            updateData.removeAvatar = true;
        const user = await userService.updateProfile(req.user.id, updateData, avatarFile);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        if (error.code === 11000) {
            res.status(409).json({ success: false, message: "Email already in use" });
            return;
        }
        const msg = error instanceof Error ? error.message : "Error updating profile";
        const status = msg === "User not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.updateProfile = updateProfile;
/**
 * @desc    Update a user's own profile by ID (PATCH /api/users/:id)
 * @access  Private â€” only the owner or an admin may update
 */
const updateProfileById = async (req, res) => {
    try {
        if (req.user.id !== req.params.id && req.user.role !== "admin") {
            res.status(403).json({ success: false, message: "Forbidden" });
            return;
        }
        const avatarFile = req.file;
        const updateData = {};
        if (req.body.name !== undefined)
            updateData.name = req.body.name;
        if (req.body.phone !== undefined)
            updateData.phone = req.body.phone;
        if (req.body.email !== undefined)
            updateData.email = req.body.email;
        if (req.body.whatsappNumber !== undefined)
            updateData.whatsappNumber = req.body.whatsappNumber;
        if (req.body.removeAvatar === "true")
            updateData.removeAvatar = true;
        const user = await userService.updateProfile(req.params.id, updateData, avatarFile);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        if (error.code === 11000) {
            res.status(409).json({ success: false, message: "Email already in use" });
            return;
        }
        const msg = error instanceof Error ? error.message : "Error updating profile";
        const status = msg === "User not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.updateProfileById = updateProfileById;
const getSellers = async (_req, res) => {
    try {
        const sellers = await userService.getSellers();
        res.status(200).json({ success: true, sellers });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching sellers";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getSellers = getSellers;
const getAdmins = async (_req, res) => {
    try {
        const admins = await userService.getAdmins();
        res.status(200).json({ success: true, admins });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching admins";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getAdmins = getAdmins;
/**
 * @desc    Get total count of registered buyers (admin only)
 * @route   GET /api/users/buyers
 * @access  Private/Admin
 */
const getBuyers = async (_req, res) => {
    try {
        const total = await userService.getBuyerCount();
        res.status(200).json({ success: true, total });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching buyer count";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getBuyers = getBuyers;
const suspendUser = async (req, res) => {
    try {
        const user = await userService.toggleSuspend(req.params.id);
        res.status(200).json({ success: true, isActive: user.isActive });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error updating user";
        const status = msg === "User not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.suspendUser = suspendUser;
/**
 * @desc    Pause a seller (sets sellerStatus to "paused" and isActive to false)
 * @route   PATCH /api/users/:id/pause
 * @access  Private/Admin
 */
const pauseSeller = async (req, res) => {
    try {
        const user = await userService.pauseSeller(req.params.id);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error pausing seller";
        const status = msg === "User not found" ? 404 : msg === "User is not a seller" ? 400 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.pauseSeller = pauseSeller;
/**
 * @desc    Reactivate a paused seller (restores sellerStatus to "approved" and isActive to true)
 * @route   PATCH /api/users/:id/reactivate
 * @access  Private/Admin
 */
const reactivateSeller = async (req, res) => {
    try {
        const user = await userService.reactivateSeller(req.params.id);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error reactivating seller";
        const status = msg === "User not found" ? 404 : msg === "Seller is not paused" ? 400 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.reactivateSeller = reactivateSeller;
/**
 * @desc    Soft-delete a user (sets isActive to false, pauses seller if applicable)
 * @route   DELETE /api/users/:id
 * @access  Private/Admin
 */
const deleteUser = async (req, res) => {
    try {
        const user = await userService.deleteUser(req.params.id);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error deleting user";
        const status = msg === "User not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.deleteUser = deleteUser;
/**
 * @desc    Degrade a seller back to buyer (clears seller role, status, and store info)
 * @route   DELETE /api/users/:id/seller
 * @access  Private/Admin
 */
const degradeSeller = async (req, res) => {
    try {
        const user = await userService.degradeSeller(req.params.id);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error degrading seller";
        const status = msg === "User not found" ? 404 : msg === "User is not a seller" ? 400 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.degradeSeller = degradeSeller;
//# sourceMappingURL=user.controller.js.map