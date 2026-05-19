"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerSpec = void 0;
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "collection-cars-api",
            version: "1.0.0",
            description: "API for managing collectible cars",
        },
        tags: [
            { name: "Auth", description: "Authentication" },
            { name: "Brands", description: "Car brands" },
            { name: "Products", description: "Collectible car products" },
            { name: "Sellers", description: "Seller requests" },
            { name: "Store", description: "Seller store management" },
            { name: "Favorites", description: "User favorites" },
            { name: "Users", description: "User management (admin)" },
            { name: "Promotions", description: "Banners and promotional content (admin)" },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                },
            },
            schemas: {
                ErrorResponse: {
                    type: "object",
                    properties: {
                        success: { type: "boolean", example: false },
                        message: { type: "string" },
                    },
                },
                StoreInfo: {
                    type: "object",
                    properties: {
                        storeName: { type: "string" },
                        description: { type: "string" },
                        whatsappNumber: { type: "string" },
                        instagramUrl: { type: "string" },
                        facebookUrl: { type: "string" },
                        bannerImage: { type: "string" },
                        catalogPdfUrl: { type: "string" },
                        startDate: { type: "string", format: "date-time", description: "Set automatically when the admin approves the seller" },
                    },
                },
                User: {
                    type: "object",
                    properties: {
                        _id: { type: "string" },
                        name: { type: "string" },
                        email: { type: "string", format: "email" },
                        avatar: { type: "string", nullable: true },
                        role: { type: "string", enum: ["buyer", "seller", "admin"] },
                        sellerStatus: {
                            type: "string",
                            enum: ["none", "pending", "approved", "rejected", "paused"],
                        },
                        storeInfo: { $ref: "#/components/schemas/StoreInfo", nullable: true },
                        favorites: {
                            type: "array",
                            items: { type: "string", description: "Product ObjectId" },
                        },
                        isActive: { type: "boolean" },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },
                Brand: {
                    type: "object",
                    properties: {
                        _id: { type: "string" },
                        name: { type: "string" },
                        iconUrl: { type: "string" },
                        promoImageUrl: { type: "string" },
                        order: { type: "integer" },
                        isActive: { type: "boolean" },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },
                Product: {
                    type: "object",
                    properties: {
                        _id: { type: "string" },
                        title: { type: "string" },
                        model: { type: "string" },
                        description: { type: "string" },
                        category: { type: "string" },
                        price: { type: "number", minimum: 0 },
                        stock: { type: "integer", minimum: 0 },
                        images: {
                            type: "array",
                            items: { type: "string" },
                            minItems: 1,
                            maxItems: 3,
                        },
                        brand: { type: "string", description: "Brand ObjectId" },
                        seller: { type: "string", description: "Seller (User) ObjectId" },
                        isActive: { type: "boolean" },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },
                Promotion: {
                    type: "object",
                    properties: {
                        _id: { type: "string" },
                        imageUrl: { type: "string" },
                        type: { type: "string", enum: ["offer", "new_store"] },
                        isActive: { type: "boolean" },
                        order: { type: "integer" },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },
                SellerRequest: {
                    type: "object",
                    properties: {
                        _id: { type: "string" },
                        user: { type: "string", description: "User ObjectId" },
                        businessName: { type: "string" },
                        description: { type: "string" },
                        instagramUrl: { type: "string" },
                        facebookUrl: { type: "string" },
                        idDocumentUrl: { type: "string" },
                        productImages: {
                            type: "array",
                            items: { type: "string" },
                            minItems: 2,
                            maxItems: 2,
                        },
                        contactName: { type: "string" },
                        contactEmail: { type: "string", format: "email" },
                        contactPhone: { type: "string" },
                        status: {
                            type: "string",
                            enum: ["pending", "approved", "rejected"],
                        },
                        adminComment: { type: "string" },
                        reviewedAt: { type: "string", format: "date-time" },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },
            },
        },
        security: [{ bearerAuth: [] }],
    },
    apis: ["./src/routes/*.ts"],
};
exports.swaggerSpec = (0, swagger_jsdoc_1.default)(options);
//# sourceMappingURL=swagger.js.map