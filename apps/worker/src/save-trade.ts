import type { Pool } from "pg";
import type { Trade } from "../../api/src/trade.ts";

export async function saveTrade(pool: Pool, trade: Trade) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const added = await client.query(
      `INSERT INTO trade_events (event_id, trade_id, version, type, payload)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (event_id) DO NOTHING`,
      [trade.eventId, trade.tradeId, trade.version, trade.type, trade],
    );

    if (added.rowCount === 1) {
      await client.query(
        `INSERT INTO trades (trade_id, version, status, pair, side, quantity, price, traded_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          trade.tradeId,
          trade.version,
          trade.type === "CANCEL" ? "CANCELLED" : "ACTIVE",
          trade.pair,
          trade.side,
          trade.quantity,
          trade.price,
          trade.tradedAt,
        ],
      );
    }

    await client.query("COMMIT");
    return added.rowCount === 1 ? "saved" : "duplicate";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
