import { createContext } from "./context.js";
import { routeCheckout } from "./routes/checkout.js";
import { routeMemberReport } from "./routes/report.js";

export function main() {
  const context = createContext();
  const result = routeCheckout({ memberId: "m2", bookId: "b3" }, context);
  const report = routeMemberReport("m2", context);
  console.log(result.receipt);
  console.log(report.label);
  return { receipt: result.receipt, report: report.label };
}

export function checkoutAnother(input) {
  return routeCheckout(input, createContext());
}
