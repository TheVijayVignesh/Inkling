// Parse compact service rows such as "A12|ok|4" into grouped metrics.
const rowPattern = /^([A-Z])(\d+)\|(ok|hold|skip)\|(\d+)$/;

export function parseRow(text) {
  const match = rowPattern.exec(text.trim());
  if (!match) return null;
  const [, zone, rawId, status, rawUnits] = match;
  return { zone, id: Number(rawId), status, units: Number(rawUnits) };
}

export function parseBatch(text) {
  return text.split(/\r?\n/).map(parseRow).filter(Boolean);
}

export function totalsByZone(rows) {
  return rows.reduce((totals, { zone, units }) => {
    totals.set(zone, (totals.get(zone) ?? 0) + units);
    return totals;
  }, new Map());
}

export function acceptedRows(rows) {
  return rows.filter(({ status }) => status === "ok");
}

export function report(text) {
  const rows = parseBatch(text);
  const accepted = acceptedRows(rows);
  return [...totalsByZone(accepted)].sort(([a], [b]) => a.localeCompare(b));
}

export function rejectedLines(text) {
  return text.split(/\r?\n/).filter((line) => line.trim() && !rowPattern.test(line));
}

export function rowIds(rows) {
  return rows.map(({ zone, id }) => `${zone}${id}`);
}

export function maxUnits(rows) {
  return rows.reduce((max, row) => Math.max(max, row.units), 0);
}

export function statuses(rows) {
  return new Set(rows.map((row) => row.status));
}

export function countByStatus(rows) {
  return rows.reduce((counts, row) => counts.set(row.status, (counts.get(row.status) ?? 0) + 1), new Map());
}

export function rowsForZone(rows, zone) {
  return rows.filter((row) => row.zone === zone);
}

export function averageUnits(rows) {
  return rows.length ? rows.reduce((sum, row) => sum + row.units, 0) / rows.length : 0;
}

export function summarizeBatch(text) {
  const rows = parseBatch(text);
  return { parsed: rows.length, rejected: rejectedLines(text).length, accepted: acceptedRows(rows).length };
}

export function reportLines(text) {
  return report(text).map(([zone, units]) => `${zone}:${units}`);
}
