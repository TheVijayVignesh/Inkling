import { checkout } from "../services/checkout.js";

export function routeCheckout(input, context) {
  return checkout(input, context);
}

export function routeCheckoutSafely(input, context) {
  try {
    return { ok: true, value: checkout(input, context) };
  } catch (error) {
    return { ok: false, error: error.name };
  }
}
