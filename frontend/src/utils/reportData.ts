import type { RoadConditionReport } from "@/types";

export function isScenarioReport(report: Pick<RoadConditionReport, "description">) {
  return /^\[Data Skenario Uji(?:\s*[-:][^\]]*)?\]/i.test(report.description.trim());
}
