'use strict';

require('dotenv').config();
const express = require('express');
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');
const { OpenAI } = require('openai');

// --- 定数 ---
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ADMIN_KEY = process.env.ADMIN_KEY || 'admin123';
const MAX_REVIEW_PER_SESSION = 10;

// --- DB接続 ---
const DB_PATH = process.env.DB_PATH || 'izu.db';
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// --- OpenAI ---
const openai = OPENAI_API_KEY ? new OpenAI({ apiKey: OPENAI_API_KEY }) : null;

// --- Express設定 ---
const app = express();
app.use(express.json());
app.use(express.static('.'));

// CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-key');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// --- 管理API認証ミドルウェア ---
function requireAdminKey(req, res, next) {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// ==========================================================
// ヘルスチェック
// ==========================================================
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// ==========================================================
// T4: スポット・飲食店API
// ==========================================================

// GET /api/spots
app.get('/api/spots', (req, res) => {
  const spots = db.prepare('SELECT * FROM spots ORDER BY sort_order').all();
  res.json(spots);
});

// GET /api/spots/:id
app.get('/api/spots/:id', (req, res) => {
  const spot = db.prepare('SELECT * FROM spots WHERE id = ?').get(req.params.id);
  if (!spot) return res.status(404).json({ error: 'Not found' });
  res.json(spot);
});

// GET /api/restaurants
app.get('/api/restaurants', (req, res) => {
  const { category } = req.query;
  let rows;
  if (category) {
    rows = db.prepare('SELECT * FROM restaurants WHERE category = ? ORDER BY sort_order').all(category);
  } else {
    rows = db.prepare('SELECT * FROM restaurants ORDER BY sort_order').all();
  }
  res.json(rows);
});

// GET /api/restaurants/:id
app.get('/api/restaurants/:id', (req, res) => {
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Not found' });
  const avg = db.prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as review_count FROM reviews WHERE restaurant_id = ?').get(req.params.id);
  res.json({ ...restaurant, avg_rating: avg.avg_rating, review_count: avg.review_count });
});

// ==========================================================
// T5: スタンプラリーAPI
// ==========================================================

// GET /api/stamps/:sessionId
app.get('/api/stamps/:sessionId', (req, res) => {
  const records = db.prepare(`
    SELECT sr.*, s.name, s.description, s.lat, s.lng, s.category, s.stamp_points, s.image_url
    FROM stamp_records sr
    JOIN spots s ON sr.spot_id = s.id
    WHERE sr.session_id = ?
    ORDER BY sr.created_at DESC
  `).all(req.params.sessionId);
  res.json(records);
});

// POST /api/stamps
app.post('/api/stamps', (req, res) => {
  const { sessionId, spotId } = req.body;
  if (!sessionId || !spotId) return res.status(400).json({ error: 'sessionId and spotId are required' });

  const spot = db.prepare('SELECT * FROM spots WHERE id = ?').get(spotId);
  if (!spot) return res.status(404).json({ error: 'Spot not found' });

  const now = new Date().toISOString();
  const result = db.prepare(`
    INSERT OR IGNORE INTO stamp_records (session_id, spot_id, created_at) VALUES (?, ?, ?)
  `).run(sessionId, spotId, now);

  const stamped = result.changes > 0;
  let totalPoints = 0;

  if (stamped) {
    // ポイント加算
    db.prepare(`
      INSERT INTO point_records (session_id, total_points, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        total_points = total_points + excluded.total_points,
        updated_at = excluded.updated_at
    `).run(sessionId, spot.stamp_points, now);
  }

  const pointRecord = db.prepare('SELECT total_points FROM point_records WHERE session_id = ?').get(sessionId);
  totalPoints = pointRecord ? pointRecord.total_points : 0;

  res.json({
    stamped,
    pointsEarned: stamped ? spot.stamp_points : 0,
    totalPoints,
  });
});

// GET /api/points/:sessionId
app.get('/api/points/:sessionId', (req, res) => {
  const record = db.prepare('SELECT total_points FROM point_records WHERE session_id = ?').get(req.params.sessionId);
  res.json({ totalPoints: record ? record.total_points : 0 });
});

// GET /api/gifts
app.get('/api/gifts', (req, res) => {
  const gifts = db.prepare('SELECT * FROM gifts WHERE is_active = 1 ORDER BY required_points ASC').all();
  res.json(gifts);
});

// ==========================================================
// T6: レビュー投稿API
// ==========================================================

// GET /api/restaurants/:id/reviews
app.get('/api/restaurants/:id/reviews', (req, res) => {
  const reviews = db.prepare(`
    SELECT * FROM reviews WHERE restaurant_id = ? ORDER BY created_at DESC
  `).all(req.params.id);
  res.json(reviews);
});

// POST /api/restaurants/:id/reviews
app.post('/api/restaurants/:id/reviews', (req, res) => {
  const { nickname, rating, comment, sessionId } = req.body;
  const restaurantId = parseInt(req.params.id, 10);

  if (!nickname || !nickname.trim()) return res.status(400).json({ error: 'nickname is required' });
  const ratingNum = parseInt(rating, 10);
  if (!ratingNum || ratingNum < 1 || ratingNum > 5) return res.status(400).json({ error: 'rating must be 1-5' });

  // セッション毎のレビュー投稿上限チェック
  if (sessionId) {
    const count = db.prepare('SELECT COUNT(*) as cnt FROM reviews WHERE session_id = ?').get(sessionId).cnt;
    if (count >= MAX_REVIEW_PER_SESSION) {
      return res.status(429).json({ error: `Review limit (${MAX_REVIEW_PER_SESSION}) reached for this session` });
    }
  }

  const restaurant = db.prepare('SELECT id FROM restaurants WHERE id = ?').get(restaurantId);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });

  const now = new Date().toISOString();
  const result = db.prepare(`
    INSERT INTO reviews (restaurant_id, nickname, rating, comment, session_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(restaurantId, nickname.trim(), ratingNum, comment || '', sessionId || null, now);

  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(review);
});

// ==========================================================
// T7: バッジAPI
// ==========================================================

// GET /api/badges
app.get('/api/badges', (req, res) => {
  const badges = db.prepare('SELECT * FROM badges ORDER BY sort_order').all();
  res.json(badges);
});

// GET /api/badges/:sessionId
app.get('/api/badges/:sessionId', (req, res) => {
  const records = db.prepare(`
    SELECT br.*, b.name, b.description, b.icon_emoji, b.condition_type, b.condition_value
    FROM badge_records br
    JOIN badges b ON br.badge_id = b.id
    WHERE br.session_id = ?
    ORDER BY br.created_at DESC
  `).all(req.params.sessionId);
  res.json(records);
});

// POST /api/badges/check/:sessionId
app.post('/api/badges/check/:sessionId', (req, res) => {
  const { sessionId } = req.params;

  const stampCount = db.prepare('SELECT COUNT(*) as cnt FROM stamp_records WHERE session_id = ?').get(sessionId).cnt;
  const reviewCount = db.prepare('SELECT COUNT(*) as cnt FROM reviews WHERE session_id = ?').get(sessionId).cnt;
  const pointRecord = db.prepare('SELECT total_points FROM point_records WHERE session_id = ?').get(sessionId);
  const totalPoints = pointRecord ? pointRecord.total_points : 0;

  const allBadges = db.prepare('SELECT * FROM badges').all();
  const earnedIds = new Set(
    db.prepare('SELECT badge_id FROM badge_records WHERE session_id = ?').all(sessionId).map(r => r.badge_id)
  );

  const newBadges = [];
  const now = new Date().toISOString();

  for (const badge of allBadges) {
    if (earnedIds.has(badge.id)) continue;

    let earned = false;
    if (badge.condition_type === 'stamp_count' && stampCount >= badge.condition_value) earned = true;
    if (badge.condition_type === 'review_count' && reviewCount >= badge.condition_value) earned = true;
    if (badge.condition_type === 'points' && totalPoints >= badge.condition_value) earned = true;

    if (earned) {
      db.prepare(`
        INSERT OR IGNORE INTO badge_records (session_id, badge_id, created_at) VALUES (?, ?, ?)
      `).run(sessionId, badge.id, now);
      newBadges.push(badge);
    }
  }

  res.json({ newBadges });
});

// ==========================================================
// T8: AIレコメンドAPI
// ==========================================================

app.post('/api/ai/recommend', async (req, res) => {
  if (!openai) return res.json({ ok: false, error: 'AI_NOT_CONFIGURED' });

  const { type, preferences = [] } = req.body;
  if (!type) return res.status(400).json({ error: 'type is required' });

  let systemPrompt = 'あなたは伊豆観光の専門家です。';
  let userPrompt = '';

  if (type === 'souvenir') {
    systemPrompt += 'お土産のコーディネートを提案してください。具体的な商品名・価格帯・購入場所も含めてください。';
    userPrompt = `ユーザーの好み: ${preferences.join('、') || '特になし'}\n上記の好みに合わせた伊豆のお土産を3〜5件、理由も含めて提案してください。`;
  } else if (type === 'route') {
    systemPrompt += '食べ歩きルートを時間帯（朝・昼・夕）ごとに提案してください。店名・料理・おすすめポイントも含めてください。';
    userPrompt = `ユーザーの好み: ${preferences.join('、') || '特になし'}\n上記の好みに合わせた伊豆の食べ歩きルートを朝・昼・夕の時間帯ごとに提案してください。`;
  } else {
    return res.status(400).json({ error: 'type must be souvenir or route' });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 800,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });
    const recommendation = completion.choices[0].message.content;
    res.json({ ok: true, recommendation });
  } catch (err) {
    console.error('OpenAI error:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ==========================================================
// T9: 管理画面API
// ==========================================================

// --- スポットCRUD ---
app.get('/api/admin/spots', requireAdminKey, (req, res) => {
  res.json(db.prepare('SELECT * FROM spots ORDER BY sort_order').all());
});

app.post('/api/admin/spots', requireAdminKey, (req, res) => {
  const { name, description, lat, lng, category, stamp_points, image_url, external_url, sort_order } = req.body;
  if (!name || lat == null || lng == null) return res.status(400).json({ error: 'name, lat, lng are required' });
  const r = db.prepare(`
    INSERT INTO spots (name, description, lat, lng, category, stamp_points, image_url, external_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, description || '', lat, lng, category || '', stamp_points || 10, image_url || '', external_url || '', sort_order || 0);
  res.status(201).json(db.prepare('SELECT * FROM spots WHERE id = ?').get(r.lastInsertRowid));
});

app.put('/api/admin/spots/:id', requireAdminKey, (req, res) => {
  const { name, description, lat, lng, category, stamp_points, image_url, external_url, sort_order } = req.body;
  db.prepare(`
    UPDATE spots SET name=?, description=?, lat=?, lng=?, category=?, stamp_points=?, image_url=?, external_url=?, sort_order=?
    WHERE id=?
  `).run(name, description, lat, lng, category, stamp_points, image_url, external_url, sort_order, req.params.id);
  res.json(db.prepare('SELECT * FROM spots WHERE id = ?').get(req.params.id));
});

app.delete('/api/admin/spots/:id', requireAdminKey, (req, res) => {
  db.prepare('DELETE FROM spots WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// --- 飲食店CRUD ---
app.get('/api/admin/restaurants', requireAdminKey, (req, res) => {
  res.json(db.prepare('SELECT * FROM restaurants ORDER BY sort_order').all());
});

app.post('/api/admin/restaurants', requireAdminKey, (req, res) => {
  const { name, description, lat, lng, category, price_range, external_booking_url, image_url, sort_order } = req.body;
  if (!name || lat == null || lng == null) return res.status(400).json({ error: 'name, lat, lng are required' });
  const r = db.prepare(`
    INSERT INTO restaurants (name, description, lat, lng, category, price_range, external_booking_url, image_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, description || '', lat, lng, category || '', price_range || '¥', external_booking_url || '', image_url || '', sort_order || 0);
  res.status(201).json(db.prepare('SELECT * FROM restaurants WHERE id = ?').get(r.lastInsertRowid));
});

app.put('/api/admin/restaurants/:id', requireAdminKey, (req, res) => {
  const { name, description, lat, lng, category, price_range, external_booking_url, image_url, sort_order } = req.body;
  db.prepare(`
    UPDATE restaurants SET name=?, description=?, lat=?, lng=?, category=?, price_range=?, external_booking_url=?, image_url=?, sort_order=?
    WHERE id=?
  `).run(name, description, lat, lng, category, price_range, external_booking_url, image_url, sort_order, req.params.id);
  res.json(db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id));
});

app.delete('/api/admin/restaurants/:id', requireAdminKey, (req, res) => {
  db.prepare('DELETE FROM restaurants WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// --- バッジCRUD ---
app.get('/api/admin/badges', requireAdminKey, (req, res) => {
  res.json(db.prepare('SELECT * FROM badges ORDER BY sort_order').all());
});

app.post('/api/admin/badges', requireAdminKey, (req, res) => {
  const { name, description, icon_emoji, condition_type, condition_value, sort_order } = req.body;
  if (!name || !condition_type || condition_value == null) return res.status(400).json({ error: 'name, condition_type, condition_value are required' });
  const r = db.prepare(`
    INSERT INTO badges (name, description, icon_emoji, condition_type, condition_value, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, description || '', icon_emoji || '🏅', condition_type, condition_value, sort_order || 0);
  res.status(201).json(db.prepare('SELECT * FROM badges WHERE id = ?').get(r.lastInsertRowid));
});

app.put('/api/admin/badges/:id', requireAdminKey, (req, res) => {
  const { name, description, icon_emoji, condition_type, condition_value, sort_order } = req.body;
  db.prepare(`
    UPDATE badges SET name=?, description=?, icon_emoji=?, condition_type=?, condition_value=?, sort_order=?
    WHERE id=?
  `).run(name, description, icon_emoji, condition_type, condition_value, sort_order, req.params.id);
  res.json(db.prepare('SELECT * FROM badges WHERE id = ?').get(req.params.id));
});

app.delete('/api/admin/badges/:id', requireAdminKey, (req, res) => {
  db.prepare('DELETE FROM badges WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// --- プレゼントCRUD ---
app.get('/api/admin/gifts', requireAdminKey, (req, res) => {
  res.json(db.prepare('SELECT * FROM gifts ORDER BY required_points').all());
});

app.post('/api/admin/gifts', requireAdminKey, (req, res) => {
  const { name, description, required_points, image_url, contact_url, is_active } = req.body;
  if (!name || required_points == null) return res.status(400).json({ error: 'name and required_points are required' });
  const r = db.prepare(`
    INSERT INTO gifts (name, description, required_points, image_url, contact_url, is_active)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, description || '', required_points, image_url || '', contact_url || '', is_active != null ? is_active : 1);
  res.status(201).json(db.prepare('SELECT * FROM gifts WHERE id = ?').get(r.lastInsertRowid));
});

app.put('/api/admin/gifts/:id', requireAdminKey, (req, res) => {
  const { name, description, required_points, image_url, contact_url, is_active } = req.body;
  db.prepare(`
    UPDATE gifts SET name=?, description=?, required_points=?, image_url=?, contact_url=?, is_active=?
    WHERE id=?
  `).run(name, description, required_points, image_url, contact_url, is_active, req.params.id);
  res.json(db.prepare('SELECT * FROM gifts WHERE id = ?').get(req.params.id));
});

app.delete('/api/admin/gifts/:id', requireAdminKey, (req, res) => {
  db.prepare('DELETE FROM gifts WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// --- 利用統計 ---
app.get('/api/admin/stats', requireAdminKey, (req, res) => {
  const sessionCount = db.prepare('SELECT COUNT(DISTINCT session_id) as cnt FROM stamp_records').get().cnt;
  const stampTotal = db.prepare('SELECT COUNT(*) as cnt FROM stamp_records').get().cnt;
  const reviewTotal = db.prepare('SELECT COUNT(*) as cnt FROM reviews').get().cnt;
  const badgeRanking = db.prepare(`
    SELECT b.name, b.icon_emoji, COUNT(br.id) as earned_count
    FROM badges b
    LEFT JOIN badge_records br ON b.id = br.badge_id
    GROUP BY b.id
    ORDER BY earned_count DESC
  `).all();
  res.json({ sessionCount, stampTotal, reviewTotal, badgeRanking });
});

// ==========================================================
// サーバー起動
// ==========================================================
app.listen(PORT, () => {
  console.log(`🌊 IZU Explorer server running at http://localhost:${PORT}`);
});
