import { reportForMember } from "../services/reports.js";

export function routeMemberReport(id, context) {
  return reportForMember(id, context.cache);
}

export function routeLoanCount(id, context) {
  return reportForMember(id, context.cache)?.label;
}
