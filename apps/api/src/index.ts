import { buildApp } from "./app.ts";
import { createTradePublisher } from "./queue.ts";

const app = buildApp({
  logger: true,
  publishTrade: (trade) => publisher.publishTrade(trade),
});

const publisher = await createTradePublisher(
  process.env.AMQP_URL ?? "amqp://localhost:5672",
  app.log,
);

await app.listen({ port: 3000 });
