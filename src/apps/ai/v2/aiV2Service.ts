import { GoogleGenAI } from "@google/genai";
import { pool } from "../../../../db";

const MODEL_NAME = "gemini-3.8-flash";
const CONTEXT_TURN_LIMIT = 5;

export interface AiConversation {
    id: string;
    title: string;
    created_at: string;
    updated_at: string;
}

export interface AiConversationTurn {
    id: string;
    conversation_id: string;
    user_prompt: string;
    ai_response: string;
    created_at: string;
}

export async function deleteConversation(conversationId: string): Promise<boolean> {
    const result = await pool.query<{ id: string | number }>(
        `DELETE FROM ai_conversations
     WHERE id = $1
     RETURNING id`,
        [conversationId]
    );
    return result.rowCount !== null && result.rowCount > 0;
}


interface TurnRow {
    id: string | number;
    conversation_id: string | number;
    user_prompt: string;
    ai_response: string;
    created_at: Date | string;
}

interface ConversationRow {
    id: string | number;
    title: string;
    created_at: Date | string;
    updated_at: Date | string;
}

function toIsoString(value: Date | string): string {
    return value instanceof Date ? value.toISOString() : String(value);
}

function mapConversation(row: ConversationRow): AiConversation {
    return {
        id: String(row.id),
        title: row.title,
        created_at: toIsoString(row.created_at),
        updated_at: toIsoString(row.updated_at),
    };
}

function mapTurn(row: TurnRow): AiConversationTurn {
    return {
        id: String(row.id),
        conversation_id: String(row.conversation_id),
        user_prompt: row.user_prompt,
        ai_response: row.ai_response,
        created_at: toIsoString(row.created_at),
    };
}

export async function listConversations(): Promise<AiConversation[]> {
    const result = await pool.query<ConversationRow>(
        `SELECT id, title, created_at, updated_at
     FROM ai_conversations
     ORDER BY id DESC`
    );
    return result.rows.map(mapConversation);
}

export async function createConversation(title: string): Promise<AiConversation> {
    const result = await pool.query<ConversationRow>(
        `INSERT INTO ai_conversations (title)
     VALUES ($1)
     RETURNING id, title, created_at, updated_at`,
        [title]
    );
    return mapConversation(result.rows[0]);
}

export async function conversationExists(conversationId: string): Promise<boolean> {
    const result = await pool.query<{ exists: boolean }>(
        `SELECT EXISTS(SELECT 1 FROM ai_conversations WHERE id = $1) AS exists`,
        [conversationId]
    );
    return Boolean(result.rows[0]?.exists);
}

export async function getConversationTurns(
    conversationId: string,
    limit: number = 20
): Promise<AiConversationTurn[] | null> {
    const exists = await conversationExists(conversationId);
    if (!exists) {
        return null;
    }

    const result = await pool.query<TurnRow>(
        `SELECT id, conversation_id, user_prompt, ai_response, created_at
     FROM ai_conversation_turns
     WHERE conversation_id = $1
     ORDER BY id DESC
     LIMIT $2`,
        [conversationId, limit]
    );

    return result.rows.reverse().map(mapTurn);
}

export async function askInConversation(
    conversationId: string,
    prompt: string
): Promise<AiConversationTurn | null> {
    const exists = await conversationExists(conversationId);
    if (!exists) {
        return null;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY が設定されていません。");
    }

    // 保存済みの最新5往復を取得し、古い順に並べて文脈を組み立てる
    const recentRowsResult = await pool.query<TurnRow>(
        `SELECT id, conversation_id, user_prompt, ai_response, created_at
     FROM ai_conversation_turns
     WHERE conversation_id = $1
     ORDER BY id DESC
     LIMIT $2`,
        [conversationId, CONTEXT_TURN_LIMIT]
    );

    const recentTurnsChronological = recentRowsResult.rows.reverse();

    const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

    for (const turn of recentTurnsChronological) {
        contents.push({
            role: "user",
            parts: [{ text: turn.user_prompt }],
        });
        contents.push({
            role: "model",
            parts: [{ text: turn.ai_response }],
        });
    }

    contents.push({
        role: "user",
        parts: [{ text: prompt }],
    });

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
    });

    const answer = response.text?.trim();
    if (!answer) {
        throw new Error("AI からの応答テキストが空でした。");
    }

    // 回答が正常に得られた場合のみ1往復を保存し、会話の updated_at も更新する
    const insertedResult = await pool.query<TurnRow>(
        `INSERT INTO ai_conversation_turns (conversation_id, user_prompt, ai_response)
     VALUES ($1, $2, $3)
     RETURNING id, conversation_id, user_prompt, ai_response, created_at`,
        [conversationId, prompt, answer]
    );

    await pool.query(
        `UPDATE ai_conversations
     SET updated_at = NOW()
     WHERE id = $1`,
        [conversationId]
    );

    return mapTurn(insertedResult.rows[0]);
}