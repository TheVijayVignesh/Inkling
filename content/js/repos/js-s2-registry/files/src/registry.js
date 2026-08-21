export function createRegistry() {
  const records = new Map();
  const labels = new Set();
  const metadata = new WeakMap();

  function add(record, label) {
    records.set(record.id, record);
    labels.add(label);
    metadata.set(record, { created: true });
    return records.size;
  }

  function find(id) {
    return records.get(id);
  }

  function hasLabel(label) {
    return labels.has(label);
  }

  function describe(record) {
    return metadata.get(record)?.created === true;
  }

  function counts() {
    return { records: records.size, labels: labels.size };
  }

  function remove(id, label) {
    labels.delete(label);
    return records.delete(id);
  }

  return { add, find, hasLabel, describe, counts, remove };
}

export function sampleRecord(id) {
  return { id, name: "sample" };
}

export function labelKey(record) {
  return String(record.id);
}

export function isRecord(value) {
  return value !== null && typeof value === "object";
}

export function emptyCounts(registry) {
  return registry.counts();
}

export function recordName(registry, id) {
  return registry.find(id)?.name;
}
