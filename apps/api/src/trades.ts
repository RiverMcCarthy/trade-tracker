import type { Pool } from "pg";

export async function listTrades(pool: Pool) {
  const result = await pool.query(
    `SELECT trade_id AS "tradeId", version, status, pair, side, quantity, price, traded_at AS "tradedAt", updated_at AS "updatedAt"
     FROM trades
     ORDER BY updated_at DESC
     LIMIT 100`,
  );
  return result.rows;
}
