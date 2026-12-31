import { describe, expect, it } from "vitest";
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

function postTrade(payload: object) {
  return buildApp().inject({ method: "POST", url: "/trades", payload });
}

describe("POST /trades", () => {
  it("accepts a valid trade", async () => {
    const response = await postTrade(validTrade);

    expect(response.statusCode).toBe(202);
    expect(response.json()).toEqual({ eventId: validTrade.eventId });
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