# syntax=docker/dockerfile:1
FROM node:24-slim

# better-sqlite3 のネイティブビルドに必要なツールをインストール
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 依存パッケージをインストール（ソースより先にコピーしてキャッシュを活用）
COPY package*.json ./
RUN npm ci --omit=dev

# アプリのソースをコピー
COPY . .

# SQLite DB は /data ボリュームに永続化
RUN mkdir -p /data
ENV PORT=3000
ENV DB_PATH=/data/izu.db
EXPOSE 3000

# DB 初期化とサーバー起動をまとめて実行
CMD ["sh", "-c", "node initdb.js && node server.js"]
