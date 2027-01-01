import { connect, type ChannelModel, type ConfirmChannel, type ConsumeMessage } from "amqplib";
import pg from "pg";
import { ZodError } from "zod";
import { tradeSchema } from "../../api/src/trade.ts";
import { saveTrade } from "./save-trade.ts";

const queue = "trades";
const deadQueue = "trades.dead";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://postgres:dev@localhost:5433/trades",
});

// Keep the app running if the database connection drops.
pool.on("error", (error) => console.error("Database error:", error.message));

// Check whether the error is caused by invalid message data.
function isBadMessage(error: unknown) {
  if (error instanceof SyntaxError || error instanceof ZodError) return true;
  // Postgres class 22 = data errors, class 23 = constraint violations.
  return error instanceof pg.DatabaseError && /^2[23]/.test(error.code ?? "");
}

async function moveToDeadQueue(channel: ConfirmChannel, message: ConsumeMessage, reason: string) {
  await new Promise<void>((resolve, reject) => {
    channel.sendToQueue(
      deadQueue,
      message.content,
      { persistent: true, headers: { reason } },
      (error) => (error ? reject(error) : resolve()),
    );
  });
}

async function handleMessage(channel: ConfirmChannel, message: ConsumeMessage) {
  try {
    const trade = tradeSchema.parse(JSON.parse(message.content.toString()));
    const result = await saveTrade(pool, trade);
    channel.ack(message);
    console.log(`${result}: ${trade.tradeId} version ${trade.version}`);
  } catch (error) {
    const reason = (error instanceof Error && error.message) || String(error);

    if (isBadMessage(error)) {
      await moveToDeadQueue(channel, message, reason);
      channel.ack(message);
      console.error("Moved to the dead letter queue:", reason);
    } else {
      // Give temporary issues a chance to recover before retrying.
      console.error("Will try again:", reason);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      channel.nack(message, false, true);
    }
  }
}

const connection = await connect(process.env.AMQP_URL ?? "amqp://localhost:5672", {
  recovery: {
    maxDelay: 5000,
    waitForConnect: false,
    async setup(model: ChannelModel) {
      const channel = await model.createConfirmChannel();
      channel.on("error", (error) => console.error("Channel error:", error.message));
      await channel.assertQueue(queue, { durable: true });
      await channel.assertQueue(deadQueue, { durable: true });
      await channel.prefetch(10);

      await channel.consume(queue, (message) => {
        if (!message) return;
        // Unacknowledged messages are requeued if the connection drops.
        handleMessage(channel, message).catch((error) =>
          console.error("Could not finish this message:", error.message),
        );
      });

      console.log("Waiting for trades");
    },
  },
});

connection.on("error", (error) => console.error("Queue error:", error.message));
