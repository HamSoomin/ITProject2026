import { Router, Request, Response, NextFunction } from "express";
import {
  handleCreateConversation,
  handleCreateConversationTurn,
  handleDeleteConversation,
  handleGetConversationTurns,
  handleListConversations,
  renderAiV2Page,
} from "./aiV2Controller";


export function isAiV2ApiDisabled(): boolean {
  const flag = process.env.AI_V2_API_DISABLED?.trim().toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

export function guardAiV2Api(_req: Request, res: Response, next: NextFunction): void {
  if (isAiV2ApiDisabled()) {
    res.status(503).json({
      error: "現在、AI チャット V2 API は停止中です。",
    });
    return;
  }
  next();
}

export const aiV2PageRouter = Router();
aiV2PageRouter.get("/", renderAiV2Page);

export const aiV2ApiRouter = Router();
aiV2ApiRouter.use(guardAiV2Api);
aiV2ApiRouter.get("/conversations", handleListConversations);
aiV2ApiRouter.post("/conversations", handleCreateConversation);
aiV2ApiRouter.delete("/conversations/:id", handleDeleteConversation);
aiV2ApiRouter.get("/conversations/:id/turns", handleGetConversationTurns);
aiV2ApiRouter.post("/conversations/:id/turns", handleCreateConversationTurn);
