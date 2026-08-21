import { getMember } from "../repositories/members.js";
import { openForMember, allLoans } from "../repositories/loans.js";
import { readMemberReport } from "./members.js";
import { formatLoans } from "../format/report.js";

export function reportForMember(id, cache) {
  const member = getMember(id);
  if (!member) return undefined;
  return { label: readMemberReport(id, cache), loans: formatLoans(openForMember(id)) };
}

export function reportAllLoans() {
  return allLoans();
}
