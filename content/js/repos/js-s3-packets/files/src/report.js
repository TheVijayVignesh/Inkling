import { readyPackets, totalWeight } from "./select.js";
import { rankCodes } from "./rank.js";

export function buildReport(packets) {
  const ready = readyPackets(packets);
  return {
    readyCodes: rankCodes(ready),
    readyWeight: totalWeight(ready),
    count: ready.length,
  };
}

export function formatReport(report) {
  return report.readyCodes.join(",") + ":" + report.readyWeight;
}

export function summary(report) {
  return report.count + " ready";
}
