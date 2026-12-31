import { describe, expect, it, vi } from "vitest";
import { buildApp } from "./app.ts";

const validTrade = {
  eventId: "7f0c1c1e-3b57-4a55-9d0e-2f6f0f8f4a11",
  tradeId: "T-1001",
  version: 1,
  type: "NEW",
  pair: "EURUSD",
  side: "BUY",
  quantity: "1000",
  price: "1.1000",
  tradedAt: "2027-01-04T09:30:00Z",
};

function postTrade(payload: object, publishTrade = vi.fn(async () => {})) {
  return buildApp({ publishTrade, listTrades: async () => [] }).inject({
    method: "POST",
    url: "/trades",
    payload,
  });
}

describe("POST /trades", () => {
  it("accepts a valid trade", async () => {
    const response = await postTrade(validTrade);

    expect(response.statusCode).toBe(202);
    expect(response.json()).toEqual({ eventId: validTrade.eventId });
  });

  it("puts a valid trade on the queue once", async () => {
    const publishTrade = vi.fn(async () => {});
    await postTrade(validTrade, publishTrade);

    expect(publishTrade).toHaveBeenCalledExactlyOnceWith(validTrade);
  });

  it("doesn't put an invalid trade on the queue", async () => {
    const publishTrade = vi.fn(async () => {});
    await postTrade({ ...validTrade, quantity: "-5" }, publishTrade);

    expect(publishTrade).not.toHaveBeenCalled();
  });

  it("asks the sender to try again if the queue is down", async () => {
    const publishTrade = vi.fn(async () => {
      throw new Error("Not connected to the queue");
    });
    const response = await postTrade(validTrade, publishTrade);

    expect(response.statusCode).toBe(503);
  });

  it("rejects a trade with a missing field", async () => {
    const { tradeId, ...withoutTradeId } = validTrade;
    const response = await postTrade(withoutTradeId);

    expect(response.statusCode).toBe(400);
    expect(response.json().errors).toHaveProperty("tradeId");
  });

  it.each([
    ["a negative quantity", { quantity: "-5" }, "quantity"],
    ["a quantity of zero", { quantity: "0.00" }, "quantity"],
    ["a price sent as a number", { price: 1.1 }, "price"],
    ["a version too big for the database", { version: 3_000_000_000 }, "version"],
    ["a time without a timezone", { tradedAt: "2027-01-04T09:30:00" }, "tradedAt"],
  ])("rejects %s", async (_name, change, field) => {
    const response = await postTrade({ ...validTrade, ...change });

    expect(response.statusCode).toBe(400);
    expect(Object.keys(response.json().errors)).toEqual([field]);
  });
});

describe("GET /trades", () => {
  it("returns the current trades", async () => {
    const trades = [{ tradeId: "T-1001", version: 1 }];
    const app = buildApp({ publishTrade: async () => {}, listTrades: async () => trades });
    const response = await app.inject({ method: "GET", url: "/trades" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(trades);
  });
});
