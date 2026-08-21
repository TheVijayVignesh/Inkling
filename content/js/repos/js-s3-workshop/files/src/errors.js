export class MissingMemberError extends Error {
  constructor(id) {
    super("Unknown member: " + id);
    this.name = "MissingMemberError";
  }
}

export class UnavailableBookError extends Error {
  constructor(id) {
    super("Book unavailable: " + id);
    this.name = "UnavailableBookError";
  }
}

export function isDomainError(error) {
  return error instanceof MissingMemberError || error instanceof UnavailableBookError;
}
