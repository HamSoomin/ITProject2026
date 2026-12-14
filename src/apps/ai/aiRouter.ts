import { Router } from "express";
import { handleAskAi, renderAiPage } from "./aiController";

const router = Router();

router.get("/", renderAiPage);
router.post("/ask", handleAskAi);

export default router;
