import Report from "../models/Report.model";
import { ReportReason, ReportStatus, ReportTargetType } from "../models/Report.model";

const POPULATE_REPORTER = { path: "reporter", select: "name email role" };

export const createReport = async (data: {
  reporter: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  description?: string;
}) => {
  return Report.create(data);
};

export const getReports = async (status?: string) => {
  const query: Record<string, unknown> = {};
  if (status) query.status = status;
  return Report.find(query)
    .sort({ createdAt: -1 })
    .populate(POPULATE_REPORTER);
};

export const updateReportStatus = async (id: string, status: ReportStatus) => {
  const report = await Report.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  ).populate(POPULATE_REPORTER);
  if (!report) throw new Error("Report not found");
  return report;
};

export const deleteReport = async (id: string) => {
  const report = await Report.findByIdAndDelete(id);
  if (!report) throw new Error("Report not found");
};
