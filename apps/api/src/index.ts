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

// Keep the app running if the database connection drops.
pool.on("error", (error) => app.log.error(error, "Database error"));

const publisher = await createTradePublisher(
  process.env.AMQP_URL ?? "amqp://localhost:5672",
  app.log,
);

await app.listen({ port: 3000 });
