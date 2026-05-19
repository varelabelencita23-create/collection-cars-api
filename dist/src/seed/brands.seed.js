"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedBrands = void 0;
const Brand_model_1 = __importDefault(require("../models/Brand.model"));
const BRANDS = [
    "Hot Wheels",
    "Matchbox",
    "Maisto",
    "Bburago",
    "Tomica",
    "Kyosho",
    "Greenlight",
    "Auto World",
    "Johnny Lightning",
    "M2 Machines",
];
const seedBrands = async () => {
    const count = await Brand_model_1.default.countDocuments();
    if (count > 0)
        return;
    const docs = BRANDS.map((name, index) => ({
        name,
        order: index + 1,
        isActive: true,
    }));
    await Brand_model_1.default.insertMany(docs);
    console.log(`[Seed] Inserted ${docs.length} brands`);
};
exports.seedBrands = seedBrands;
//# sourceMappingURL=brands.seed.js.map