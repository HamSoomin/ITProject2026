# TODOアプリ V1 実装手順書

## 0. 前提・既存構成の確認
- 既存の `index.ts`（`/`、`/api/db-check`、静的配信 `public`、EJS設定 `views`）、`db.ts`（`export const pool`）、`package.json`、`tsconfig.json` は移動せず維持します（未確認の詳細は要確認）[cite: 5, 7, 9]。
- ブランチは `feature/todo-app` を使用します[cite: 5, 6]。
- 完了基準（一文）:
  - REQ-01: データ0件なら `GET /api/todo/v1/todos` の `data` が空配列になり、画面に「TODOがありません」と表示されること[cite: 7, 9]。
  - REQ-02: `trim` 後 `1〜100` 文字の `title` を送信すると登録され、一覧に反映されること[cite: 7, 9]。
  - REQ-03: 有効な `id` の完了状態を変更すると更新結果が返り、再読込後も状態が維持されること[cite: 7, 9]。
  - REQ-04: 有効な `id` を削除すると `204`（本文なし）が返り、一覧から消えること[cite: 7, 9]。

---

## 工程1: SQLファイルの作成とGit保存
- **対象ファイル:** `sql/todo/020_create_todo_tasks.sql`
- **作業内容:** `todo_tasks` テーブル（`id`、`title`、`completed`、`created_at` 等）を作成する `CREATE TABLE IF NOT EXISTS` 文を記述し、Git にコミットします[cite: 8, 9]。
- **確認コマンド:** `git status` / `git diff sql/todo/020_create_todo_tasks.sql`[cite: 9]
- **期待結果:** `sql/todo/020_create_todo_tasks.sql` が作成され、機密情報を含まない SQL が Git 管理下にあること[cite: 7, 9]。
- **失敗時に最初に見る場所:** ファイルパス（`sql/todo/`）と SQL 構文（カラム名・型・制約の食い違い）[cite: 5, 9]。

## 工程2: Neon SQL Editor でのテーブル作成（手動実行）
- **対象ファイル:** Neon SQL Editor（参照元: `sql/todo/020_create_todo_tasks.sql`）[cite: 9]
- **作業内容:** Neon コンソールの SQL Editor を開き、`020_create_todo_tasks.sql` の内容を貼り付けて手動実行します[cite: 9]。
- **確認コマンド:** Neon SQL Editor 上で `SELECT * FROM todo_tasks;` を実行[cite: 9]
- **期待結果:** エラーなくテーブルが作成され、0件の結果が返ること[cite: 9]。
- **失敗時に最初に見る場所:** Neon 側の接続先プロジェクト・ブランチ（`production`）および SQL 構文エラー表示[cite: 9, 11]。

## 工程3: DBアクセス層・API（一覧・登録・更新・削除）の実装
- **対象ファイル:** `src/apps/todo/todoModel.ts`、`src/apps/todo/todoController.ts`、`src/apps/todo/todoRouter.ts`[cite: 5, 9]
- **作業内容:**
  1. `todoModel.ts`: `db.ts` の `pool` を `import` し、一覧取得（`SELECT`）、登録（`INSERT`）、完了更新（`UPDATE`）、削除（`DELETE`）を順に実装します[cite: 8, 9, 11]。
  2. `todoController.ts`: `title`（`trim` 後 `1〜100` 文字）と `id`（`1` 以上の整数）の検証、0件時 `data: []`、削除成功時 `204`（本文なし）、エラー（`400`/`422`/`404`/`500`/`503`）を実装します[cite: 7, 8, 9]。
  3. `todoRouter.ts`: `GET /`、`POST /`、`PATCH /:id`、`DELETE /:id` をコントローラーへ紐づけます[cite: 7, 8, 9]。
- **確認コマンド:** `npx tsc --noEmit`[cite: 9]
- **期待結果:** TypeScript の型チェックがエラー 0 件で通ること[cite: 9]。
- **失敗時に最初に見る場所:** `import` の相対パス（`../../db` など）と `tsconfig.json` の設定[cite: 9]。

## 工程4: `index.ts` への最小限の追記（ルーター・画面ルート登録）
- **対象ファイル:** `index.ts`[cite: 5, 8, 9]
- **作業内容:** 既存の `/` と `/api/db-check` は変更せず、`app.use(express.json())` の追加と `todoRouter` の `/api/todo/v1/todos` への登録、および `/todo` 画面表示ルート（`res.render('todo/index')`）を最小限で追記します[cite: 5, 7, 8, 9]。
- **確認コマンド:** `git diff index.ts` およびローカルサーバー起動コマンド（`package.json` の `dev` / `start` スクリプト）[cite: 9]
- **期待結果:** 既存ルート（`/`、`/api/db-check`）が正常に応答し、`/api/todo/v1/todos` へリクエストが到達すること[cite: 5, 7, 9]。
- **失敗時に最初に見る場所:** `index.ts` のミドルウェア順（`express.json()` がルーター登録より前にあるか）と既存ルートの記述[cite: 8, 9]。

## 工程5: `TodoApi` クラスと `/todo` 画面の実装
- **対象ファイル:** `public/todo/todo.js`、`views/todo/index.ejs`[cite: 5, 8, 9]
- **作業内容:**
  1. `public/todo/todo.js`: `/api/todo/v1/todos` に対する `fetch` 処理をまとめた `TodoApi` クラスと、一覧描画・空状態表示（「TODOがありません」）・追加/完了切替/削除のイベント処理を実装します[cite: 7, 8, 9]。
  2. `views/todo/index.ejs`: 入力フォーム、一覧領域、エラー表示領域を配置し、`/todo/todo.js` を読み込みます[cite: 8, 9]。
- **確認コマンド:** ブラウザで `http://localhost:3000/todo` を開く（開発者ツール Network / Console 確認）[cite: 9, 11]
- **期待結果:** 初期表示で 0 件メッセージが表示され、画面操作から登録・完了切替・削除・リロード後の維持ができること[cite: 7, 9]。
- **失敗時に最初に見る場所:** ブラウザ Console のエラー表示、`/todo/todo.js` の読み込みパス、Network タブのステータスコード[cite: 9]。

## 工程6: ローカル・Vercel Preview・Production での動作確認と結果記録
- **対象ファイル:** `docs/todo/04_test_results.md`[cite: 5, 9]
- **作業内容:**
  1. ローカル環境で `/api/db-check`、`/todo`、CRUD 4操作と異常系（空白・101文字超・不正/未存在 `id`）を確認します[cite: 7, 9]。
  2. `feature/todo-app` を GitHub へプッシュし、Vercel Preview URL で同様に確認します[cite: 6, 7, 9]。
  3. Pull Request を作成して `main` へマージ後、Vercel Production URL で既存機能（`/`、`/api/db-check`）と TODO 機能を確認し、結果を `04_test_results.md` に記録します[cite: 5, 6, 7, 9]。
- **確認コマンド:** `git push origin feature/todo-app`（および各環境での画面・API確認）[cite: 6, 9]
- **期待結果:** 3環境すべてで TODO の CRUD と既存ルートが正常動作し、テスト結果文書がコミットされていること[cite: 5, 6, 9]。
- **失敗時に最初に見る場所:** Vercel の Environment Variables（`DATABASE_URL` 設定状況）とデプロイログ[cite: 9, 12]。