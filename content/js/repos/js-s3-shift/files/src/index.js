import { createShift } from "./shift.js";
import { formatHistory } from "./format.js";

const entries = [
  { label: "opening", amount: 5 },
  { label: "adjustment", amount: -2 },
  { label: "closing", amount: 4 },
];

export function main() {
  const shift = createShift(entries);
  const history = shift.run();
  const output = formatHistory(history);
  console.log(output);
  return output;
}

export function preview(entriesToUse) {
  const shift = createShift(entriesToUse);
  return shift.advance();
}

export function entryCount() {
  return entries.length;
}
