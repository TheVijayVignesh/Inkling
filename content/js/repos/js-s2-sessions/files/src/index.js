// A session registry keeps per-user state while exposing a small audit API.
export function createSession(userId, clock = () => 0) {
  let active = true;
  let lastSeen = clock();
  const events = [];
  const session = {
    userId,
    touch(label = "visit") {
      if (!active) return false;
      lastSeen = clock();
      events.push({ label, at: lastSeen });
      return this;
    },
    close() {
      active = false;
      events.push({ label: "closed", at: clock() });
      return events.length;
    },
    status() {
      return { active, lastSeen, eventCount: events.length };
    },
    history() {
      return events.map((event) => ({ ...event }));
    },
  };
  return session;
}

export function makeRegistry(clock) {
  const sessions = new Map();
  return {
    open(userId) {
      if (!sessions.has(userId)) sessions.set(userId, createSession(userId, clock));
      return sessions.get(userId);
    },
    activeUsers() {
      return [...sessions.values()].filter((session) => session.status().active).map((session) => session.userId);
    },
    closeAll() {
      for (const session of sessions.values()) session.close();
      return sessions.size;
    },
    count() {
      return sessions.size;
    },
  };
}

export function summarize(session) {
  const { userId } = session;
  const state = session.status();
  return `${userId}:${state.active ? "open" : "closed"}:${state.eventCount}`;
}

export function touchDetached(session) {
  const touch = session.touch;
  return touch("detached");
}

export function copyHistory(session) {
  return session.history();
}

export function latestEvent(session) {
  return session.history().at(-1) ?? null;
}

export function registrySnapshot(registry) {
  return { count: registry.count(), active: registry.activeUsers() };
}
