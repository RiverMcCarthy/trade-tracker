import { connect, type ChannelModel, type ConfirmChannel } from "amqplib";
import type { Trade } from "./trade.ts";

type Log = { info(message: string): void; warn(message: string): void };

export async function createTradePublisher(url: string, log: Log, queue = "trades") {
  let channel: ConfirmChannel | undefined;

  // The library keeps reconnecting, and runs setup after each new connection.
  const connection = await connect(url, {
    recovery: {
      maxDelay: 5000,
      waitForConnect: false,
      async setup(model: ChannelModel) {
        const newChannel = await model.createConfirmChannel();
        newChannel.on("error", (error) => log.warn(`Queue channel error: ${error.message}`));
        await newChannel.assertQueue(queue, { durable: true });
        channel = newChannel;
        log.info("Connected to the queue");
      },
    },
  });

  connection.on("error", (error) => log.warn(`Queue connection error: ${error.message}`));
  connection.on("connect-failed", (error) => log.warn(`Can't reach the queue: ${error.message}`));
  connection.on("disconnect", () => {
    channel = undefined;
    log.warn("Lost the connection to the queue");
  });

  // Resolves only once RabbitMQ has confirmed it has the trade.
  async function publishTrade(trade: Trade): Promise<void> {
    const current = channel;
    if (!current) throw new Error("Not connected to the queue");

    await new Promise<void>((resolve, reject) => {
      current.sendToQueue(
        queue,
        Buffer.from(JSON.stringify(trade)),
        { persistent: true, contentType: "application/json", messageId: trade.eventId },
        (error) => (error ? reject(error) : resolve()),
      );
    });
  }

  return { publishTrade, close: () => connection.close() };
}
