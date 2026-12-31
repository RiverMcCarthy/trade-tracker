import { buildApp } from "./app.ts";
import { createTradePublisher } from "./queue.ts";
import pg from "pg";
import { listTrades } from "./trades.ts";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://postgres:dev@localhost:5433/trades",
});

const app = buildApp({
  logger: true,
  publishTrade: (trade) => publisher.publishTrade(trade),
  listTrades: () => listTrades(pool),
});

const publisher = await createTradePublisher(
  process.env.AMQP_URL ?? "amqp://localhost:5672",
  app.log,
);

await app.listen({ port: 3000 });
