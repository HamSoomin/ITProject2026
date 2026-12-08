# TODOアプリ V1 設計書

## 1. 作るものとファイルの役割
既存ファイル（`/`、`db.ts`、`index.ts`、`package.json`、`tsconfig.json`）は維持し、TODO関連ファイルは専用フォルダに配置します。
- `public/todo/todo.js`: `TodoApi` クラスとブラウザ側DOM/Fetch処理
- `views/todo/index.ejs`: `/todo` 画面テンプレート
- `src/apps/todo/todoRouter.ts`: ルーティング定義
- `src/apps/todo/todoController.ts`: 入力検証、ステータス決定、エラー応答
- `src/apps/todo/todoModel.ts`: Neon DB（`pool`）を使ったCRUD SQL実行
- `sql/todo/020_create_todo_tasks.sql`: テーブル作成SQL
- `docs/todo/01_requirements.md` 〜 `04_test_results.md`: 各種ドキュメント
- ※ 確定していない実ファイル配置・詳細は「要確認」

## 2. リクエストはどこを通るか
- 画面表示（`/todo`）: ブラウザ → ルーター → `views/todo/index.ejs` → `public/todo/todo.js`（`TodoApi` でAPI呼び出し）
- REST API（`/api/todo/v1/todos`）: `TodoApi` → `index.ts` → `todoRouter.ts` → `todoController.ts` → `todoModel.ts` → `db.ts`（`pool`） → Neon PostgreSQL（Preview / Production 共通参照）

## 3. DBの設計
- テーブル名（案・要確認）: `todo_tasks`
- `id`: 1以上の整数、主キー（`SERIAL` または `IDENTITY`）
- `title`: `NOT NULL`、前後空白除去後 `1〜100` 文字（V1では更新対象外）
- `completed`（要確認）: `BOOLEAN`、`NOT NULL`、`DEFAULT false`
- `created_at`（要確認）: `TIMESTAMPTZ`、`NOT NULL`、`DEFAULT NOW()`
- 個人情報は扱わず、認証・優先度カラムはV1では作成しません。

## 4. APIの共通ルール
- ベースURL: `/api/todo/v1/todos`
- `id`: 1以上の整数、`title`: `trim` 後 `1〜100` 文字
- 成功: `GET` は `200`（0件時は `data: []`）、`DELETE` 成功時は `204`（本文なし）、`POST`/`PATCH` は共通仕様に準拠（要確認）
- エラー: 入力・制約不備は `400`/`422`、未発見は `404`、内部エラーは `500`、DB接続・利用不可は `503`

## 5. 機能別API設計
| 機能 | メソッド・URL | 入力 | 成功 | 失敗 | 確認方法 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 5.1 REQ-01 一覧 | `GET /api/todo/v1/todos` | なし | `200` / `{ data: [...] }`（0件時 `data: []`） | `400`/`500`/`503` | `/todo` 表示と一覧取得・0件時表示確認 |
| 5.2 REQ-02 登録 | `POST /api/todo/v1/todos` | `{ title }` | 成功JSON（共通仕様準拠・要確認） | `400`/`422`/`500`/`503` | 有効 `title` 登録・空白/101文字超エラー確認 |
| 5.3 REQ-03 完了更新 | `PATCH /api/todo/v1/todos/:id` | `id`（1以上の整数）、完了状態（要確認） | 成功JSON（共通仕様準拠・要確認） | `400`/`422`/`404`/`500`/`503` | 完了切替・再読込維持・不正/未存在 `id` 確認 |
| 5.4 REQ-04 削除 | `DELETE /api/todo/v1/todos/:id` | `id`（1以上の整数） | `204`（本文なし） | `400`/`422`/`404`/`500`/`503` | 削除後一覧消滅・`204`・再削除/未存在 `404` 確認 |

## 6. 画面とTodoApiの設計
- `/todo`（`views/todo/index.ejs`）にフォーム、一覧、0件時表示（「TODOがありません」等）、エラー表示を配置します。
- `TodoApi`（`public/todo/todo.js`）で `fetch` 通信をまとめ、画面描画ロジックと分離します。

## 7. エラーはどこで処理するか
- `todoController.ts`: 入力・`id` 検証（`400`/`422`）、対象なし（`404`）、DB接続・内部エラー（`503`/`500`）をまとめて処理します。
- `todoModel.ts`: SQL実行エラーを上位へ渡し、`TodoApi`/画面側で通信・応答エラーを画面表示へ反映します。

## 8. 実装への注意事項
- `index.ts` の追記は最低限（`express.json()` と `todoRouter` 登録のみ）とし、既存ルート・ファイルは移動しません。
- 接続文字列・パスワード・APIキーは記載せず、架空データのみ使用します。
- 共通仕様（成功JSON・ステータスコード詳細）および実ファイル配置・メソッド名の確定は「要確認」として確認します。