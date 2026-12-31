import { z } from "zod";

// Keep decimals as strings to avoid floating point precision loss.
const positiveDecimal = z
  .string()
  .regex(/^\d+(\.\d+)?$/, "Must be a positive number written as text")
  .refine((value) => /[1-9]/.test(value), "Must be more than zero");

export const tradeSchema = z.object({
  eventId: z.uuid(),
  tradeId: z.string().min(1),
  version: z.int32().positive(),
  type: z.enum(["NEW", "AMEND", "CANCEL"]),
  pair: z.string().regex(/^[A-Z]{6}$/, "Must be six capital letters, e.g. EURUSD"),
  side: z.enum(["BUY", "SELL"]),
  quantity: positiveDecimal,
  price: positiveDecimal,
  tradedAt: z.iso.datetime({ offset: true }),
});

export type Trade = z.infer<typeof tradeSchema>;
