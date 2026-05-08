import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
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
          },
        },
        User: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            avatar: { type: "string" },
            role: { type: "string", enum: ["buyer", "seller", "admin"] },
            sellerStatus: {
              type: "string",
              enum: ["none", "pending", "approved", "rejected"],
            },
            storeInfo: { $ref: "#/components/schemas/StoreInfo" },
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

export const swaggerSpec = swaggerJsdoc(options);
