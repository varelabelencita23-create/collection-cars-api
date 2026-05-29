import SellerRequest from "../models/SellerRequest.model";
import User from "../models/User.model";
import Product from "../models/Product.model";
import { uploadToCloudinary } from "../config/cloudinary";

/**
 * Validates eligibility, uploads documents to Cloudinary, and creates a seller request.
 * Also sets the user's sellerStatus to "pending".
 * @throws If the user already has a pending request, is already a seller, or required files are missing
 */
export const createSellerRequest = async (
  userId: string,
  data: {
    businessName: string;
    description: string;
    instagramUrl?: string;
    facebookUrl?: string;
    tiktokUrl?: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
  },
  files: {
    idDocument?: Express.Multer.File[];
    productPhoto1?: Express.Multer.File[];
    productPhoto2?: Express.Multer.File[];
  }
) => {
  const existing = await SellerRequest.findOne({ user: userId, status: "pending" });
  if (existing) throw new Error("You already have a pending seller request");

  const user = await User.findById(userId);
  if (user?.role === "seller") throw new Error("You are already a seller");

  if (!files.idDocument?.[0]) {
    throw new Error("ID document is required");
  }
  if (!files.productPhoto1?.[0] || !files.productPhoto2?.[0]) {
    throw new Error("Exactly 2 product images are required");
  }

  const [idDocumentUrl, img1, img2] = await Promise.all([
    uploadToCloudinary(files.idDocument[0].buffer, "seller-requests/docs"),
    uploadToCloudinary(files.productPhoto1[0].buffer, "seller-requests/products"),
    uploadToCloudinary(files.productPhoto2[0].buffer, "seller-requests/products"),
  ]);

  await User.findByIdAndUpdate(userId, { sellerStatus: "pending" });

  return SellerRequest.create({
    user: userId,
    ...data,
    idDocumentUrl,
    productImages: [img1, img2],
  });
};

/**
 * Returns all seller requests, optionally filtered by status, newest first.
 * @param status - One of "pending", "approved", or "rejected"
 */
export const getAllRequests = async (status?: string) => {
  const query: Record<string, unknown> = {};
  if (status) query.status = status;
  return SellerRequest.find(query)
    .populate("user", "name email avatar sellerStatus isActive")
    .sort({ createdAt: -1 });
};

/**
 * Approves a pending seller request and upgrades the user's role to "seller".
 * @throws If the request is not found or has already been processed
 */
export const approveRequest = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "pending") throw new Error("Request already processed");

  // Update user FIRST so that if it fails the request stays "pending" and can be retried.
  // findByIdAndUpdate returns null silently when the user is not found — treat that as an error.
  const updatedUser = await User.findByIdAndUpdate(
    request.user,
    {
      $set: {
        role: "seller",
        sellerStatus: "approved",
        "storeInfo.storeName": request.businessName,
        "storeInfo.startDate": new Date(),
        ...(request.contactPhone ? { "storeInfo.whatsappNumber": request.contactPhone } : {}),
      },
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new Error("User not found — seller upgrade failed");
  }

  request.status = "approved";
  request.reviewedAt = new Date();
  await request.save();

  return request;
};

/**
 * Rejects a pending seller request with an optional admin comment.
 * @throws If the request is not found or has already been processed
 */
export const rejectRequest = async (requestId: string, comment?: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "pending") throw new Error("Request already processed");

  request.status = "rejected";
  request.reviewedAt = new Date();
  if (comment) request.adminComment = comment;
  await request.save();

  await User.findByIdAndUpdate(request.user, { sellerStatus: "rejected" });

  return request;
};

/**
 * Pauses an approved seller: sets sellerStatus to "paused" and hides all their products.
 * @throws If the request or user is not found, not approved, or already deleted
 */
export const pauseSeller = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "approved") throw new Error("Seller is not approved");

  const user = await User.findById(request.user);
  if (!user) throw new Error("User not found");
  if (user.isActive === false) throw new Error("Seller already deleted");

  await User.findByIdAndUpdate(request.user, { sellerStatus: "paused" });
  // Only hide products that are currently active — already-deleted products are untouched
  await Product.updateMany(
    { seller: request.user, isActive: true },
    { isActive: false, pausedBySystem: true }
  );

  return { sellerStatus: "paused", isActive: true };
};

/**
 * Reactivates a paused seller: sets sellerStatus back to "approved" and shows all their products.
 * @throws If the request or user is not found, not approved, or deleted
 */
export const reactivateSeller = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "approved") throw new Error("Seller is not approved");

  const user = await User.findById(request.user);
  if (!user) throw new Error("User not found");
  if (user.isActive === false) throw new Error("Seller is deleted");

  await User.findByIdAndUpdate(request.user, { sellerStatus: "approved" });
  // Only restore products that were hidden BY the system pause, not manually deleted ones
  await Product.updateMany(
    { seller: request.user, pausedBySystem: true },
    { isActive: true, pausedBySystem: false }
  );

  return { sellerStatus: "approved", isActive: true };
};

/**
 * Soft-deletes a seller: sets user isActive to false and hides all their products.
 * Also removes deleted products from all users' favorites to avoid dead references.
 * @throws If the request is not found
 */
export const deleteSeller = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");

  // Collect product IDs before deactivating for favorites cleanup
  const productIds = await Product.find({ seller: request.user }).distinct("_id");

  await User.findByIdAndUpdate(request.user, { isActive: false });
  // Permanent deletion — clear pausedBySystem so products stay hidden regardless
  await Product.updateMany({ seller: request.user }, { isActive: false, pausedBySystem: false });

  // Remove all deleted products from favorites arrays (cleanup dead references)
  if (productIds.length > 0) {
    await User.updateMany(
      { favorites: { $in: productIds } },
      { $pull: { favorites: { $in: productIds } } }
    );
  }

  return { isActive: false };
};
