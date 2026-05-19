"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeFavorite = exports.addFavorite = exports.getFavorites = void 0;
const mongoose_1 = require("mongoose");
const User_model_1 = __importDefault(require("../models/User.model"));
const Product_model_1 = __importDefault(require("../models/Product.model"));
const getFavorites = async (userId) => {
    const user = await User_model_1.default.findById(userId).populate({
        path: "favorites",
        match: { isActive: true },
        populate: [
            { path: "brand", select: "name iconUrl" },
            { path: "seller", select: "name storeInfo" },
        ],
    });
    return user?.favorites ?? [];
};
exports.getFavorites = getFavorites;
const addFavorite = async (userId, productId) => {
    const product = await Product_model_1.default.findOne({ _id: productId, isActive: true });
    if (!product)
        throw new Error("Product not found");
    await User_model_1.default.findByIdAndUpdate(userId, {
        $addToSet: { favorites: new mongoose_1.Types.ObjectId(productId) },
    });
    return (0, exports.getFavorites)(userId);
};
exports.addFavorite = addFavorite;
const removeFavorite = async (userId, productId) => {
    await User_model_1.default.findByIdAndUpdate(userId, {
        $pull: { favorites: new mongoose_1.Types.ObjectId(productId) },
    });
    return (0, exports.getFavorites)(userId);
};
exports.removeFavorite = removeFavorite;
//# sourceMappingURL=favorite.service.js.map