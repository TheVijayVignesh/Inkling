import { readPackets, copyPackets } from "./source.js";
import { buildReport, formatReport } from "./report.js";

export function main() {
  const original = readPackets();
  const working = copyPackets(original);
  const report = buildReport(working);
  const line = formatReport(report);
  console.log(line);
  return line;
}

export function sourceCodes() {
  return readPackets().map((packet) => packet.code);
}

export function packetCount() {
  return readPackets().length;
}
