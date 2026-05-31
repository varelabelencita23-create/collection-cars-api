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
exports.deleteCatalog = exports.updateCatalog = exports.createCatalog = exports.getCatalogById = exports.getMyCatalogs = exports.getCatalogs = void 0;
const catalogService = __importStar(require("../services/catalog.service"));
const getCatalogs = async (req, res) => {
    try {
        const { seller, page, limit } = req.query;
        const result = await catalogService.getCatalogs({
            seller: typeof seller === "string" ? seller : undefined,
            page: page ? Number(page) : 1,
            limit: limit ? Number(limit) : 20,
        });
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching catalogs";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getCatalogs = getCatalogs;
const getMyCatalogs = async (req, res) => {
    try {
        const catalogs = await catalogService.getMyCatalogs(req.user.id);
        res.status(200).json({ success: true, catalogs });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching catalogs";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getMyCatalogs = getMyCatalogs;
const getCatalogById = async (req, res) => {
    try {
        const catalog = await catalogService.getCatalogById(req.params.id);
        res.status(200).json({ success: true, catalog });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Catalog not found";
        const status = msg === "Catalog not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.getCatalogById = getCatalogById;
const createCatalog = async (req, res) => {
    try {
        const bannerFile = req.file;
        const catalog = await catalogService.createCatalog(req.body, bannerFile, req.user.id);
        res.status(201).json({ success: true, catalog });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error creating catalog";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.createCatalog = createCatalog;
const updateCatalog = async (req, res) => {
    try {
        const bannerFile = req.file;
        const catalog = await catalogService.updateCatalog(req.params.id, req.body, bannerFile, req.user.id, req.user.role);
        res.status(200).json({ success: true, catalog });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error updating catalog";
        const status = msg === "Forbidden" ? 403 : msg === "Catalog not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.updateCatalog = updateCatalog;
const deleteCatalog = async (req, res) => {
    try {
        await catalogService.deleteCatalog(req.params.id, req.user.id, req.user.role);
        res.status(200).json({ success: true, message: "Catálogo eliminado" });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error deleting catalog";
        const status = msg === "Forbidden" ? 403 : 404;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.deleteCatalog = deleteCatalog;
//# sourceMappingURL=catalog.controller.js.map