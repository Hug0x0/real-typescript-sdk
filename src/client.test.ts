import { collect, paginate } from "./pagination.js";
import { describe, expect, it } from "vitest"; import { RealApiError } from "./errors.js"; import { RealIndexerClient } from "./client.js";
import { isLiquidationOutcome, type Liquidation } from "./index.js";
describe("RealIndexerClient", () => { it("unwraps single-resource responses", async () => { const client = new RealIndexerClient({ fetch: async () => new Response(JSON.stringify({ data: { market_id: "btc", buys: [], sells: [], updated_at_ms: 1 } })) }); expect((await client.marketDepth("btc")).market_id).toBe("btc"); }); it("throws a structured API error", async () => { const client = new RealIndexerClient({ fetch: async () => new Response("nope", { status: 429 }) }); await expect(client.health()).rejects.toBeInstanceOf(RealApiError); }); });
it("maps friendly pagination to REAL query fields", async () => { let requested = ""; const client = new RealIndexerClient({ fetch: async (input) => { requested = String(input); return new Response(JSON.stringify({ data: [] })); } }); await client.marketTickers({ limit: 25, cursor: "next" }); expect(requested).toContain("p%5Bs%5D=25"); expect(requested).toContain("p%5Bc%5D=next"); });


it.each(["markets", "marketTickers", "trades", "liquidations", "fundingPayments"] as const)(
  "%s exposes the API pagination cursor through Page.next_cursor",
  async (method) => {
    const client = new RealIndexerClient({
      fetch: async () => new Response(JSON.stringify({ data: [], pagination: { next_cursor: "page-2" } })),
    });
    expect((await client[method]()).next_cursor).toBe("page-2");
  },
);

it.each(["nested", "top-level"])("iterates %s cursors and stops at the final page", async (shape) => {
  const cursors: (string | null)[] = [];
  const client = new RealIndexerClient({
    fetch: async (input) => {
      const cursor = new URL(String(input)).searchParams.get("p[c]");
      cursors.push(cursor);
      if (cursors.length > 2) throw new Error("Requested beyond the final page");
      const next_cursor = cursor === null ? "page-2" : null;
      return new Response(JSON.stringify({
        data: [{ id: cursor === null ? "first" : "second" }],
        ...(shape === "nested" ? { pagination: { next_cursor } } : { next_cursor }),
      }));
    },
  });
  const trades = await collect(paginate((cursor) => client.trades({ limit: 1, cursor })));
  expect(trades.map((trade) => trade.id)).toEqual(["first", "second"]);
  expect(cursors).toEqual([null, "page-2"]);
});

it("exposes the ticker 24h statistics", async () => {
  const ticker = { market_id: "btc", symbol: "BTC-USDT", mark_price: "60122.3", index_price: "60122.3", volume_24h: "10.2988", turnover_24h: "624771.19", updated_at_ms: 1, last_traded_price: "60083.3", prev_price_24h: "62927.5", price_change_24h: "-0.0451980453696714", high_price_24h: "63624.4", low_price_24h: "59358.4", volume_change_24h: "-0.6287249", open_interest: "0.9623" };
  const client = new RealIndexerClient({ fetch: async () => new Response(JSON.stringify({ data: [ticker], pagination: { next_cursor: null } })) });
  const [first] = (await client.marketTickers()).data;
  expect(Number(first.last_traded_price) / Number(first.prev_price_24h) - 1).toBeCloseTo(Number(first.price_change_24h));
  expect([first.high_price_24h, first.low_price_24h, first.volume_change_24h, first.open_interest]).toEqual(["63624.4", "59358.4", "-0.6287249", "0.9623"]);
});

// Shapes taken from real responses; every identifier is fictitious.
const onBook = {
  liquidation_id: 1, market_id: "0xmarket-a", account_id: "0xaccount-a", margin_group: "Cross", trigger: "Requested", requested_by: "0xkeeper", mark_price: "407.926",
  cancelled_order_ids: [], cancelled_conditional_ids: [],
  position_before: { direction: "Short", size: "0.1870", revision: 21 }, position_after: { direction: "Short", size: "0.1230", revision: 22 },
  outcome: "OnBook", outcome_detail: { order_id: "1001", limit_price: "408.950", requested: "0.0640", filled: "0.0640", trade_ids: [11], takeover: null },
  trade_ids: [11], trades: [{ trade_id: 11, size: "0.0640", price: "408.140" }], average_price: "408.14", filled_value: "26.12096",
  created_at_ms: 1798235705822, sequencer_tx_hash: "0xtx-a", node_state_version: "1783554033",
} satisfies Liquidation;
const takeover = {
  liquidation_id: 1, market_id: "0xmarket-b", account_id: "0xaccount-a", margin_group: "Isolated", trigger: "Requested", requested_by: "0xkeeper", mark_price: "66.541",
  cancelled_order_ids: [], cancelled_conditional_ids: ["2001"],
  position_before: { direction: "Short", size: "103.37", revision: 6 }, position_after: { direction: null, size: "0", revision: 7 },
  outcome: "Takeover", outcome_detail: { reason: "Backstop", liquidator_id: "0xliquidator", trade_id: 12, size: "103.37", price: "66.541", buffer: "0" },
  trade_ids: [12], trades: [{ trade_id: 12, size: "103.37", price: "66.541" }], average_price: "66.541", filled_value: "6878.34317",
  created_at_ms: 1797473738500, sequencer_tx_hash: "0xtx-b", node_state_version: "1441760121",
} satisfies Liquidation;
const ordersCancelled = {
  liquidation_id: 2, market_id: "0xmarket-a", account_id: "0xaccount-b", margin_group: null, trigger: "OwnOrder", requested_by: null, mark_price: null,
  cancelled_order_ids: null, cancelled_conditional_ids: null, position_before: null, position_after: null,
  outcome: "OrdersCancelled", outcome_detail: null, trade_ids: [], trades: [], average_price: null, filled_value: null,
  created_at_ms: 1793023856000, sequencer_tx_hash: null, node_state_version: "142827036",
} satisfies Liquidation;

describe("liquidations", () => {
  const load = async () => (await new RealIndexerClient({
    fetch: async () => new Response(JSON.stringify({ data: [onBook, takeover, ordersCancelled], pagination: { next_cursor: null } })),
  }).liquidations()).data;

  it("returns one row per market, keyed by liquidation_id and market_id", async () => {
    const rows = await load();
    expect(rows).toEqual([onBook, takeover, ordersCancelled]);
    expect(new Set(rows.map((row) => row.liquidation_id)).size).toBe(2);
    expect(new Set(rows.map((row) => `${row.liquidation_id}:${row.market_id}`)).size).toBe(3);
  });

  it("reports the filled value, not the full position, for a partial OnBook liquidation", async () => {
    const [row] = await load();
    const [trade] = row.trades;
    expect(Number(trade.size) * Number(trade.price)).toBeCloseTo(Number(row.filled_value));
    expect(Number(row.position_before?.size)).toBeGreaterThan(Number(trade.size));
  });

  it("narrows outcome_detail by shape and keeps nulls", async () => {
    const summaries = (await load()).map(({ outcome_detail: detail }) => {
      if (detail === null) return null;
      if ("order_id" in detail) return detail.filled;
      return "reason" in detail ? detail.reason : detail.fund;
    });
    expect(summaries).toEqual(["0.0640", "Backstop", null]);
  });

  it("accepts future outcome, trigger, and margin group values", () => {
    const future: Liquidation = { ...ordersCancelled, outcome: "NewOutcome", trigger: "NewTrigger", margin_group: "NewGroup" };
    expect(future.outcome).toBe("NewOutcome");
  });

  it("narrows outcome details by outcome", async () => {
    const data = await load();
    const summaries = [...data, { ...ordersCancelled, outcome: "NewOutcome" } as Liquidation].map((row) => {
      if (isLiquidationOutcome(row, "OnBook")) return row.outcome_detail.filled;
      if (isLiquidationOutcome(row, "Takeover")) return row.outcome_detail.reason;
      if (isLiquidationOutcome(row, "OrdersCancelled")) return row.outcome_detail;
      return row.outcome;
    });
    expect(summaries).toEqual(["0.0640", "Backstop", null, "NewOutcome"]);
  });
});
