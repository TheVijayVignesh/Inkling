export function createSession(name) {
  return {
    name,
    events: [],
    record(event) {
      this.events.push(event);
      return this.events.length;
    },
    label() {
      return this.name + " (" + this.events.length + ")";
    },
    makeLabelReader() {
      const read = () => this.label();
      return read;
    },
  };
}

export function recordWith(session, event) {
  return session.record.call(session, event);
}

export function recordMany(session, events) {
  return events.map((event) => session.record.call(session, event));
}

export function labelFrom(session) {
  return session.label.call(session);
}

export function bindLabel(session) {
  return session.label.bind(session);
}

export function eventCount(session) {
  return session.events.length;
}

export function emptySession(name) {
  return createSession(name);
}

export function describe(session) {
  return session.makeLabelReader()();
}

export function sessionName(session) {
  return session.name;
}

export function isSession(value) {
  return value && Array.isArray(value.events);
}
