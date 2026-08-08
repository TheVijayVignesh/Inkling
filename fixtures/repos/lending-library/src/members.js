// Members as loaded from the library's member list.
const MEMBERS = [
  { id: 'm-101', name: 'Ada Brooks', type: 'staff' },
  { id: 'm-102', name: 'Dr. Okafor', type: 'staff' },
  { id: 'm-201', name: 'Lina Park', type: 'student' },
  { id: 'm-202', name: 'Tom Reyes', type: 'student' },
];

export function findMember(id) {
  const member = MEMBERS.find((m) => m.id === id);
  if (!member) throw new Error(`No such member: ${id}`);
  return member;
}
