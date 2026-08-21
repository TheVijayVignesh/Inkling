export function rankPackets(packets) {
  return [...packets].sort((left, right) => right.weight - left.weight);
}

export function topPacket(packets) {
  return rankPackets(packets)[0];
}

export function rankCodes(packets) {
  return rankPackets(packets).map((packet) => packet.code);
}

export function weakestPacket(packets) {
  return rankPackets(packets).at(-1);
}
