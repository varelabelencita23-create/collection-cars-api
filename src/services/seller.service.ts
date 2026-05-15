import SellerRequest from "../models/SellerRequest.model";
import User from "../models/User.model";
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
    .populate("user", "name email avatar")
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

  request.status = "approved";
  request.reviewedAt = new Date();
  await request.save();

  await User.findByIdAndUpdate(request.user, {
    role: "seller",
    sellerStatus: "approved",
    "storeInfo.startDate": new Date(),
    ...(request.contactPhone ? { "storeInfo.whatsappNumber": request.contactPhone } : {}),
  });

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
