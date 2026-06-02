import SellerRequest from "../models/SellerRequest.model";
import User from "../models/User.model";
import Product from "../models/Product.model";
import { uploadToCloudinary } from "../config/cloudinary";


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


export const getAllRequests = async (status?: string) => {
  const query: Record<string, unknown> = {};
  if (status) query.status = status;
  return SellerRequest.find(query)
    .populate("user", "name email avatar sellerStatus isActive")
    .sort({ createdAt: -1 });
};


export const approveRequest = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "pending") throw new Error("Request already processed");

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


export const pauseSeller = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "approved") throw new Error("Seller is not approved");

  const user = await User.findById(request.user);
  if (!user) throw new Error("User not found");
  if (user.isActive === false) throw new Error("Seller already deleted");

  await User.findByIdAndUpdate(request.user, { sellerStatus: "paused" });
  await Product.updateMany(
    { seller: request.user, isActive: true },
    { isActive: false, pausedBySystem: true }
  );

  return { sellerStatus: "paused", isActive: true };
};


export const reactivateSeller = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "approved") throw new Error("Seller is not approved");

  const user = await User.findById(request.user);
  if (!user) throw new Error("User not found");
  if (user.isActive === false) throw new Error("Seller is deleted");

  await User.findByIdAndUpdate(request.user, { sellerStatus: "approved" });
  await Product.updateMany(
    { seller: request.user, pausedBySystem: true },
    { isActive: true, pausedBySystem: false }
  );

  return { sellerStatus: "approved", isActive: true };
};


export const deleteSeller = async (requestId: string) => {
  const request = await SellerRequest.findById(requestId);
  if (!request) throw new Error("Request not found");

  const productIds = await Product.find({ seller: request.user }).distinct("_id");

  await User.findByIdAndUpdate(request.user, { isActive: false });
  await Product.updateMany({ seller: request.user }, { isActive: false, pausedBySystem: false });

  if (productIds.length > 0) {
    await User.updateMany(
      { favorites: { $in: productIds } },
      { $pull: { favorites: { $in: productIds } } }
    );
  }

  return { isActive: false };
};
