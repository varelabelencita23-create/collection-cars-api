"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteReport = exports.updateReportStatus = exports.getReports = exports.createReport = void 0;
const Report_model_1 = __importDefault(require("../models/Report.model"));
const POPULATE_REPORTER = { path: "reporter", select: "name email role" };
const createReport = async (data) => {
    return Report_model_1.default.create(data);
};
exports.createReport = createReport;
const getReports = async (status) => {
    const query = {};
    if (status)
        query.status = status;
    return Report_model_1.default.find(query)
        .sort({ createdAt: -1 })
        .populate(POPULATE_REPORTER);
};
exports.getReports = getReports;
const updateReportStatus = async (id, status) => {
    const report = await Report_model_1.default.findByIdAndUpdate(id, { status }, { new: true, runValidators: true }).populate(POPULATE_REPORTER);
    if (!report)
        throw new Error("Report not found");
    return report;
};
exports.updateReportStatus = updateReportStatus;
const deleteReport = async (id) => {
    const report = await Report_model_1.default.findByIdAndDelete(id);
    if (!report)
        throw new Error("Report not found");
};
exports.deleteReport = deleteReport;
//# sourceMappingURL=report.service.js.map