export function createMemberCache() {
  const values = new Map();

  function get(memberId) {
    return values.get(memberId);
  }

  function set(memberId, summary) {
    values.set(memberId, summary);
  }

  function invalidate(memberId) {
    values.delete(memberId);
  }

  function size() {
    return values.size;
  }

  return { get, set, invalidate, size };
}

export function remember(cache, memberId, summary) {
  cache.set(memberId, summary);
  return cache.get(memberId);
}
