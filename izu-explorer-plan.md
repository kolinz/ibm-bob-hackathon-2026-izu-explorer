# 伊豆観光Webアプリ「IZU Explorer」— 実装プランファイル

**ステータス**: 🟡 実装待ち  
**元ドキュメント**: `2026-08-03 Bobootcamp_team1.md`  
**作成日**: 2026-08-03

---

## 🗺️ プロジェクト概要

**アプリ名**: IZU Explorer  
**目的**: 伊豆観光をより楽しく・便利にするオールインワンWebアプリ  
**対象ユーザー**: 伊豆を訪れる観光客（スマートフォンでの利用を主想定）

### 実装する4つの機能

| 機能 | 概要 |
|---|---|
| スタンプラリー | 観光名所を訪問するとスタンプ収集、ポイントを貯めてお土産プレゼント |
| 観光ルートMAP | ユーザーの好みに合わせた観光ルート提案と外部予約リンク |
| グルメマップ | 伊豆限定の飲食店マップ、会員投稿・レビュー機能 |
| Izu-Champion | バッジ発行システム＋OpenAI APIによるお土産・食べ歩きルートAIレコメンド |

---

## 技術スタック

| レイヤー | 技術 |
|---|---|
| Runtime | Node.js 24 |
| Backend | Express.js |
| DB | SQLite（better-sqlite3、同期API） |
| Frontend | Vanilla JavaScript（レスポンシブCSS） |
| 地図 | Leaflet.js + OpenStreetMap（CDN） |
| AI | OpenAI API（GPT-4o） |
| 認証 | なし（全機能ログイン不要） |

---

## ファイル構成

```
izu-explorer/
├── server.js          # Express + better-sqlite3
├── index.html         # メインアプリ（スタンプ・ルート・マップ・バッジ）
├── admin.html         # 管理画面（スポット・店舗・バッジ・スタンプポイント管理）
├── app.js             # フロントエンドメインJS
├── admin.js           # 管理画面JS
├── style.css          # レスポンシブCSS
├── initdb.js          # DB初期化スクリプト
├── package.json
├── .env.example
└── .gitignore
```

---

## DBテーブル設計（8テーブル）

| テーブル | 役割 |
|---|---|
| `spots` | 観光スポット（名前・座標・カテゴリ・スタンプポイント） |
| `restaurants` | 飲食店（名前・座標・カテゴリ・外部予約URL） |
| `reviews` | グルメレビュー投稿（店ID・ニックネーム・評価・コメント） |
| `stamp_records` | スタンプ取得記録（セッションID・スポットID・取得日時） |
| `point_records` | ポイント累計（セッションID・合計ポイント） |
| `gifts` | お土産プレゼント一覧（必要ポイント・名前・説明） |
| `badges` | Izu-Championバッジ定義（名前・条件・アイコン） |
| `badge_records` | バッジ取得記録（セッションID・バッジID・取得日時） |

---

## REST APIエンドポイント一覧

```
# スポット
GET  /api/spots                     # 観光スポット一覧（lat/lng付き）
GET  /api/spots/:id                 # スポット詳細

# 飲食店
GET  /api/restaurants               # 飲食店一覧（?category=&lat=&lng=で絞込可）
GET  /api/restaurants/:id           # 飲食店詳細

# レビュー
GET  /api/restaurants/:id/reviews   # レビュー一覧
POST /api/restaurants/:id/reviews   # レビュー投稿

# スタンプラリー
GET  /api/stamps/:sessionId         # セッションの取得済みスタンプ一覧
POST /api/stamps                    # スタンプ取得（{ sessionId, spotId }）
GET  /api/points/:sessionId         # ポイント合計取得

# バッジ
GET  /api/badges                    # バッジ一覧
GET  /api/badges/:sessionId         # セッションの取得済みバッジ
POST /api/badges/check/:sessionId   # バッジ取得条件チェック＆付与

# AIレコメンド
POST /api/ai/recommend              # { type: 'souvenir'|'route', preferences: [...] }

# お土産プレゼント
GET  /api/gifts                     # プレゼント一覧（ポイント条件付き）

# 管理画面用API
GET/POST/PUT/DELETE /api/admin/spots
GET/POST/PUT/DELETE /api/admin/restaurants
GET/POST/PUT/DELETE /api/admin/badges
GET/POST/PUT/DELETE /api/admin/gifts
GET  /api/admin/stats               # 利用統計（スタンプ取得数・レビュー数等）
```

---

## 画面構成（index.html — シングルページ4タブ）

```
[🗺️ ルートMAP] [🏛️ スタンプ] [🍜 グルメ] [🏆 バッジ]
```

各タブはJavaScriptでコンテンツを切り替え（SPAライク）。Leafletの地図は1インスタンスを共有。

---

## 📋 サブタスク一覧

| # | サブタスク | ファイル | ステータス |
|---|---|---|---|
| T1 | プロジェクト設定ファイル | `package.json` / `.env.example` / `.gitignore` | [ ] pending |
| T2 | DB初期化スクリプト | `initdb.js` | [ ] pending |
| T3 | サーバー骨格とDB接続 | `server.js` | [ ] pending |
| T4 | スポット・飲食店API | `server.js` | [ ] pending |
| T5 | スタンプラリーAPI | `server.js` | [ ] pending |
| T6 | レビュー投稿API | `server.js` | [ ] pending |
| T7 | バッジAPI | `server.js` | [ ] pending |
| T8 | AIレコメンドAPI | `server.js` | [ ] pending |
| T9 | 管理画面API | `server.js` | [ ] pending |
| T10 | レスポンシブCSS | `style.css` | [ ] pending |
| T11 | index.html構造とタブUI | `index.html` / `app.js` | [ ] pending |
| T12 | 観光ルートMAPタブ | `app.js` | [ ] pending |
| T13 | スタンプラリータブ | `app.js` | [ ] pending |
| T14 | グルメマップタブ | `app.js` | [ ] pending |
| T15 | Izu-Championバッジタブ | `app.js` | [ ] pending |
| T16 | AIレコメンド UI | `app.js` | [ ] pending |
| T17 | 管理画面 | `admin.html` / `admin.js` | [ ] pending |
| T18 | 動作確認・初期データ投入 | — | [ ] pending |

---

## T1: プロジェクト設定ファイル

**Intent**: Node.js 24対応のpackage.jsonを作成し、環境変数テンプレートと.gitignoreを用意する。

**Expected Outcomes**:
- `npm install` で依存関係がインストールできる
- `.env` に `OPENAI_API_KEY` と `PORT` を設定するだけで動作する

**Todo List**:
1. `package.json` を作成（name: `izu-explorer`, version: `1.0.0`, engines: `>=24.0.0`）
2. 依存関係を追加:
   - `express ^4.18.2`
   - `better-sqlite3 ^12.8.0`
   - `dotenv ^16.3.1`
   - `uuid ^9.0.1`
   - `openai ^4.0.0`
3. devDependencies に `nodemon ^3.0.1` を追加
4. scripts: `start: node server.js`, `dev: nodemon server.js`, `initdb: node initdb.js`
5. `.env.example` を作成（`PORT=3000`, `OPENAI_API_KEY=sk-...`）
6. `.gitignore` を作成（`node_modules/`, `.env`, `izu.db`, `*.log`）

**Status**: [ ] pending

---

## T2: DB初期化スクリプト

**Intent**: アプリに必要な8テーブルをすべて定義し、伊豆の初期サンプルデータを投入する。

**Expected Outcomes**:
- `npm run initdb` で `izu.db` が生成され、全テーブルにサンプルデータが入る
- スポット5件以上、飲食店5件以上、バッジ3件以上、お土産プレゼント3件以上が初期投入される

**Todo List**:
1. `initdb.js` を作成し、`better-sqlite3` で `izu.db` に接続
2. 以下のテーブルを `CREATE TABLE IF NOT EXISTS` で定義:
   - `spots`（id, name, description, lat, lng, category, stamp_points, image_url, external_url, sort_order）
   - `restaurants`（id, name, description, lat, lng, category, price_range, external_booking_url, image_url, sort_order）
   - `reviews`（id, restaurant_id, nickname, rating INTEGER 1-5, comment, created_at）
   - `stamp_records`（id, session_id, spot_id, created_at, UNIQUE(session_id, spot_id)）
   - `point_records`（id, session_id, total_points, updated_at）
   - `gifts`（id, name, description, required_points, image_url, contact_url, is_active INTEGER DEFAULT 1）
   - `badges`（id, name, description, icon_emoji, condition_type, condition_value, sort_order）
   - `badge_records`（id, session_id, badge_id, created_at, UNIQUE(session_id, badge_id)）
3. 伊豆の観光スポットサンプルデータを5件以上投入（例: 熱海城・修善寺・伊豆高原・城ヶ崎海岸・天城高原等）
4. 伊豆の飲食店サンプルデータを5件以上投入（ジャンル・価格帯・外部予約URLのプレースホルダー付き）
5. Izu-Championバッジのサンプルを3件投入（例: 初訪問バッジ・5スポット達成バッジ・グルメ通バッジ）
6. お土産プレゼントサンプルを3件投入（例: 伊豆みかんジュース100pt / わさびセット300pt / 干物詰め合わせ500pt）
7. `"Database initialized successfully!"` と各テーブルのレコード数を出力

**Relevant Context**:
- `stamp_records` の `UNIQUE(session_id, spot_id)` で同一スポットの二重スタンプを防ぐ
- `better-sqlite3` 同期API使用（コールバック禁止）

**Status**: [ ] pending

---

## T3: サーバー骨格とDB接続

**Intent**: Expressサーバーの骨格を作り、DBへの接続と定数定義を行う。

**Expected Outcomes**:
- `npm start` でサーバーが起動し、`GET /api/health` が `{"ok":true}` を返す
- すべてのAPIルートが骨格として定義されている（スタブOK）

**Todo List**:
1. `server.js` を作成し、`dotenv`, `express`, `better-sqlite3`, `uuid`, `openai` をインポート
2. DBを `better-sqlite3` で同期接続（`const db = new Database('izu.db')`）
3. 定数定義:
   - `PORT = process.env.PORT || 3000`
   - `OPENAI_API_KEY = process.env.OPENAI_API_KEY`
   - `MAX_REVIEW_PER_SESSION = 10`（1セッションのレビュー投稿上限）
4. Express ミドルウェア設定（`json()`, `static('.')`, CORS対応）
5. `GET /api/health` エンドポイントを実装
6. 全APIルートをスタブとして定義（`// TODO`）
7. `app.listen(PORT)` でサーバー起動

**Status**: [ ] pending

---

## T4: スポット・飲食店API

**Intent**: 観光スポットと飲食店の一覧・詳細取得APIを実装する。Leafletで地図表示するためlat/lngを含む。

**Expected Outcomes**:
- `GET /api/spots` が全スポットをlat/lng付きで返す
- `GET /api/restaurants?category=海鮮` でカテゴリ絞込ができる
- 詳細APIがimage_url・external_urlを含む全フィールドを返す

**Todo List**:
1. `GET /api/spots` — `SELECT * FROM spots ORDER BY sort_order` で全件取得
2. `GET /api/spots/:id` — スポット詳細取得
3. `GET /api/restaurants` — クエリパラメータ `category` での絞込対応
4. `GET /api/restaurants/:id` — 飲食店詳細取得（レビュー平均評価も含める）

**Relevant Context**:
- `better-sqlite3` の `.all()` / `.get()` を使う（コールバック禁止）
- カテゴリ絞込は `WHERE category = ?` で実装

**Status**: [ ] pending

---

## T5: スタンプラリーAPI

**Intent**: スタンプ取得とポイント計算のAPIを実装する。セッションIDで状態を管理し、認証なしで動作する。

**Expected Outcomes**:
- `POST /api/stamps` で同一スポットへの二重スタンプが防止される
- スタンプ取得時にポイントが自動加算される
- `GET /api/points/:sessionId` で累計ポイントが取得できる

**Todo List**:
1. `GET /api/stamps/:sessionId` — セッションの取得済みスタンプ一覧（spot情報をJOINして返す）
2. `POST /api/stamps` — `{ sessionId, spotId }` を受け取り:
   - `stamp_records` に `INSERT OR IGNORE` で追加（重複時はエラーではなくスキップ）
   - 新規取得の場合、`spots.stamp_points` を `point_records` に加算
   - レスポンスに `{ stamped: true/false, pointsEarned, totalPoints }` を含める
3. `GET /api/points/:sessionId` — 累計ポイント取得
4. `GET /api/gifts` — `required_points` 昇順で全プレゼント一覧取得

**Relevant Context**:
- `session_id` は `uuid` ライブラリで生成（クライアント側が `localStorage` に保持）
- `INSERT OR IGNORE` を使い、DBの `UNIQUE` 制約で二重スタンプを防ぐ

**Status**: [ ] pending

---

## T6: レビュー投稿API

**Intent**: 飲食店へのレビュー投稿と一覧取得APIを実装する。認証なしのため、ニックネーム入力方式。

**Expected Outcomes**:
- `POST /api/restaurants/:id/reviews` でレビューが投稿できる
- 評価1〜5のバリデーションが動作する
- `GET /api/restaurants/:id/reviews` でレビュー一覧が新着順で取得できる

**Todo List**:
1. `GET /api/restaurants/:id/reviews` — `ORDER BY created_at DESC` でレビュー一覧取得
2. `POST /api/restaurants/:id/reviews` — `{ nickname, rating, comment, sessionId }` を受け取り:
   - `rating` が1〜5の整数か検証
   - `nickname` が空でないか検証
   - `created_at` は `new Date().toISOString()` で記録
   - 投稿後、飲食店の平均評価を更新（または取得時に集計）

**Status**: [ ] pending

---

## T7: バッジAPI

**Intent**: Izu-Championバッジの定義一覧・取得済みバッジ確認・バッジ付与判定APIを実装する。

**Expected Outcomes**:
- `POST /api/badges/check/:sessionId` でバッジ付与条件を自動判定し、新たに取得したバッジをレスポンスで返す
- バッジ条件タイプ: `stamp_count`（スタンプN個以上）/ `review_count`（レビューN件以上）/ `points`（ポイントN以上）

**Todo List**:
1. `GET /api/badges` — バッジ一覧取得（`sort_order` 順）
2. `GET /api/badges/:sessionId` — セッションの取得済みバッジ一覧
3. `POST /api/badges/check/:sessionId` — バッジ付与判定:
   - セッションのスタンプ数・レビュー数・ポイントを集計
   - 全バッジを走査し、条件を満たしかつ未取得のものを `badge_records` に INSERT
   - 新たに取得したバッジをレスポンスで返す（`newBadges: [...]`）

**Relevant Context**:
- `condition_type` が `stamp_count` の場合: `SELECT COUNT(*) FROM stamp_records WHERE session_id = ?`
- `condition_type` が `review_count` の場合: `SELECT COUNT(*) FROM reviews WHERE session_id = ?`

**Status**: [ ] pending

---

## T8: AIレコメンドAPI

**Intent**: OpenAI API（GPT-4o）を使って、ユーザーの好みに応じたお土産コーディネートと食べ歩きルートを生成する。

**Expected Outcomes**:
- `POST /api/ai/recommend` で `type: 'souvenir'` のとき、好みに合わせたお土産提案テキストが返る
- `POST /api/ai/recommend` で `type: 'route'` のとき、食べ歩きルート提案テキストが返る
- `OPENAI_API_KEY` が未設定の場合は `{ ok: false, error: 'AI_NOT_CONFIGURED' }` を返す

**Todo List**:
1. `openai` ライブラリで `OpenAI` インスタンスを初期化
2. `POST /api/ai/recommend` を実装:
   - `{ type, preferences }` を受け取る（`preferences` は好みタグの配列）
   - `type === 'souvenir'` の場合:
     - `system`: 「あなたは伊豆観光の専門家です。お土産のコーディネートを提案してください。」
     - `user`: 好みリストをもとに具体的なお土産を3〜5件提案するよう指示
   - `type === 'route'` の場合:
     - 食べ歩きルートを時間帯（朝・昼・夕）ごとに提案
   - `model: 'gpt-4o'`, `max_tokens: 800` で `chat.completions.create()` を呼ぶ
   - レスポンス: `{ ok: true, recommendation: "<テキスト>" }`
3. `OPENAI_API_KEY` 未設定時のエラーハンドリング
4. API呼び出し失敗時の `try/catch` エラーハンドリング

**Relevant Context**:
- `better-sqlite3` と同様、エラーハンドリングは `try/catch`（同期/async版）で実装

**Status**: [ ] pending

---

## T9: 管理画面API

**Intent**: スポット・飲食店・バッジ・プレゼントのCRUD管理APIと、利用統計取得APIを実装する。

**Expected Outcomes**:
- 管理画面から観光スポット・飲食店・バッジ・プレゼントの追加・編集・削除ができる
- `GET /api/admin/stats` でスタンプ取得数・レビュー数・セッション数が確認できる
- 管理APIは簡易キー認証（`x-admin-key` ヘッダー）で保護する

**Todo List**:
1. 管理API認証ミドルウェアを実装:
   - `req.headers['x-admin-key']` が `process.env.ADMIN_KEY || 'admin123'` と一致するか確認
   - 不一致なら `401 Unauthorized` を返す
2. `GET/POST/PUT/DELETE /api/admin/spots` のCRUDを実装
3. `GET/POST/PUT/DELETE /api/admin/restaurants` のCRUDを実装
4. `GET/POST/PUT/DELETE /api/admin/badges` のCRUDを実装
5. `GET/POST/PUT/DELETE /api/admin/gifts` のCRUDを実装
6. `GET /api/admin/stats` を実装:
   - 総セッション数（`stamp_records` の `DISTINCT session_id` 数）
   - 総スタンプ取得数
   - 総レビュー数
   - バッジ取得ランキング（バッジ別取得数）
7. `.env.example` に `ADMIN_KEY=admin123` を追加

**Status**: [ ] pending

---

## T10: レスポンシブCSS

**Intent**: スマートフォン優先のレスポンシブCSSを実装する。4タブのナビゲーションと各コンテンツエリアのスタイルを定義する。

**Expected Outcomes**:
- スマートフォン（375px幅）でレイアウトが崩れない
- タブレット（768px）・PCでもきれいに表示される
- 伊豆・海・自然をイメージした配色（青緑系）で統一されている

**Todo List**:
1. CSS リセット・フォント設定（システムフォント使用）
2. カラーパレット定義（CSS変数）:
   - `--primary: #0a7a7a`（海のターコイズ）
   - `--secondary: #f4a22a`（みかんオレンジ）
   - `--bg: #f0f9f7`（薄い水色背景）
   - `--text: #2d3748`
3. ボトムナビゲーションバーのスタイル（スマホ固定底部4タブ）
4. タブコンテンツエリアのスタイル（スクロール可能、ナビ分の余白）
5. カードコンポーネントCSS（スポットカード・飲食店カード・バッジカード）
6. 地図コンテナCSS（`height: 300px` 固定、全幅）
7. モーダル・ポップアップCSS（スタンプ取得演出・AIレコメンド結果表示）
8. ボタン・フォームスタイル
9. スタンプカードCSS（スタンプ済み/未スタンプの視覚差別化）
10. バッジカードCSS（取得済み輝き演出・未取得グレーアウト）
11. `@media (min-width: 768px)` でタブレット/PC向け2カラムレイアウト

**Status**: [ ] pending

---

## T11: index.html構造とタブUI骨格

**Intent**: SPAライクな4タブのindex.htmlを実装し、タブ切り替えとセッションID管理の基盤を作る。

**Expected Outcomes**:
- ページ読み込み時に `localStorage` からセッションIDを取得（なければ新規生成）
- 4タブが切り替え可能で、Leaflet地図が正しく初期化される
- `app.js` の基本クラス/初期化関数が動作している

**Todo List**:
1. `index.html` を作成:
   - `<head>` に Leaflet CSS/JS CDN を追加（v1.9系）
   - ボトムナビゲーション4タブ（🗺️ルート / 🏛️スタンプ / 🍜グルメ / 🏆バッジ）
   - 各タブコンテンツの `<div>` プレースホルダー
   - `style.css` と `app.js` の読み込み
2. `app.js` を作成:
   - `localStorage` でセッションID管理（`getOrCreateSessionId()`）
   - `IzuApp` クラスの骨格（`init()`, `switchTab(tabName)`, `render*()`メソッドのスタブ）
   - 初期化: `DOMContentLoaded` で `new IzuApp().init()`
   - タブ切り替えロジック（active タブのコンテンツのみ表示）

**Status**: [ ] pending

---

## T12: 観光ルートMAPタブ

**Intent**: Leaflet.jsを使って伊豆の観光スポットを地図上にマーカー表示し、スポット情報・外部リンクを表示する。

**Expected Outcomes**:
- 伊豆エリア（中心: 34.9, 139.0 付近）にLeaflet地図が表示される
- スポットがマーカーとして地図上に表示され、クリックでポップアップが開く
- ポップアップに名前・説明・外部リンクボタンが表示される
- カテゴリフィルターでマーカーを絞り込める

**Todo List**:
1. `renderRouteMap()` メソッドを実装:
   - `GET /api/spots` でスポットデータを取得
   - Leaflet地図を `L.map()` で初期化（初回のみ、再レンダリング時は再利用）
   - OpenStreetMapタイルレイヤーを追加
   - 各スポットに `L.marker([lat, lng])` を追加
   - マーカークリックで `L.popup` に名前・説明・カテゴリ・外部リンクを表示
2. カテゴリフィルターUIを実装（自然・文化・体験・温泉 等）
3. 「ルートを生成する」ボタン（クリックすると選択スポットをルート順に並べてリスト表示）
4. 現在地ボタン（`navigator.geolocation` 対応デバイスで自分の位置をマーク）

**Relevant Context**:
- Leaflet は CDN から読み込み（`window.L` でアクセス）
- `invalidateSize()` をタブ切り替え時に呼ぶ（地図サイズ再計算）

**Status**: [ ] pending

---

## T13: スタンプラリータブ

**Intent**: スタンプ一覧表示・スタンプ取得・ポイント確認・お土産プレゼント一覧を実装する。

**Expected Outcomes**:
- 全スポットが「スタンプ済み/未」の状態で一覧表示される
- 「スタンプを押す」ボタンで取得処理が実行され、アニメーション演出が表示される
- 現在のポイントとプレゼント交換可能一覧が表示される

**Todo List**:
1. `renderStampRally()` メソッドを実装:
   - `GET /api/spots` と `GET /api/stamps/:sessionId` を並行フェッチ
   - 各スポットに「スタンプ済み（✅）/ 未取得（⬜）」を表示
   - 取得済みスポット数 / 全スポット数を進捗バーで表示
2. 「スタンプを押す」ボタンの実装:
   - `POST /api/stamps` を呼び出し
   - 取得成功時にスタンプアニメーション表示（CSS animation）
   - 「ポイント +XX！」の通知を表示
   - 取得後 `POST /api/badges/check/:sessionId` を呼んで新バッジをチェック
3. ポイント残高表示（`GET /api/points/:sessionId`）
4. お土産プレゼント一覧（`GET /api/gifts`）: 必要ポイント・達成可否を色分け表示

**Status**: [ ] pending

---

## T14: グルメマップタブ

**Intent**: Leaflet地図に飲食店マーカーを表示し、レビュー閲覧・投稿機能を実装する。

**Expected Outcomes**:
- 飲食店が地図とリスト両方で表示される
- 店舗タップで詳細（説明・価格帯・外部予約リンク・平均評価・レビュー一覧）が表示される
- ニックネーム・評価・コメントでレビューを投稿できる

**Todo List**:
1. `renderGourmetMap()` メソッドを実装:
   - `GET /api/restaurants` で飲食店データを取得
   - Leaflet地図（ルートMAPと共有インスタンス）に飲食店マーカーを表示
   - 別色マーカー（スポットと区別）でピン表示
2. 飲食店リストカードを実装（地図下にスクロール可能リスト）
3. 飲食店詳細モーダルを実装:
   - 名前・説明・価格帯（¥/¥¥/¥¥¥）・カテゴリ
   - 外部予約リンクボタン（`target="_blank"` で外部サイトへ）
   - 星評価表示（平均）
   - レビュー一覧（`GET /api/restaurants/:id/reviews`）
4. レビュー投稿フォームを実装:
   - ニックネーム入力・星評価選択・コメントテキスト
   - `POST /api/restaurants/:id/reviews` で送信
   - 投稿後にレビュー一覧を再取得・更新
5. カテゴリフィルター（海鮮・和食・カフェ・その他）

**Status**: [ ] pending

---

## T15: Izu-Championバッジタブ

**Intent**: 取得済みバッジと未取得バッジを一覧表示し、達成状況を可視化する。

**Expected Outcomes**:
- 取得済みバッジが輝き演出付きで表示される
- 未取得バッジはグレーアウトで条件が表示される
- ページ開時に自動でバッジ付与チェックが走る

**Todo List**:
1. `renderBadges()` メソッドを実装:
   - `GET /api/badges`（全バッジ）と `GET /api/badges/:sessionId`（取得済み）を並行フェッチ
   - 取得済み: アイコン大・名前・説明を輝き表示
   - 未取得: グレーアウト・条件テキスト（例: 「スタンプを5個集めよう」）を表示
2. ページ表示時に `POST /api/badges/check/:sessionId` を呼んで新バッジ付与をチェック
3. 新バッジ取得時に祝福モーダルを表示（バッジアイコン大・「🎉 バッジ取得！」）
4. 全バッジ進捗サマリー（X/Y バッジ取得済み）を上部に表示

**Status**: [ ] pending

---

## T16: AIレコメンドUI

**Intent**: OpenAI APIと連携した、お土産コーディネートと食べ歩きルート生成UIを実装する。

**Expected Outcomes**:
- 好みのタグを選択して「AIに相談」ボタンを押すとレコメンドが生成される
- 生成中はローディングスピナーが表示される
- 生成結果がカード形式で読みやすく表示される

**Todo List**:
1. バッジタブ下部またはナビ外の「AIアドバイス」セクションとして実装
2. 好みタグ選択UI:
   - お土産タイプ選択: `[食品] [工芸品] [体験] [お酒] [スイーツ]`
   - 予算選択: `[〜1,000円] [〜3,000円] [5,000円〜]`
3. 「お土産をAIコーディネート」ボタン → `POST /api/ai/recommend { type: 'souvenir', preferences: [...] }`
4. 食べ歩きルート生成UI:
   - 人数・時間帯・好みジャンル選択
   - 「食べ歩きルートをAI生成」ボタン → `POST /api/ai/recommend { type: 'route', preferences: [...] }`
5. ローディング状態のハンドリング（ボタン非活性化・スピナー表示）
6. `OPENAI_API_KEY` 未設定時は「AI機能はご利用いただけません」メッセージを表示
7. AI回答テキストを整形表示（改行対応・マークダウン簡易レンダリング）

**Status**: [ ] pending

---

## T17: 管理画面

**Intent**: スポット・飲食店・バッジ・プレゼントのCRUD管理と利用統計確認ができる管理画面を実装する。

**Expected Outcomes**:
- 管理キー入力でログインし、各データの追加・編集・削除ができる
- 利用統計（スタンプ取得数・レビュー数・バッジ取得ランキング）が確認できる
- 地図座標（lat/lng）の入力補助として地図クリック入力ができる

**Todo List**:
1. `admin.html` を作成:
   - 管理キー入力ログインフォーム（`localStorage` に保持）
   - タブナビゲーション: [📊 統計] [🏛️ スポット] [🍜 飲食店] [🏆 バッジ] [🎁 プレゼント]
2. `admin.js` を作成:
   - `AdminApp` クラスの骨格と認証ロジック（`x-admin-key` ヘッダー付与）
   - 統計タブ: `GET /api/admin/stats` で数値を表示
3. スポット管理タブ:
   - 一覧テーブル（名前・カテゴリ・スタンプポイント・緯度・経度）
   - 追加・編集フォーム（全フィールド）
   - 削除ボタン
   - Leaflet地図クリックでlat/lng自動入力
4. 飲食店管理タブ（スポット管理と同じパターン）
5. バッジ管理タブ（条件タイプ・条件値の編集）
6. プレゼント管理タブ（必要ポイント・有効/無効トグル）
7. 全CRUDで `x-admin-key` ヘッダーを付与するよう統一

**Status**: [ ] pending

---

## T18: 動作確認・初期データ投入

**Intent**: 全機能が連携して動作することを確認し、本番相当の初期データを投入する。

**Expected Outcomes**:
- スマートフォンブラウザで全タブが正常に動作する
- スタンプ→ポイント→バッジの連携フローが動作する
- AI APIが正常にレスポンスを返す（APIキー設定済みの場合）

**Todo List**:
1. `npm install && cp .env.example .env && npm run initdb && npm start`
2. API疎通確認:
   - `curl http://localhost:3000/api/health` → `{"ok":true}`
   - `curl http://localhost:3000/api/spots` → スポット一覧JSON
   - `curl http://localhost:3000/api/board-patterns` の代わりに `curl http://localhost:3000/api/gifts` → プレゼント一覧
3. ブラウザでスマートフォンビュー（DevTools デバイスエミュレーション）動作確認:
   - ルートMAPタブ: Leaflet地図表示・マーカークリック
   - スタンプタブ: スタンプ押す → ポイント加算 → バッジチェック
   - グルメタブ: 地図表示・詳細モーダル・レビュー投稿
   - バッジタブ: バッジ一覧・新バッジ祝福モーダル
4. 管理画面確認（`http://localhost:3000/admin.html`）
5. OpenAI API設定がある場合: AIレコメンドが正常に動作することを確認

**Status**: [ ] pending

---

## 📝 実装順序の依存関係

```
T1（設定）→ T2（DB）→ T3（サーバー骨格）
                         ↓
           T4（スポット・飲食店API）
           T5（スタンプAPI）         ─┐
           T6（レビューAPI）           ├→ T10（CSS）→ T11（HTML骨格）
           T7（バッジAPI）             │      ↓
           T8（AI API）               │  T12（ルートMAP）
           T9（管理API）             ─┘  T13（スタンプ）
                                        T14（グルメ）
                                        T15（バッジ）
                                        T16（AIレコメンドUI）
                                        T17（管理画面）
                                             ↓
                                        T18（動作確認）
```

- **T2 → T3 → T4〜T9** はサーバー側を順番に実装
- **T10 → T11** はフロントエンドの土台として先に完成させる
- **T12〜T17** は T11 完了後に並行実装可能
- **T18** はすべてのタスク完了後に実施
