import type { Server, Socket } from "socket.io";
import {
  claimSeat,
  getRecentMessages,
  insertMessage,
  releaseSeat,
} from "./chatModel";

const ROOM_ID = "lobby";
const MAX_USERNAME_LEN = 20;
const MAX_MESSAGE_LEN = 500;

export function registerChatSocket(io: Server): void {
  io.on("connection", (socket: Socket) => {
    let joinedClientKey: string | null = null;

    socket.on(
      "chat:join",
      async (
        payload: { clientKey?: string },
        ack?: (res: { ok: boolean; reason?: string; messages?: unknown[] }) => void
      ) => {
        const clientKey =
          typeof payload?.clientKey === "string" ? payload.clientKey.trim() : "";
        if (!clientKey) {
          ack?.({ ok: false, reason: "INVALID_CLIENT" });
          return;
        }

        const seatResult = await claimSeat(ROOM_ID, clientKey, socket.id);
        if (!seatResult.ok) {
          ack?.({ ok: false, reason: seatResult.reason ?? "FULL" });
          return;
        }

        joinedClientKey = clientKey;
        await socket.join(ROOM_ID);
        const messages = await getRecentMessages(ROOM_ID, 20);
        ack?.({ ok: true, messages });
      }
    );

    socket.on(
      "chat:send",
      async (
        payload: { username?: string; message?: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        if (!joinedClientKey) {
          ack?.({ ok: false, error: "NOT_JOINED" });
          return;
        }

        const username =
          typeof payload?.username === "string" ? payload.username.trim() : "";
        const message =
          typeof payload?.message === "string" ? payload.message.trim() : "";

        if (!username || username.length > MAX_USERNAME_LEN) {
          ack?.({ ok: false, error: "INVALID_USERNAME" });
          return;
        }
        if (!message || message.length > MAX_MESSAGE_LEN) {
          ack?.({ ok: false, error: "INVALID_MESSAGE" });
          return;
        }

        try {
          const saved = await insertMessage(ROOM_ID, username, message);
          io.to(ROOM_ID).emit("chat:message", saved);
          ack?.({ ok: true });
        } catch {
          ack?.({ ok: false, error: "DB_ERROR" });
        }
      }
    );

    socket.on("chat:leave", async (_payload, ack?: (res: { ok: boolean }) => void) => {
      if (joinedClientKey) {
        await releaseSeat(ROOM_ID, joinedClientKey);
        joinedClientKey = null;
      }
      await socket.leave(ROOM_ID);
      ack?.({ ok: true });
    });
  });
}
