import { Request, Response } from "express";
import { askGemini } from "./aiService";

const MAX_PROMPT_LENGTH = 2000;

export function renderAiPage(_req: Request, res: Response): void {
    res.render("ai/index");
}

export async function handleAskAi(req: Request, res: Response): Promise<void> {
    const rawPrompt = req.body?.prompt;

    if (typeof rawPrompt !== "string") {
        res.status(400).json({ error: "質問文を文字列で入力してください。" });
        return;
    }

    const prompt = rawPrompt.trim();

    if (!prompt) {
        res.status(400).json({ error: "質問文を入力してください。" });
        return;
    }

    if (prompt.length > MAX_PROMPT_LENGTH) {
        res.status(400).json({
            error: `質問文は ${MAX_PROMPT_LENGTH} 文字以内で入力してください。`,
        });
        return;
    }

    try {
        const answer = await askGemini(prompt);
        res.status(200).json({ answer });
    } catch (error) {
        console.error("AI ask error:", error);
        res.status(500).json({ error: "AI 応答の取得に失敗しました。" });
    }
}
