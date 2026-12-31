import Fastify, { type FastifyServerOptions } from "fastify";
import { z } from "zod";
import { tradeSchema } from "./trade.ts";

export function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options);

  app.get("/health", async () => ({ ok: true }));

  app.post("/trades", async (request, reply) => {
    const result = tradeSchema.safeParse(request.body);

    if (!result.success) {
      return reply.code(400).send({ errors: z.flattenError(result.error).fieldErrors });
    }

    return reply.code(202).send({ eventId: result.data.eventId });
  });

  return app;
}