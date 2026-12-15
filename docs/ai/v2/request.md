# AIと対話するアプリ V2 要望書（ドラフト）

## 0. 変更要望と共通条件の整理
- **WISH-V2-01**: 前のやり取りを踏まえ、同じ会話で追加質問したい。
- **WISH-V2-02**: 話題ごとに新しい会話を作成し、一覧から切り替えたい。
- **WISH-V2-03**: 再読み込み後も、保存した会話を選んで再開したい。

### 主な仕様・制約条件（資料基準）
- 基盤: V1の Express / TypeScript / Neon / Gemini API を引き継ぐ。
- 画面・API入口: V2は `/ai/v2/`、`/api/ai/v2/conversations`、往復は `/api/ai/v2/conversations/:id/turns`。
- テーブル: 会話と往復はV2専用テーブルに分ける（例: `ai_conversations`、`ai_conversation_turns`）。
- 文字数・サイズ制限:
  - 会話名: 前後空白を除いて 1〜50 Unicodeコードポイント
  - 質問: 1〜2,000 Unicodeコードポイント
  - JSON本文: 16 KiB 以内
- 表示・文脈送信ルール:
  - 画面表示: 選択中会話の最新20往復を古い順に表示（0件は正常）。
  - Gemini送信: 同じ会話の保存済み最新5往復を古い順に並べ、今回の質問を末尾に加えて渡す（新規会話の初回は今回の質問のみ）。
- 保存・エラー・公開制御:
  - 質問と回答は1往復として保存し、Gemini回答取得とDB保存の両方が成功してから `201` を返す。
  - 失敗時は入力を残して再操作できる状態に戻し、自動再送はしない。
  - 評価は原則ローカルで行い、公開環境ではV2のAPIを停止する（停止時は `503` 等）。
  - ログイン、権限管理、会話名変更・削除、V1履歴の移行は発展課題。

---

## 1. 現在の起動方法と構成
- **[確認済み / 資料・会話文脈]**:
  - Express + TypeScript 構成で、Neon PostgreSQL と Gemini API を利用し、Vercel 連携で運用している。
  - V1 の AI 機能・履歴、TOP、TODO アプリが既存機能として存在する。
- **[要確認 / 実リポジトリで確認]**:
  - `package.json` の起動・ビルド・型検査スクリプト（例: `npm run dev`、`npm run build` など）。
  - プロジェクト直下（`index.ts`、`db.ts`、`package.json`、`tsconfig.json` 等）と `src/apps/ai/`、`src/apps/todo/`、`views/`、`public/` の実際のディレクトリ・ファイル構成。

---

## 2. AI機能の追加先
- **[確認済み / 資料指定]**:
  - ソース配置案: `src/apps/ai/v2/`
  - ドキュメント配置案: `docs/ai/v2/`（`request.md`、`requirements.md`、`design.md`、`implementation-plan.md`、`test-results.md`）
  - SQL配置案: 資料の実装ファイル例では `sql/` 配下（手順書例では `sql/ai/040_create_ai_conversations.sql` の言及あり）。
  - ルート/API案: `/ai/v2/`、`/api/ai/v2/conversations`、`/api/ai/v2/conversations/:id/turns`。
- **[要確認 / 実リポジトリで確認]**:
  - V1 ルーター/コントローラー/モデル/ビューの正確なファイル名と `index.ts` へのマウント方法。
  - 既存 SQL ファイルの配置場所（`sql/` 直下か `sql/ai/` かなど）と採番ルール。

---

## 3. 壊してはいけない既存機能
- **[確認済み / 資料・会話文脈]**:
  - 既存の V1 画面・API・履歴機能。
  - TOP 画面および TODO アプリ（`src/apps/todo/`、`views/todo/index.ejs`、`public/todo/todo.js` 等）。
  - 既存の DB 接続および本番（`main` / `Production`）環境で稼働中の V1 機能。
- **[要確認 / 実リポジトリで確認]**:
  - V1 と V2 で共有する Gemini クライアント初期化処理やエラーハンドリングの仕様（破壊的変更を避ける箇所）。

---

## 4. 要望書の配置案と異なる点
- **[確認済み / 資料比較]**:
  - 資料内の「実装ファイル」一覧には `docs/ai/v2/` 配下に `01_requirements.md`〜`04_test_results.md` の記載がある一方、各プロンプト例および完成見本では `docs/ai/v2/request.md`、`docs/ai/v2/requirements.md`、`docs/ai/v2/design.md`、`docs/ai/v2/implementation-plan.md`、`docs/ai/v2/test-results.md` のファイル名が使われている。
  - 同様に SQL フォルダ構成も資料内の配置一覧と手順書例で表記差がある。
- **[要確認 / 実リポジトリで確認]**:
  - 現在のリポジトリにすでに `docs/ai/` や `sql/` がどの程度作られているか。

---

## 5. 不足情報と確認方法
- **[要確認項目と確認方法]**:
  1. **起動・型チェックコマンド**: `package.json` の `scripts` を確認する。
  2. **V1 AI 実装の詳細**: `src/apps/ai/` 配下のファイル構成、ルーティング、DB クエリ、Gemini 呼び出し関数、公開停止/環境変数制御の有無を確認する。
  3. **DB スキーマ・マイグレーション方法**: `db.ts` および `sql/` 配下の SQL 実行方法を確認する。
  4. **公開環境でのV2停止方法**: 環境変数フラグ等による制御方式を設計書（`docs/ai/v2/design.md`）で具体化する。
