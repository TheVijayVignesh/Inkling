export function readEvents() {
  return [
    { id: 1, at: "2024-01-31T10:00:00-04:00", amount: 5 },
    { id: 2, at: "2024-02-01T09:00:00Z", amount: 7 },
    { id: 3, at: "2024-02-29T12:00:00Z", amount: 3 },
  ];
}

export function countEvents(events) {
  return events.length;
}

export function totalAmount(events) {
  return events.reduce((sum, event) => sum + event.amount, 0);
}
