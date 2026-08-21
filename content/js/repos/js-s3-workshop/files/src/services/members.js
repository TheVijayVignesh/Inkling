import { getMember } from "../repositories/members.js";
import { openForMember } from "../repositories/loans.js";
import { memberReport } from "../format/report.js";

export function readMemberReport(memberId, cache) {
  const cached = cache.get(memberId);
  if (cached) return cached;
  const member = getMember(memberId);
  if (!member) return undefined;
  const report = memberReport(member, openForMember(memberId));
  cache.set(memberId, report);
  return report;
}

export function memberName(memberId) {
  return getMember(memberId)?.name;
}
