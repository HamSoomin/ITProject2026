import express, { Request, Response } from "express";
import path from "path";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { pool } from "./db";
import todoRouter from "./src/apps/todo/todoRouter";
import aiRouter from "./src/apps/ai/aiRouter";
import { aiV2ApiRouter, aiV2PageRouter } from "./src/apps/ai/v2/aiV2Router";
import { chatRouter } from "./src/apps/chat/chatRouter";
import { registerChatSocket } from "./src/apps/chat/chatSocket";
import "dotenv/config";

const app = express(); // Expressアプリケーションを作成
const port: number = 3000; // ローカルで使用するポート番号

// ------------------------------
// Expressの基本設定
// ------------------------------
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // フォームから送信されたデータを受け取れるようにする
app.use(express.static(path.join(process.cwd(), "public"))); // CSSや画像などの静的ファイルを公開する

app.set("view engine", "ejs"); // テンプレートエンジンにEJSを設定
app.set("views", path.join(process.cwd(), "views")); // EJSファイルを保存するフォルダーを指定

// ------------------------------
// ルーティング
// ------------------------------

// 「/」にアクセスされたときの処理
app.get("/", (req: Request, res: Response): void => {
  res.send("Hello World!");
});

app.get("/todo", (_req: Request, res: Response): void => {
  res.render("todo/index");
});

app.use("/api/todos", todoRouter);

app.get("/api/db-check", async (_req, res) => {
  try {
    const result = await pool.query("SELECT 1 AS connection_test");
    res.json({
      status: "ok",
      database: result.rows[0].connection_test === 1 ? "connected" : "error",
    });
  } catch (error) {
    console.error("DB接続確認に失敗しました", error);
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.use("/ai/v2", aiV2PageRouter);
app.use("/api/ai/v2", aiV2ApiRouter);
app.use("/ai", aiRouter);
app.use(chatRouter);

// ------------------------------
// サーバー起動（HTTP + Socket.IO）
// ------------------------------

const httpServer = createServer(app);
const io = new Server(httpServer, {
  transports: ["websocket"],
});
registerChatSocket(io);

httpServer.listen(port, (): void => {
  console.log(`Server started: http://localhost:${port}`);
});
