import { connect, type ChannelModel } from "amqplib";
import pg from "pg";
import { saveTrade } from "./save-trade.ts";

const queue = "trades";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://postgres:dev@localhost:5433/trades",
});

const connection = await connect(process.env.AMQP_URL ?? "amqp://localhost:5672", {
  recovery: {
    maxDelay: 5000,
    waitForConnect: false,
    async setup(model: ChannelModel) {
      const channel = await model.createChannel();
      channel.on("error", (error) => console.error("Channel error:", error.message));
      await channel.assertQueue(queue, { durable: true });
      await channel.prefetch(10);

      await channel.consume(queue, async (message) => {
        if (!message) return;

        try {
          const trade = JSON.parse(message.content.toString());
          const result = await saveTrade(pool, trade);
          channel.ack(message);
          console.log(`${result}: ${trade.tradeId} version ${trade.version}`);
        } catch (error) {
          console.error("Could not save this message:", error);
        }
      });

      console.log("Waiting for trades");
    },
  },
});

connection.on("error", (error) => console.error("Queue error:", error.message));
