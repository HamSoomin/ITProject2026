# AI質問機能 設計書

## 1. システム構成・レイヤー設計
既存の Express + TypeScript 構成に合わせ、AI 質問機能の責務を以下のとおり分割する。

- **ルーティング層（`src/apps/ai/aiRouter.ts`）**
  - 画面表示用ルートおよび AI 質問 API ルートの定義を行う。
- **コントローラー層（`src/apps/ai/aiController.ts`）**
  - リクエストボディの検証（未入力・空白のみ・文字数上限チェック）を行う。
  - サービス層を呼び出し、HTTP ステータスコードと JSON レスポンスを返却する。
- **サービス層（`src/apps/ai/aiService.ts`）**
  - 環境変数（`GEMINI_API_KEY`）を読み込み、`@google/genai` SDK を用いて Gemini API に質問を送信する。
  - 応答テキストを抽出し、コントローラー層へ返却する。
- **プレゼンテーション層（`views/ai/index.ejs` / `public/ai/ai.js`）**
  - 質問入力フォーム、送信ボタン、ローディング表示、回答・エラー表示エリアを提供する。
  - `fetch` を用いてバックエンド API を非同期呼び出しし、結果を画面に反映する。

## 2. ルーティング・API 仕様

### 2.1 画面表示
- **メソッド / パス**：`GET /ai`
- **処理内容**：AI 質問画面（`views/ai/index.ejs`）をレンダリングする。

### 2.2 AI 質問送信 API
- **メソッド / パス**：`POST /ai/ask`
- **リクエスト形式（JSON）**
  {
    "prompt": "ユーザーの質問文"
  }
- **レスポンス形式（成功時：`200 OK`）**
  {
    "answer": "Gemini からの回答テキスト"
  }
- **レスポンス形式（エラー時）**
  - `400 Bad Request`：未入力、空白のみ、または文字数上限超過の場合
    {
      "error": "質問文を入力してください。"
    }
  - `500 Internal Server Error`：API キー未設定や Gemini API 呼び出し失敗時
    {
      "error": "AI 応答の取得に失敗しました。"
    }

## 3. 環境変数・モデル設定
- **環境変数**：`GEMINI_API_KEY`（`.env` に設定し、サーバー起動時に読み込む）
- **対象モデル**：無料枠対応の Flash 系モデル（例：`gemini-3.8-flash` 等、設定値・定数で管理）

## 4. エラーハンドリング・セキュリティ方針
- **API キー秘匿**：`GEMINI_API_KEY` はサーバー側でのみ参照し、クライアント側（EJS / JS / レスポンス）には一切含めない。
- **入力検証**：`prompt` の型チェック、`trim()` 後の空文字チェック、最大文字数（例：2,000文字）チェックを実施する。
- **安全な描画**：フロントエンドでは回答文・エラーメッセージを `textContent` で描画し、意図しない HTML 実行（XSS）を防ぐ。
- **既存機能への影響回避**：既存の TODO ルートおよび DB 接続処理は変更せず、独立したモジュールとして登録する。

## 5. ファイル配置予定
- `src/apps/ai/aiRouter.ts`
- `src/apps/ai/aiController.ts`
- `src/apps/ai/aiService.ts`
- `views/ai/index.ejs`
- `public/ai/ai.js`
