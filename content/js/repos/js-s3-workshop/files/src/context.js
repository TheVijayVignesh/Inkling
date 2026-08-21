import { createClock } from "./clock.js";
import { createMemberCache } from "./cache.js";

export function createContext(instant = "2024-02-15T12:00:00Z") {
  return { clock: createClock(instant), cache: createMemberCache() };
}

export function contextClock(context) {
  return context.clock.now();
}
