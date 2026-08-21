export function readyPackets(packets) {
  return packets.filter((packet) => packet.ready);
}

export function heavyPackets(packets, minimum) {
  return packets.filter((packet) => packet.weight >= minimum);
}

export function totalWeight(packets) {
  return packets.reduce((sum, packet) => sum + packet.weight, 0);
}

export function packetCodes(packets) {
  return packets.map((packet) => packet.code);
}
