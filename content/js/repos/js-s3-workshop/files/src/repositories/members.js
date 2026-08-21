const members = new Map([
  ["m1", { id: "m1", name: "Jo", kind: "standard" }],
  ["m2", { id: "m2", name: "Kai", kind: "student" }],
]);

export function getMember(id) {
  return members.get(id);
}

export function allMembers() {
  return [...members.values()].map((member) => ({ ...member }));
}

export function hasMember(id) {
  return members.has(id);
}
