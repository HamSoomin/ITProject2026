# AI質問機能 実装記録

## 1. パッケージ・環境変数設定
- **使用パッケージ**：`@google/genai`（Gemini API 公式 TypeScript / JavaScript SDK）
- **環境変数設定（`.env`）**
  - `.env` に `GEMINI_API_KEY` を設定し、サーバー起動時に読み込む構成とした。
  - `.gitignore` に `.env` が含まれていることを確認し、API キーがリポジトリにコミットされないよう管理した。

## 2. 実装ファイル一覧

| ファイルパス | 役割 |
| --- | --- |
| `src/apps/ai/aiService.ts` | `@google/genai` を初期化し、Gemini API へプロンプトを送信して応答テキストを取得する |
| `src/apps/ai/aiController.ts` | 入力バリデーション（未入力・空白のみ・文字数上限）およびレスポンス整形・エラー返却を行う |
| `src/apps/ai/aiRouter.ts` | `GET /ai`（画面表示）および `POST /ai/ask`（質問送信 API）のルーティングを定義する |
| `views/ai/index.ejs` | AI 質問フォーム、送信ボタン、ローディング表示、結果・エラー表示領域の画面テンプレート |
| `public/ai/ai.js` | `fetch` による非同期リクエスト送信、ローディング制御、`textContent` による安全な結果描画 |

## 3. 実装のポイント
- **既存構成との整合性**：既存の TODO 機能と同じ `Router` / `Controller` / `Service` の 3 層構成で `src/apps/ai/` 配下に分離し、エントリポイント側で `/ai` パスにマウントした。
- **モデル設定**：無料枠対応の `gemini-3.8-flash` を定数として定義し、将来的なモデル変更が容易な構造とした。
- **安全性・例外処理**：
  - `GEMINI_API_KEY` 未設定時や API 通信エラー時は `try / catch` で捕捉し、サーバーを停止させずにエラー JSON を返却する。
  - フロントエンド側は `textContent` でテキストを描画し、XSS リスクを防止した。

## 4. 疎通確認（事前テスト）
- `public/ai_test.html` を用いてブラウザから `generateContent` エンドポイントへの疎通テストを実施し、`gemini-3.8-flash` からの正常応答（`OK`）を確認した。
