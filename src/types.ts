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
/** Position snapshot around a liquidation. A flat position has `direction: null` and `size: "0"`. */
export type LiquidationPosition = { direction: "Long" | "Short" | null; size: string; revision: number };
export type LiquidationTrade = { trade_id: number; size: string; price: string };
/** Known values; the API may add others. */
export type LiquidationOutcome = "Takeover" | "OnBook" | "OrdersCancelled" | "InsuranceTakeover" | (string & {});
export type LiquidationTrigger = "Requested" | "OwnOrder" | (string & {});
export type LiquidationMarginGroup = "Cross" | "Isolated" | (string & {});
/** `outcome_detail` when `outcome` is "Takeover". */
export type LiquidationTakeoverDetail = { reason: "Backstop" | (string & {}); liquidator_id: string; trade_id: number; size: string; price: string; buffer: string | null };
/** `outcome_detail` when `outcome` is "OnBook". */
export type LiquidationOnBookDetail = { order_id: string; limit_price: string; requested: string; filled: string; trade_ids: number[];
  /** Only ever observed as null, so its non-null shape is not known. */
  takeover: unknown;
};
/** `outcome_detail` when `outcome` is "InsuranceTakeover". */
export type LiquidationInsuranceTakeoverDetail = { liquidator_id: string; trade_id: number; size: string; price: string;
  /** Only ever observed as null, so its non-null shape is not known. */
  fund: unknown;
  /** Only ever observed as null, so its non-null shape is not known. */
  shortfall: unknown;
};
/**
 * Known detail shapes. Narrow with a key check: `"reason" in detail` (Takeover),
 * `"order_id" in detail` (OnBook) or `"fund" in detail` (InsuranceTakeover).
 * An outcome added to the API later may carry a shape not listed here.
 */
export type LiquidationOutcomeDetail = LiquidationTakeoverDetail | LiquidationOnBookDetail | LiquidationInsuranceTakeoverDetail;
/**
 * One liquidation in one market. `liquidation_id` alone is not unique: the same id can appear
 * in several markets, so use `liquidation_id` + `market_id` as the key.
 * Prices, sizes and values are decimal strings.
 */
export type Liquidation = {
  liquidation_id: number;
  market_id: string;
  account_id: string;
  /** Null on older records. */
  margin_group: LiquidationMarginGroup | null;
  trigger: LiquidationTrigger;
  requested_by: string | null;
  /** Null on older records. */
  mark_price: string | null;
  /** Null on older records; an empty array means nothing was cancelled. */
  cancelled_order_ids: string[] | null;
  /** Null on older records; an empty array means nothing was cancelled. */
  cancelled_conditional_ids: string[] | null;
  position_before: LiquidationPosition | null;
  position_after: LiquidationPosition | null;
  outcome: LiquidationOutcome;
  /** Shape depends on `outcome`; null for "OrdersCancelled". */
  outcome_detail: LiquidationOutcomeDetail | null;
  trade_ids: number[];
  /** Empty when only orders were cancelled. */
  trades: LiquidationTrade[];
  /** Null when nothing was traded. */
  average_price: string | null;
  /** Amount actually liquidated (sum of size × price over `trades`), not the initial position value. Null when nothing was traded. */
  filled_value: string | null;
  created_at_ms: number;
  /** Null on older records. */
  sequencer_tx_hash: string | null;
  node_state_version: string;
};
