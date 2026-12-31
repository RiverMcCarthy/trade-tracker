import pg from "pg";
import { saveTrade } from "./save-trade.ts";

const pool = new pg.Pool({
  connectionString: "postgres://postgres:dev@localhost:5433/trades",
});

const trade = {
  eventId: "22222222-2222-4222-8222-222222222222",
  tradeId: "T-2",
  version: 1,
  type: "NEW" as const,
  pair: "EURUSD",
  side: "BUY" as const,
  quantity: "1000",
  price: "1.1000",
  tradedAt: "2027-01-04T09:30:00Z",
};

console.log(await saveTrade(pool, trade));
console.log(await saveTrade(pool, trade));

await pool.end();
