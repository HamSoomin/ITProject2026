import { pool } from "../../../db";

export interface ChatMessageRow {
  id: number;
  room_id: string;
  username: string;
  message: string;
  created_at: string;
}

export async function insertMessage(
  roomId: string,
  username: string,
  message: string
): Promise<ChatMessageRow> {
  const { rows } = await pool.query<ChatMessageRow>(
    `INSERT INTO chat_messages (room_id, username, message)
     VALUES ($1, $2, $3)
     RETURNING id, room_id, username, message, created_at`,
    [roomId, username, message]
  );
  return rows[0];
}

export async function getRecentMessages(
  roomId: string,
  limit = 20
): Promise<ChatMessageRow[]> {
  const { rows } = await pool.query<ChatMessageRow>(
    `SELECT id, room_id, username, message, created_at
     FROM (
       SELECT id, room_id, username, message, created_at
       FROM chat_messages
       WHERE room_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT $2
     ) sub
     ORDER BY created_at ASC, id ASC`,
    [roomId, limit]
  );
  return rows;
}

export async function claimSeat(
  roomId: string,
  clientKey: string,
  socketId: string,
  maxSeats = 5,
  ttlSeconds = 300
): Promise<{ ok: boolean; reason?: "FULL" | "ERROR" }> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
      `chat_room:${roomId}`,
    ]);
    await client.query(
      `DELETE FROM chat_seats WHERE room_id = $1 AND expires_at <= NOW()`,
      [roomId]
    );

    const existing = await client.query<{ seat_id: string }>(
      `SELECT seat_id FROM chat_seats WHERE room_id = $1 AND client_key = $2`,
      [roomId, clientKey]
    );

    if (existing.rowCount && existing.rowCount > 0) {
      await client.query(
        `UPDATE chat_seats
         SET socket_id = $1, expires_at = NOW() + ($2 || ' seconds')::interval, updated_at = NOW()
         WHERE room_id = $3 AND client_key = $4`,
        [socketId, ttlSeconds, roomId, clientKey]
      );
      await client.query("COMMIT");
      return { ok: true };
    }

    const countRes = await client.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM chat_seats WHERE room_id = $1`,
      [roomId]
    );
    const currentCount = Number(countRes.rows[0]?.cnt ?? "0");
    if (currentCount >= maxSeats) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "FULL" };
    }

    const seatId = `${roomId}:${clientKey}`;
    await client.query(
      `INSERT INTO chat_seats (seat_id, room_id, client_key, socket_id, expires_at)
       VALUES ($1, $2, $3, $4, NOW() + ($5 || ' seconds')::interval)`,
      [seatId, roomId, clientKey, socketId, ttlSeconds]
    );
    await client.query("COMMIT");
    return { ok: true };
  } catch {
    await client.query("ROLLBACK");
    return { ok: false, reason: "ERROR" };
  } finally {
    client.release();
  }
}

export async function releaseSeat(
  roomId: string,
  clientKey: string
): Promise<void> {
  await pool.query(
    `DELETE FROM chat_seats WHERE room_id = $1 AND client_key = $2`,
    [roomId, clientKey]
  );
}