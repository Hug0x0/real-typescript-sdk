export type Network = "mainnet" | "testnet";
export type Pagination = { cursor?: string; limit?: number };
export type Page<T> = { data: T[]; next_cursor?: string | null };
export type Market = { id: string; symbol: string; underlying: string; quote_unit: string; settlement_asset: string; price: string; created_at_ms: number; updated_at_ms: number };
export type MarketTicker = { market_id: string; symbol: string; mark_price: string; index_price: string; open_interest?: string | null; open_interest_value?: string | null; volume_24h: string; turnover_24h: string; perp_next_funding_rate?: string | null; perp_next_funding_time_ms?: number | null; updated_at_ms: number;
  /** Price of the most recent fill. */
  last_traded_price?: string | null;
  /** Last traded price 24h ago. */
  prev_price_24h?: string | null;
  /** Fractional 24h change: last_traded_price ÷ prev_price_24h − 1 ("-0.05" = −5%). */
  price_change_24h?: string | null;
  high_price_24h?: string | null;
  low_price_24h?: string | null;
  /** Fractional change of 24h volume versus the previous 24h ("0.25" = +25%). */
  volume_change_24h?: string | null;
};
export type PriceLevel = { price_level: string; volume: string };
export type MarketDepth = { market_id: string; buys: PriceLevel[]; sells: PriceLevel[]; updated_at_ms: number };
export type Trade = { id: string; market_id: string; side: string; buyer_account_id: string; seller_account_id: string; price: string; volume: string; buyer_fee_paid: string; seller_fee_paid: string; created_at_ms: number };
export type FundingPayment = { id: string; market_id: string; account_id: string; payment: string; position_side: string; position_size: string; rate?: string | null; updated_at_ms: number };
/** Position snapshot. `direction` is null when the position is flat (`size` "0"). */
export type LiquidationPosition = { direction: "Long" | "Short" | null; size: string; revision: number };
export type LiquidationTrade = { trade_id: number; size: string; price: string };
/** Known values, open to future ones. */
export type LiquidationOutcome = "Takeover" | "OnBook" | "OrdersCancelled" | "InsuranceTakeover" | (string & {});
export type LiquidationTrigger = "Requested" | "OwnOrder" | (string & {});
export type LiquidationMarginGroup = "Cross" | "Isolated" | (string & {});
/** Shape depends on `outcome`; narrow with `in` (e.g. `"order_id" in detail`). `unknown` fields have only been observed as null. */
export type LiquidationOutcomeDetail =
  /** OnBook */
  | { order_id: string; limit_price: string; requested: string; filled: string; trade_ids: number[]; takeover: unknown }
  /** Takeover */
  | { reason: string; liquidator_id: string; trade_id: number; size: string; price: string; buffer: string | null }
  /** InsuranceTakeover */
  | { liquidator_id: string; trade_id: number; size: string; price: string; fund: unknown; shortfall: unknown };
/** One row per market: `liquidation_id` can repeat, so the unique key is `liquidation_id` + `market_id`. */
export type Liquidation = { liquidation_id: number; market_id: string; account_id: string; margin_group: LiquidationMarginGroup | null; trigger: LiquidationTrigger; requested_by: string | null; mark_price: string | null; cancelled_order_ids: string[] | null; cancelled_conditional_ids: string[] | null;
  /** Position before liquidation; can exceed the liquidated amount (OnBook). */
  position_before: LiquidationPosition | null;
  position_after: LiquidationPosition | null;
  outcome: LiquidationOutcome;
  /** Null when nothing was traded (OrdersCancelled). */
  outcome_detail: LiquidationOutcomeDetail | null;
  trade_ids: number[]; trades: LiquidationTrade[]; average_price: string | null;
  /** Value actually liquidated (sum of trade size × price), not the value of `position_before`. */
  filled_value: string | null;
  created_at_ms: number; sequencer_tx_hash: string | null; node_state_version: string;
};
