export function readPackets() {
  return [
    { code: "A4", weight: 7, ready: true },
    { code: "B2", weight: 3, ready: false },
    { code: "C9", weight: 5, ready: true },
  ];
}

export function countPackets(packets) {
  return packets.length;
}

export function findPacket(packets, code) {
  return packets.find((packet) => packet.code === code);
}

export function copyPackets(packets) {
  return packets.map((packet) => ({ ...packet }));
}
