const members = ["Asha", "Bo", "Chen"];

export function makeRoster() {
  let cursor = 0;
  const audit = [];

  function next() {
    if (cursor >= members.length) return undefined;
    const member = members[cursor];
    cursor += 1;
    audit.push(member);
    return member;
  }

  function remaining() {
    return members.length - cursor;
  }

  function history() {
    return audit.slice();
  }

  return { next, remaining, history };
}

export function preview() {
  var label = "preview";
  if (members.length > 0) {
    let current = members[0];
    label = current;
  }
  return label;
}

export function firstMember() {
  return members[0];
}

export function memberCount() {
  return members.length;
}

export function formatRemaining(roster) {
  return String(roster.remaining()) + " left";
}

export function isComplete(roster) {
  return roster.remaining() === 0;
}
