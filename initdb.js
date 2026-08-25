'use strict';

require('dotenv').config();
const Database = require('better-sqlite3');
const DB_PATH = process.env.DB_PATH || 'izu.db';
const db = new Database(DB_PATH);

// --- テーブル定義 ---
db.exec(`
  CREATE TABLE IF NOT EXISTS spots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    category TEXT,
    stamp_points INTEGER DEFAULT 10,
    image_url TEXT,
    external_url TEXT,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    category TEXT,
    price_range TEXT,
    external_booking_url TEXT,
    image_url TEXT,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurant_id INTEGER NOT NULL,
    nickname TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment TEXT,
    session_id TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS stamp_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    spot_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(session_id, spot_id)
  );

  CREATE TABLE IF NOT EXISTS point_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL UNIQUE,
    total_points INTEGER DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS gifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    required_points INTEGER NOT NULL,
    image_url TEXT,
    contact_url TEXT,
    is_active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    icon_emoji TEXT,
    condition_type TEXT NOT NULL,
    condition_value INTEGER NOT NULL,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS badge_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    badge_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(session_id, badge_id)
  );
`);

// --- サンプルデータ投入（既存データがある場合はスキップ）---

// 観光スポット
const spotCount = db.prepare('SELECT COUNT(*) as cnt FROM spots').get().cnt;
if (spotCount === 0) {
  const insertSpot = db.prepare(`
    INSERT INTO spots (name, description, lat, lng, category, stamp_points, external_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const spots = [
    ['熱海城', '江戸時代の城を模した展望城。熱海の絶景を一望できます。', 35.0957, 139.0756, '文化', 20, 'https://www.atamijo.com/', 1],
    ['修善寺温泉', '竹林の小径や独鈷の湯が有名な情緒ある温泉地。', 34.9736, 138.9272, '温泉', 20, 'https://www.shuzenji.info/', 2],
    ['城ヶ崎海岸', '富士箱根伊豆国立公園内の雄大な岩石海岸。吊り橋からの眺めが絶景。', 34.8972, 139.1420, '自然', 15, 'https://www.izukankou.or.jp/', 3],
    ['伊豆高原', '大室山・シャボテン動物公園など多彩なスポットが集まるエリア。', 34.9147, 139.1014, '体験', 15, 'https://izukogen.com/', 4],
    ['天城高原', '天城越えで有名な緑豊かな山岳エリア。浄蓮の滝も近い。', 34.8500, 138.9900, '自然', 15, 'https://www.amagi.info/', 5],
    ['堂ヶ島', '洞窟クルーズや天窓洞が楽しめる西伊豆の秘境。', 34.7800, 138.7900, '自然', 20, 'https://www.dogashima.com/', 6],
    ['下田港', '黒船来航で有名な歴史ある港町。ペリーロードの散策が人気。', 34.6780, 138.9440, '文化', 15, 'https://www.shimoda-city.info/', 7],
  ];
  for (const s of spots) insertSpot.run(...s);
  console.log(`✅ spots: ${spots.length} 件投入`);
}

// 飲食店
const restCount = db.prepare('SELECT COUNT(*) as cnt FROM restaurants').get().cnt;
if (restCount === 0) {
  const insertRest = db.prepare(`
    INSERT INTO restaurants (name, description, lat, lng, category, price_range, external_booking_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const restaurants = [
    ['魚とも 熱海店', '地元漁師直送の新鮮な金目鯛・伊勢海老を味わえる海鮮料理店。', 35.0960, 139.0720, '海鮮', '¥¥¥', 'https://example.com/uototomo', 1],
    ['わさびの里 天城', '天城産の本わさびを使った蕎麦・料理が人気の老舗。', 34.8520, 138.9780, '和食', '¥¥', 'https://example.com/wasabi-sato', 2],
    ['伊豆カフェ 海風', '伊豆の食材を使ったランチとスイーツが楽しめる隠れ家カフェ。', 34.9000, 139.0900, 'カフェ', '¥', 'https://example.com/umikaze', 3],
    ['金目鯛の宿 きんめ亭', '金目鯛の煮付けが絶品の老舗和食料理店。', 34.8700, 139.0500, '海鮮', '¥¥¥', 'https://example.com/kinmetei', 4],
    ['みかんジェラート みかん家', '伊豆産の新鮮なみかんを使ったジェラートとスムージー専門店。', 34.9200, 138.9500, 'カフェ', '¥', 'https://example.com/mikanka', 5],
    ['伊豆焼き 磯丸', '地元の海の幸を炭火焼きで楽しめる海辺の飲食店。', 34.7900, 138.8100, '海鮮', '¥¥', 'https://example.com/isomaru', 6],
    ['修善寺 蕎麦処 竹林庵', '竹林を眺めながら食べる本格手打ち蕎麦の名店。', 34.9740, 138.9280, '和食', '¥¥', 'https://example.com/chikurinan', 7],
  ];
  for (const r of restaurants) insertRest.run(...r);
  console.log(`✅ restaurants: ${restaurants.length} 件投入`);
}

// バッジ
const badgeCount = db.prepare('SELECT COUNT(*) as cnt FROM badges').get().cnt;
if (badgeCount === 0) {
  const insertBadge = db.prepare(`
    INSERT INTO badges (name, description, icon_emoji, condition_type, condition_value, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const badges = [
    ['初訪問バッジ', '初めてスタンプを取得しました！伊豆探索の旅が始まります。', '🌊', 'stamp_count', 1, 1],
    ['伊豆冒険者', 'スタンプを5個以上集めました！伊豆の魅力を堪能中。', '🏔️', 'stamp_count', 5, 2],
    ['伊豆チャンピオン', 'スタンプを全スポット制覇！あなたは真の伊豆チャンピオンです。', '🏆', 'stamp_count', 7, 3],
    ['グルメ通', '飲食店レビューを3件以上投稿しました！伊豆グルメの達人。', '🍜', 'review_count', 3, 4],
    ['ポイントコレクター', '100ポイント以上獲得！お土産プレゼントに近づいています。', '⭐', 'points', 100, 5],
    ['伊豆の富豪', '300ポイント以上獲得！豪華お土産をゲットしましょう。', '💎', 'points', 300, 6],
  ];
  for (const b of badges) insertBadge.run(...b);
  console.log(`✅ badges: ${badges.length} 件投入`);
}

// お土産プレゼント
const giftCount = db.prepare('SELECT COUNT(*) as cnt FROM gifts').get().cnt;
if (giftCount === 0) {
  const insertGift = db.prepare(`
    INSERT INTO gifts (name, description, required_points, contact_url, is_active)
    VALUES (?, ?, ?, ?, ?)
  `);
  const gifts = [
    ['伊豆みかんジュース', '伊豆産の新鮮なみかんを100%使用したストレートジュース（500ml）。', 100, 'https://example.com/gift-mikan', 1],
    ['天城産本わさびセット', '天城高原産の本わさびのすりおろしセット（チューブ×2本）。', 300, 'https://example.com/gift-wasabi', 1],
    ['伊豆干物詰め合わせ', '金目鯛・アジ・サバの干物詰め合わせ（6枚入り）。', 500, 'https://example.com/gift-himono', 1],
    ['熱海温泉入浴剤セット', '熱海の温泉成分配合の入浴剤5種セット。', 200, 'https://example.com/gift-onsen', 1],
  ];
  for (const g of gifts) insertGift.run(...g);
  console.log(`✅ gifts: ${gifts.length} 件投入`);
}

// 最終レポート
console.log('\n🎉 Database initialized successfully!\n');
console.log('--- テーブル別レコード数 ---');
for (const table of ['spots', 'restaurants', 'reviews', 'stamp_records', 'point_records', 'gifts', 'badges', 'badge_records']) {
  const cnt = db.prepare(`SELECT COUNT(*) as cnt FROM ${table}`).get().cnt;
  console.log(`  ${table}: ${cnt} 件`);
}

db.close();
