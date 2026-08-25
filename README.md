# 🌊 IZU Explorer

伊豆観光をより楽しく・便利にするオールインワン Web アプリです。  
スマートフォンでの利用を主想定した、認証不要のシングルページアプリケーション（SPA）です。
IBM Champino Japan Forum のハッカソンで開発しました。
IBM Bobを使って[プランファイル]([izu-explorer-plan.md](https://github.com/kolinz/ibm-bob-hackathon-2026-izu-explorer/blob/main/izu-explorer-plan.md))を作り、それを元にIBM Bobで生成しました。

このようなプランプトを使っています。
「2026-08-03 Bobootcamp_team1.md を使って、レスポンシブなWebアプリを作って。Node.js 24 対応 , データベースが必要な場合はSQLIteを使って。管理画面必要なら管理画面を用意して、これらを実装するためのプランファイルを作って」です。

2026-08-03 Bobootcamp_team1.md というファイルは、下記のようなブレーンストーミングで構成されています。
```
## ブレインストーム(アイデア一覧)
- **あなたにぴったりの観光ルートMAP**
  - お店のチョイスから予約まで全て1つのルートでできる
- **お茶と食べ物のマリアージュイベント**
  - お茶と海産物
```
## 観光マップ例
<img width="1119" height="900" alt="image" src="https://github.com/kolinz/ibm-bob-hackathon-2026-izu-explorer/blob/main/docs/touristmap.png" />

## スタンプ例
<img width="1119" height="900" alt="image" src="https://github.com/kolinz/ibm-bob-hackathon-2026-izu-explorer/blob/main/docs/points.png" />

## izu-champion badge例
<img width="1119" height="900" alt="image" src="https://github.com/kolinz/ibm-bob-hackathon-2026-izu-explorer/blob/main/docs/badge.png" />

## リコメンド例
<img width="1119" height="900" alt="image" src="https://github.com/kolinz/ibm-bob-hackathon-2026-izu-explorer/blob/main/docs/recommend.png" />

## リコメンドされたグルメマップ例
<img width="1119" height="900" alt="image" src="https://github.com/kolinz/ibm-bob-hackathon-2026-izu-explorer/blob/main/docs/foodmap.png" />

---

## 機能一覧

| 機能 | 概要 |
|---|---|
| 🗺️ 観光ルートMAP | Leaflet 地図上に観光スポットをマーカー表示。カテゴリ絞込・外部リンク対応 |
| 🏛️ スタンプラリー | スポット訪問でスタンプ収集、ポイントを貯めてお土産プレゼントへ |
| 🍜 グルメマップ | 伊豆の飲食店を地図とリストで表示。レビュー投稿機能付き |
| 🏆 Izu-Champion | バッジ獲得システム + OpenAI API によるお土産・食べ歩きルートの AI レコメンド |

---

## 技術スタック

| レイヤー | 技術 |
|---|---|
| Runtime | Node.js 24 |
| Backend | Express.js |
| DB | SQLite（better-sqlite3、同期 API） |
| Frontend | Vanilla JavaScript（レスポンシブ CSS） |
| 地図 | Leaflet.js + OpenStreetMap |
| AI | OpenAI API（GPT-4o） |
| 認証 | なし（全機能ログイン不要） |

---

## ファイル構成

```
izu-explorer/
├── server.js       # Express サーバー + 全 REST API
├── initdb.js       # DB 初期化スクリプト（テーブル作成 + 初期データ投入）
├── index.html      # メインアプリ（4タブ SPA）
├── admin.html      # 管理画面
├── app.js          # フロントエンド JS（地図・スタンプ・グルメ・バッジ・AI）
├── admin.js        # 管理画面 JS
├── style.css       # レスポンシブ CSS
├── package.json
├── .env.example    # 環境変数テンプレート
└── izu.db          # SQLite データベース（initdb.js 実行後に生成）
```

---

## セットアップ手順

### 1. 依存パッケージのインストール

**コマンドプロンプト（cmd）または Mac/Linux ターミナルで実行してください。**

```bash
cd smartphone-app/izu-explorer
npm install
```

> **Windows PowerShell で以下のエラーが出る場合:**
> ```
> npm : このシステムではスクリプトの実行が無効になっているため...
> ```
> PowerShell の実行ポリシーにより `npm` コマンドが使えない状態です。以下のいずれかで解決できます。
>
> **方法A（推奨）: コマンドプロンプト（cmd）を使う**
> スタートメニューで「**cmd**」または「**コマンドプロンプト**」を検索して開き、同じコマンドを実行してください。PowerShell とは別アプリのため制限を受けません。
>
> **方法B: PowerShell の実行ポリシーを変更する（恒久的な解決）**
> PowerShell を**管理者として**開き（スタートメニューで「PowerShell」を右クリック → 「管理者として実行」）、以下を**一度だけ**実行します。
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```
> - `RemoteSigned` はインターネットからダウンロードしたスクリプトに署名を要求しつつ、ローカルスクリプトは実行できるポリシーです。
> - `-Scope CurrentUser` により変更は**現在のユーザーのみ**に適用され、他のユーザーやシステム全体には影響しません。
> - 実行後、PowerShell を**再起動**してから `npm install` を実行してください。

### 2. 環境変数の設定

`.env.example` をコピーして `.env` を作成します。

```bash
cp env.example .env
```

`.env` を開き、必要に応じて編集します。

```env
PORT=3000                        # サーバーのポート番号（デフォルト: 3000）
OPENAI_API_KEY=sk-...            # OpenAI API キー（AI レコメンド機能を使う場合のみ必要）
ADMIN_KEY=admin123               # 管理画面のアクセスキー（任意で変更推奨）
```

> **OpenAI API キーが未設定の場合**、AI レコメンド機能は「AI 機能はご利用いただけません」と表示されますが、それ以外の全機能は正常に動作します。

### 3. データベースの初期化

```bash
npm run initdb
```

実行すると `izu.db` が生成され、以下の初期データが投入されます。

| テーブル | 初期データ |
|---|---|
| 観光スポット | 7 件（熱海城・修善寺・城ヶ崎海岸・伊豆高原・天城高原・堂ヶ島・下田港） |
| 飲食店 | 7 件（海鮮・和食・カフェなど） |
| バッジ | 6 件（初訪問・5スポット達成・全制覇・グルメ通など） |
| プレゼント | 4 件（みかんジュース 100pt〜干物詰め合わせ 500pt） |

> **注意**: `npm run initdb` を複数回実行しても、既にデータが存在するテーブルには追加投入されません（冪等性あり）。

### 4. サーバー起動

```bash
npm start
```

起動に成功すると以下のメッセージが表示されます。

```
🌊 IZU Explorer server running at http://localhost:3000
```

開発時にファイル変更を自動検知して再起動したい場合は `npm run dev` を使用してください（nodemon が必要）。

---

## Docker で起動する

### 前提条件

- Docker および Docker Compose がインストールされていること

### 手順

```bash
cd smartphone-app/izu-explorer

# 1. 環境変数ファイルを作成（OPENAI_API_KEY を設定する場合）
cp .env.example .env
# .env を編集して OPENAI_API_KEY などを設定

# 2. イメージのビルドとコンテナ起動
docker compose up --build
```

起動に成功すると以下のメッセージが表示されます。

```
izu-explorer-app-1  | 🌊 IZU Explorer server running at http://localhost:3000
```

ブラウザで `http://localhost:3000` にアクセスしてください。

> **SQLite DB の永続化**
> コンテナを削除しても `izu_data` という Docker ボリュームにデータが保持されます。
> データをリセットしたい場合は `docker compose down -v` でボリュームごと削除してください。

### バックグラウンドで起動

```bash
docker compose up -d --build
```

### 停止

```bash
# コンテナのみ停止（データは保持）
docker compose down

# コンテナ + DB ボリュームを削除（全データリセット）
docker compose down -v
```

---

## アクセス方法

| URL | 説明 |
|---|---|
| `http://localhost:3000/` | メインアプリ（スマートフォン推奨） |
| `http://localhost:3000/admin.html` | 管理画面 |

### スマートフォンから実際に使う場合

PC と スマートフォンを同じ Wi-Fi に接続した状態で、PC の IP アドレスを使ってアクセスできます。

```
http://<PCのIPアドレス>:3000/
```

---

## スタンプデータの仕組み

### セッション ID（ブラウザ側）

- アプリ初回アクセス時に UUID を自動生成し、**ブラウザの `localStorage`** に保存します。
- ブラウザを閉じて再訪問しても同じ ID が使われ、スタンプ履歴が復元されます。

```
localStorage['izu_session_id'] = "xxxxxxxx-xxxx-4xxx-..."
```

### スタンプ・ポイント記録（サーバー側）

実際のデータは **サーバーの `izu.db`（SQLite）** に保存されます。

| テーブル | 内容 |
|---|---|
| `stamp_records` | セッション ID × スポット ID の取得記録。`UNIQUE` 制約で二重取得を防止 |
| `point_records` | セッション ID ごとの累計ポイント |
| `badge_records` | セッション ID × バッジ ID の取得記録 |

### データの永続性まとめ

| 状況 | 影響 |
|---|---|
| ブラウザを閉じて再訪問 | ✅ スタンプ履歴が復元される |
| サーバー（`node server.js`）を再起動 | ✅ `izu.db` のデータは保持される |
| ブラウザの `localStorage` をクリア | ⚠️ 新しいセッション ID が発行され、履歴が見えなくなる（DB のデータは残る） |
| シークレットモード / 別ブラウザ / 別デバイス | ⚠️ 別セッションとして扱われる |
| `izu.db` ファイルを削除 | ❌ 全ユーザーのスタンプ・ポイント・レビューが消える |

---

## 管理画面

`http://localhost:3000/admin.html` にアクセスし、`.env` の `ADMIN_KEY`（デフォルト: `admin123`）を入力してログインします。

| タブ | 機能 |
|---|---|
| 📊 統計 | セッション数・スタンプ取得数・レビュー数・バッジ獲得ランキング |
| 🏛️ スポット | 観光スポットの追加・編集・削除（地図クリックで座標入力可） |
| 🍜 飲食店 | 飲食店の追加・編集・削除 |
| 🏆 バッジ | バッジ定義の追加・編集・削除 |
| 🎁 プレゼント | お土産プレゼントの追加・編集・削除・有効/無効切替 |

---

## REST API 一覧

```
GET  /api/health                    # ヘルスチェック
GET  /api/spots                     # 観光スポット一覧
GET  /api/spots/:id                 # スポット詳細
GET  /api/restaurants               # 飲食店一覧（?category= で絞込）
GET  /api/restaurants/:id           # 飲食店詳細（平均評価付き）
GET  /api/restaurants/:id/reviews   # レビュー一覧
POST /api/restaurants/:id/reviews   # レビュー投稿
GET  /api/stamps/:sessionId         # 取得済みスタンプ一覧
POST /api/stamps                    # スタンプ取得 { sessionId, spotId }
GET  /api/points/:sessionId         # 累計ポイント取得
GET  /api/gifts                     # プレゼント一覧
GET  /api/badges                    # バッジ一覧
GET  /api/badges/:sessionId         # 取得済みバッジ一覧
POST /api/badges/check/:sessionId   # バッジ付与条件チェック＆付与
POST /api/ai/recommend              # AI レコメンド { type, preferences }
GET/POST/PUT/DELETE /api/admin/*    # 管理画面用 CRUD（x-admin-key ヘッダー必須）
GET  /api/admin/stats               # 利用統計
```

---

## トラブルシューティング

### `Error: listen EADDRINUSE :::3000`

ポート 3000 が既に使用されています。以下のコマンドで占有プロセスを終了してください。

**Windows:**
```powershell
# PID を確認
netstat -ano | findstr :3000
# PID を終了（例: PID が 8252 の場合）
taskkill /PID 8252 /F
```

**Mac / Linux:**
```bash
lsof -ti:3000 | xargs kill -9
```

### 地図が表示されない

Leaflet の CDN（unpkg.com）へのアクセスをブラウザやネットワークがブロックしている可能性があります。

- Edge の「トラッキング防止」が原因の場合: `http://localhost:3000` をサイト例外に追加してください。
- オフライン環境の場合: `node_modules/leaflet/dist/` 内の `leaflet.css` と `leaflet.js` をプロジェクトルートにコピーし、HTML の CDN リンクをローカルパスに変更してください。

### AI レコメンドが動作しない

`.env` の `OPENAI_API_KEY` が正しく設定されているか確認してください。未設定の場合は「AI 機能はご利用いただけません」と表示されます。
