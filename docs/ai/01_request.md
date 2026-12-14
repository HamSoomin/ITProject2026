# AI質問機能追加 要望書

## 1. 概要・目的
- 既存の Express + TypeScript ベースの Web アプリケーションに、Gemini API を活用した AI 質問・回答機能を追加し、ユーザーの利便性を向上させる。
- ブラウザから直接 API キーを入力する疎通テスト段階から発展させ、サーバー（バックエンド）経由で安全に AI 応答を取得する構成とする。

## 2. 機能要件
- ユーザーが質問文を入力・送信できる UI の提供
- サーバー（Express）経由で Gemini API を呼び出し、回答結果を画面に表示する機能
- 未入力・文字数制限および API エラー発生時の基本的な例外処理・エラー表示

## 3. 非機能要件
- 既存アプリケーションのレイヤー構成（`Router` / `Controller` / `Service`）に合わせ、`src/apps/ai/` 配下にモジュールを分割する
- Gemini API キーはソースコードやリポジトリに直接記載せず、`.env` の環境変数で安全に管理する
- 既存の TODO 機能、データベース接続、既存ルーティングに影響を与えないこと

## 4. 実装対象ファイル・環境
- バックエンド：`src/apps/ai/aiRouter.ts`、`src/apps/ai/aiController.ts`、`src/apps/ai/aiService.ts`（およびエントリポイントでのルートマウント）
- フロントエンド：`views/ai/index.ejs`、`public/ai/ai.js` 等の画面・スクリプトファイル
- パッケージ・環境変数：`@google/genai`、`.env` における Gemini API キー設定

## 5. 進行手順
1. `docs/ai/01_request.md`（要望書）
2. `docs/ai/02_requirements.md`（要件定義書）
3. `docs/ai/03_design.md`（設計書）
4. `docs/ai/04_implementation.md`（実装記録）
5. `docs/ai/05_test_spec.md`（テスト仕様書・テスト結果）