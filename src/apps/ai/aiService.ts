import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = "gemini-3.8-flash";

export async function askGemini(prompt: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
        throw new Error("GEMINI_API_KEY が設定されていません。");
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
    });

    const answer = response.text?.trim();

    if (!answer) {
        throw new Error("AI からの応答テキストが空でした。");
    }

    return answer;
}
