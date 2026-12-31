import Fastify, { type FastifyServerOptions } from "fastify";
import { z } from "zod";
import { tradeSchema, type Trade } from "./trade.ts";

type AppOptions = FastifyServerOptions & {
  publishTrade: (trade: Trade) => Promise<void>;
  listTrades: () => Promise<unknown[]>;
};

export function buildApp({ publishTrade, listTrades, ...options }: AppOptions) {
  const app = Fastify(options);

  app.get("/health", async () => ({ ok: true }));

  app.get("/trades", async () => listTrades());

  app.post("/trades", async (request, reply) => {
    const result = tradeSchema.safeParse(request.body);

    if (!result.success) {
      return reply.code(400).send({ errors: z.flattenError(result.error).fieldErrors });
    }

    try {
      await publishTrade(result.data);
    } catch (error) {
      request.log.error(error, "Could not put the trade on the queue");
      return reply.code(503).send({ error: "Trade not accepted. Please try again." });
    }

    return reply.code(202).send({ eventId: result.data.eventId });
  });

  return app;
}
