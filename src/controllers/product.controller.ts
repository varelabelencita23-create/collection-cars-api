import { Request, Response } from "express";
import * as productService from "../services/product.service";
import { PRODUCT_CATEGORIES, ProductCategory } from "../models/Product.model";

/**
 * @desc    Get a paginated list of products
 * @route   GET /api/products
 * @access  Public
 */
export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { brand, seller, search, model, category, page, limit, minRating } = req.query;
    const result = await productService.getProducts({
      brand: typeof brand === "string" ? brand : undefined,
      seller: typeof seller === "string" ? seller : undefined,
      search: typeof search === "string" ? search : undefined,
      model: typeof model === "string" ? model : undefined,
      category: typeof category === "string" ? category : undefined,
      minRating: minRating ? Number(minRating) : undefined,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching products";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get products similar to a given product (same brand + category)
 * @route   GET /api/products/similar/:id
 * @access  Public
 */
export const getSimilarProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const products = await productService.getSimilarProducts(req.params.id as string);
    res.status(200).json({ success: true, products });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching similar products";
    const status = msg === "Product not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get products of the authenticated user
 * @route   GET /api/products/mine
 * @access  Private
 */
export const getMyProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const products = await productService.getMyProducts(req.user!.id);
    res.status(200).json({ success: true, products });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching products";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get a product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await productService.getProductById(req.params.id as string);
    res.status(200).json({ success: true, product });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Product not found";
    res.status(404).json({ success: false, message: msg });
  }
};

/**
 * @desc    Create a product
 * @route   POST /api/products
 * @access  Private/Seller/Admin
 */
export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, model, description, category, condition, price, stock, brand } = req.body;
    if (!model || !price || !brand) {
      res.status(400).json({
        success: false,
        message: "model, price and brand are required",
      });
      return;
    }

    const files = req.files as Express.Multer.File[];
    const product = await productService.createProduct(
      {
        title,
        model,
        description,
        category: category as ProductCategory | undefined,
        condition,
        price: Number(String(price).replace(",", ".")),
        stock: Number(stock || 0),
        brand,
      },
      files || [],
      req.user!.id
    );
    res.status(201).json({ success: true, product });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error creating product";
    res.status(400).json({ success: false, message: msg });
  }
};

/**
 * @desc    Update a product by ID
 * @route   PUT /api/products/:id
 * @access  Private/Seller/Admin
 */
export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const files = req.files as Express.Multer.File[];

    // keptImages: Cloudinary URLs the client wants to preserve.
    // Sent as a repeated FormData field (one entry per URL) or a single string.
    // We only accept values that look like https:// Cloudinary URLs.
    let keptImages: string[] | undefined;
    if (req.body.keptImages !== undefined) {
      const raw = req.body.keptImages;
      keptImages = (Array.isArray(raw) ? raw : [raw]).filter(
        (u: unknown): u is string =>
          typeof u === "string" && u.startsWith("https://")
      );
    }

    if (typeof req.body.price === "string") {
      req.body.price = req.body.price.replace(",", ".");
    }

    const product = await productService.updateProduct(
      req.params.id as string,
      req.body,
      files || [],
      req.user!.id,
      req.user!.role,
      keptImages
    );
    res.status(200).json({ success: true, product });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error updating product";
    const status = msg === "Forbidden" ? 403 : msg === "Product not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    List all available product categories
 * @route   GET /api/products/categories
 * @access  Public
 */
export const getCategories = (_req: Request, res: Response): void => {
  res.status(200).json({ success: true, categories: PRODUCT_CATEGORIES });
};

/**
 * @desc    Get total count of all active products (admin stats)
 * @route   GET /api/products/count
 * @access  Private/Admin
 */
export const getProductCount = async (_req: Request, res: Response): Promise<void> => {
  try {
    const total = await productService.countActiveProducts();
    res.status(200).json({ success: true, total });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error counting products";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Bulk-update displayOrder for a list of products
 * @route   PATCH /api/products/reorder
 * @access  Private/Seller/Admin
 */
export const reorderProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: "items must be a non-empty array" });
      return;
    }
    await productService.reorderProducts(req.user!.id, req.user!.role, items);
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error reordering products";
    const status = msg === "Forbidden" ? 403 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};
/**
 * @desc    Toggle product visibility
 * @route   PATCH /api/products/:id/toggle-visibility
 * @access  Private/Seller/Admin
 */
export const toggleProductVisibility = async (
    req: Request,
    res: Response
): Promise<void> => {
  try {
    const product = await productService.toggleProductVisibility(
        req.params.id as string,
        req.user!.id,
        req.user!.role
    );

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error: unknown) {
    const msg =
        error instanceof Error
            ? error.message
            : "Error updating visibility";

    const status =
        msg === "Forbidden"
            ? 403
            : msg === "Product not found"
                ? 404
                : 400;

    res.status(status).json({
      success: false,
      message: msg,
    });
  }
};
/**
 * @desc    Delete a product by ID
 * @route   DELETE /api/products/:id
 * @access  Private/Seller/Admin
 */
export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await productService.deleteProduct(
      req.params.id as string,
      req.user!.id,
      req.user!.role
    );
    res.status(200).json({ success: true, product });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error deleting product";
    const status = msg === "Forbidden" ? 403 : 404;
    res.status(status).json({ success: false, message: msg });
  }
};
