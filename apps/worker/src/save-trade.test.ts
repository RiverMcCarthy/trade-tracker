import { readFile } from "node:fs/promises";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Trade } from "../../api/src/trade.ts";
import { saveTrade } from "./save-trade.ts";
import { CANCELLED } from "node:dns";
import { version } from "node:os";

const server = "postgres://postgres:dev@localhost:5433";
const pool = new pg.Pool({ connectionString: `${server}/trades_test` });

// Makes a fresh test database each time.
beforeAll(async () => {
  const admin = new pg.Client({ connectionString: `${server}/postgres` });
  await admin.connect();
  await admin.query("DROP DATABASE IF EXISTS trades_test WITH (FORCE)");
  await admin.query("CREATE DATABASE trades_test");
  await admin.end();

  await pool.query(await readFile(new URL("../../../db/schema.sql", import.meta.url), "utf8"));
});

beforeEach(async () => {
  await pool.query("TRUNCATE trades, trade_events");
});

afterAll(async () => {
  await pool.end();
});

// A valid trade with a new eventId.
function makeTrade(changes: Partial<Trade> = {}): Trade {
  return {
    eventId: crypto.randomUUID(),
    tradeId: "T-1",
    version: 1,
    type: "NEW",
    pair: "EURUSD",
    side: "BUY",
    quantity: "1000",
    price: "1.1000",
    tradedAt: "2027-01-04T09:30:00Z",
    ...changes,
  };
}

async function currentTrades() {
  const result = await pool.query("SELECT trade_id, version, status, price FROM trades");
  return result.rows;
}

describe("saveTrade", () => {
  it("counts a message once, even if 10 copies arrive at the same moment", async () => {
    for (let i = 1; i <= 100; i++) {
      const trade = makeTrade({ tradeId: `T-${i}` });
      const results = await Promise.all(Array.from({ length: 10 }, () => saveTrade(pool, trade)));

      expect(results.filter((result) => result === "saved")).toHaveLength(1);
    }

    expect(await currentTrades()).toHaveLength(100);
  });

  it("keeps version 3 when version 2 arrives late", async () => {
    await saveTrade(pool, makeTrade({ version: 3, type: "AMEND", price: "1.3000" }));
    await saveTrade(pool, makeTrade({ version: 2, type: "AMEND", price: "1.2000" }));

    expect(await currentTrades()).toMatchObject([{ version: 3, price: "1.3000" }]);
  });

  it("marks a cancelled trade as cancelled", async () => {
    await saveTrade(pool, makeTrade());
    await saveTrade(pool, makeTrade({ version: 2, type: "CANCEL" }));

    expect(await currentTrades()).toMatchObject([{ version: 2, status: "CANCELLED" }]);
  });

  it("rejects a different message that claims the same version", async () => {
    await saveTrade(pool, makeTrade({ price: "1.1000" }));

    await expect(saveTrade(pool, makeTrade({ price: "9.9999" }))).rejects.toThrow("duplicate key");
    expect(await currentTrades()).toMatchObject([{ price: "1.1000" }]);
  });
});
