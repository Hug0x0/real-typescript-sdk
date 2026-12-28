import type { Liquidation, LiquidationInsuranceTakeoverDetail, LiquidationOnBookDetail, LiquidationTakeoverDetail } from "./types.js";

/** `outcome_detail` type for each known outcome. */
export type LiquidationDetailByOutcome = {
  Takeover: LiquidationTakeoverDetail;
  OnBook: LiquidationOnBookDetail;
  InsuranceTakeover: LiquidationInsuranceTakeoverDetail;
  OrdersCancelled: null;
};

/** Checks `outcome` and narrows `outcome_detail` to match. Trusts the API: the detail itself is not validated. */
export function isLiquidationOutcome<O extends keyof LiquidationDetailByOutcome>(
  liquidation: Liquidation,
  outcome: O,
): liquidation is Omit<Liquidation, "outcome" | "outcome_detail"> & { outcome: O; outcome_detail: LiquidationDetailByOutcome[O] } {
  return liquidation.outcome === outcome;
}
