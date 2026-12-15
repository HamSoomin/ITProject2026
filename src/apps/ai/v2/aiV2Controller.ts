import { Request, Response } from "express";
import {
    askInConversation,
    createConversation,
    deleteConversation,
    getConversationTurns,
    listConversations,
} from "./aiV2Service";


const MAX_BODY_BYTES = 16 * 1024; // 16 KiB
const MAX_TITLE_CODE_POINTS = 50;
const MAX_PROMPT_CODE_POINTS = 2000;
const POSITIVE_INT_REGEX = /^[1-9]\d*$/;
const DEFAULT_TURN_LIMIT = 20;

function countCodePoints(value: string): number {
    return Array.from(value).length;
}

function isBodyOverLimit(req: Request): boolean {
    const contentLengthHeader = req.get("content-length");
    if (contentLengthHeader) {
        const parsedLength = Number(contentLengthHeader);
        if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
            return true;
        }
    }

    if (req.body !== undefined) {
        const serializedBytes = Buffer.byteLength(JSON.stringify(req.body), "utf8");
        if (serializedBytes > MAX_BODY_BYTES) {
            return true;
        }
    }

    return false;
}

function parseConversationId(rawId: string | string[] | undefined): string | null {
    const value = Array.isArray(rawId) ? rawId[0] : rawId;
    if (typeof value !== "string") {
        return null;
    }
    const trimmed = value.trim();
    if (!POSITIVE_INT_REGEX.test(trimmed)) {
        return null;
    }
    return trimmed;
}

export function renderAiV2Page(_req: Request, res: Response): void {
    res.render("ai/v2/index");
}

export async function handleListConversations(_req: Request, res: Response): Promise<void> {
    try {
        const items = await listConversations();
        res.status(200).json({ items });
    } catch (error) {
        console.error("V2 list conversations error:", error);
        res.status(500).json({ error: "会話一覧の取得に失敗しました。" });
    }
}

export async function handleCreateConversation(req: Request, res: Response): Promise<void> {
    if (isBodyOverLimit(req)) {
        res.status(400).json({ error: "リクエストサイズが上限（16 KiB）を超えています。" });
        return;
    }

    const rawTitle = req.body?.title;
    if (typeof rawTitle !== "string") {
        res.status(400).json({ error: "会話名を文字列で入力してください。" });
        return;
    }

    const title = rawTitle.trim();
    const titleLength = countCodePoints(title);

    if (titleLength < 1 || titleLength > MAX_TITLE_CODE_POINTS) {
        res.status(400).json({
            error: `会話名は1〜${MAX_TITLE_CODE_POINTS}文字で入力してください。`,
        });
        return;
    }

    try {
        const item = await createConversation(title);
        res.status(201).json({ item });
    } catch (error) {
        console.error("V2 create conversation error:", error);
        res.status(500).json({ error: "会話の作成に失敗しました。" });
    }
}

export async function handleGetConversationTurns(req: Request, res: Response): Promise<void> {
    const conversationId = parseConversationId(req.params.id);
    if (!conversationId) {
        res.status(400).json({ error: "会話IDの形式が不正です。" });
        return;
    }

    try {
        const items = await getConversationTurns(conversationId, DEFAULT_TURN_LIMIT);
        if (items === null) {
            res.status(404).json({ error: "指定された会話が見つかりません。" });
            return;
        }

        res.status(200).json({ items });
    } catch (error) {
        console.error("V2 get turns error:", error);
        res.status(500).json({ error: "会話履歴の取得に失敗しました。" });
    }
}

export async function handleCreateConversationTurn(req: Request, res: Response): Promise<void> {
    if (isBodyOverLimit(req)) {
        res.status(400).json({ error: "リクエストサイズが上限（16 KiB）を超えています。" });
        return;
    }

    const conversationId = parseConversationId(req.params.id);
    if (!conversationId) {
        res.status(400).json({ error: "会話IDの形式が不正です。" });
        return;
    }

    const rawPrompt = req.body?.prompt;
    if (typeof rawPrompt !== "string") {
        res.status(400).json({ error: "質問文を文字列で入力してください。" });
        return;
    }

    const prompt = rawPrompt.trim();
    const promptLength = countCodePoints(prompt);

    if (promptLength < 1 || promptLength > MAX_PROMPT_CODE_POINTS) {
        res.status(400).json({
            error: `質問文は1〜${MAX_PROMPT_CODE_POINTS}文字で入力してください。`,
        });
        return;
    }

    try {
        const item = await askInConversation(conversationId, prompt);
        if (item === null) {
            res.status(404).json({ error: "指定された会話が見つかりません。" });
            return;
        }

        res.status(201).json({ item });
    } catch (error) {
        console.error("V2 create turn error:", error);
        res.status(500).json({ error: "AI 応答の取得または保存に失敗しました。" });
    }
}

export async function handleDeleteConversation(req: Request, res: Response): Promise<void> {
    const conversationId = parseConversationId(req.params.id);
    if (!conversationId) {
        res.status(400).json({ error: "会話IDの形式が不正です。" });
        return;
    }

    try {
        const deleted = await deleteConversation(conversationId);
        if (!deleted) {
            res.status(404).json({ error: "指定された会話が見つかりません。" });
            return;
        }

        res.status(200).json({ deletedId: conversationId });
    } catch (error) {
        console.error("V2 delete conversation error:", error);
        res.status(500).json({ error: "会話の削除に失敗しました。" });
    }
}
