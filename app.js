'use strict';

/* ==========================================================
   IZU Explorer — フロントエンドメインJS
   T11: タブUI / T12: ルートMAP / T13: スタンプ
   T14: グルメ / T15: バッジ / T16: AIレコメンド
   ========================================================== */

// --- セッションID管理 ---
function getOrCreateSessionId() {
  let sid = localStorage.getItem('izu_session_id');
  if (!sid) {
    // ブラウザに crypto.randomUUID があれば使う、なければ簡易UUID
    sid = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'xxxx-xxxx-4xxx-yxxx'.replace(/[xy]/g, c => {
          const r = Math.random() * 16 | 0;
          return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
        });
    localStorage.setItem('izu_session_id', sid);
  }
  return sid;
}

// --- ユーティリティ ---
function showToast(msg) {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2700);
}

function starsHtml(rating) {
  return '★'.repeat(Math.round(rating || 0)) + '☆'.repeat(5 - Math.round(rating || 0));
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' });
}

// ==========================================================
// IzuApp クラス
// ==========================================================
class IzuApp {
  constructor() {
    this.sessionId = getOrCreateSessionId();
    this.map = null;
    this.spotMarkers = [];
    this.restaurantMarkers = [];
    this.currentRestFilter = 'all';
    this.currentSpotFilter = 'all';
    this.allSpots = [];
    this.allRestaurants = [];
  }

  async init() {
    // タブ切り替えイベント
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });
    // 初期タブ（ルートMAP）を描画
    await this.renderRouteMap();
  }

  switchTab(tabName) {
    // ナビボタンの active 切り替え
    document.querySelectorAll('.nav-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tabName);
    });
    // タブコンテンツの表示切り替え
    document.querySelectorAll('.tab-content').forEach(sec => {
      sec.classList.toggle('active', sec.id === `tab-${tabName}`);
    });
    // 各タブの描画
    if (tabName === 'map') {
      this.renderRouteMap();
      if (this.map) setTimeout(() => this.map.invalidateSize(), 100);
    } else if (tabName === 'stamp') {
      this.renderStampRally();
    } else if (tabName === 'gourmet') {
      this.renderGourmetMap();
      if (this.map) setTimeout(() => this.map.invalidateSize(), 100);
    } else if (tabName === 'badge') {
      this.renderBadges();
    }
  }

  // ==========================================================
  // T12: 観光ルートMAPタブ
  // ==========================================================
  async renderRouteMap() {
    const root = document.getElementById('map-root');
    if (!this.allSpots.length) {
      try {
        this.allSpots = await fetch('/api/spots').then(r => r.json());
      } catch {
        root.innerHTML = '<p class="loading-placeholder">スポット情報の取得に失敗しました。</p>';
        return;
      }
    }
    const spots = this.allSpots;

    // カテゴリ一覧
    const categories = ['all', ...new Set(spots.map(s => s.category).filter(Boolean))];

    root.innerHTML = `
      <div class="section-title">🗺️ 観光ルートMAP</div>
      <div class="filter-row" id="spot-filter"></div>
      <div class="map-container" id="leaflet-map-spot"></div>
      <button class="btn btn-outline btn-sm" id="geoloc-btn" style="margin-bottom:12px">📍 現在地を表示</button>
      <div id="spot-list"></div>
    `;

    // 地図初期化
    if (!this.map) {
      this.map = L.map('leaflet-map-spot').setView([34.9, 139.0], 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(this.map);
    } else {
      // 既存マップを新コンテナへ移動
      this.map.getContainer().parentNode && this.map.getContainer().remove();
      document.getElementById('leaflet-map-spot').replaceWith(this.map.getContainer());
      this.map.invalidateSize();
    }

    // フィルターUI
    const filterRow = document.getElementById('spot-filter');
    categories.forEach(cat => {
      const chip = document.createElement('button');
      chip.className = 'filter-chip' + (cat === this.currentSpotFilter ? ' active' : '');
      chip.textContent = cat === 'all' ? '全て' : cat;
      chip.addEventListener('click', () => {
        this.currentSpotFilter = cat;
        this.updateSpotMarkers();
        filterRow.querySelectorAll('.filter-chip').forEach(c =>
          c.classList.toggle('active', c.textContent === (cat === 'all' ? '全て' : cat)));
      });
      filterRow.appendChild(chip);
    });

    // マーカー描画
    this.updateSpotMarkers();

    // 現在地
    document.getElementById('geoloc-btn').addEventListener('click', () => {
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        L.marker([latitude, longitude], {
          icon: L.divIcon({ className: '', html: '📍', iconSize: [24, 24] })
        }).addTo(this.map).bindPopup('現在地').openPopup();
        this.map.setView([latitude, longitude], 13);
      }, () => showToast('現在地の取得に失敗しました'));
    });
  }

  updateSpotMarkers() {
    // 既存マーカー削除
    this.spotMarkers.forEach(m => this.map.removeLayer(m));
    this.spotMarkers = [];

    const filtered = this.currentSpotFilter === 'all'
      ? this.allSpots
      : this.allSpots.filter(s => s.category === this.currentSpotFilter);

    const list = document.getElementById('spot-list');
    if (list) list.innerHTML = '';

    filtered.forEach(spot => {
      const marker = L.marker([spot.lat, spot.lng]).addTo(this.map);
      marker.bindPopup(`
        <strong>${spot.name}</strong><br>
        <small>${spot.category || ''}</small><br>
        ${spot.description || ''}<br>
        ${spot.external_url ? `<a href="${spot.external_url}" target="_blank">🔗 詳細・予約</a>` : ''}
      `);
      this.spotMarkers.push(marker);

      // リストカード
      if (list) {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <div class="card-body">
            <div class="card-title">${spot.name}</div>
            <div class="card-desc">${spot.description || ''}</div>
            <div class="card-meta">
              <span class="tag">${spot.category || '未分類'}</span>
              <span>⭐ ${spot.stamp_points}pt</span>
              ${spot.external_url ? `<a href="${spot.external_url}" target="_blank" class="tag tag-primary">🔗 外部リンク</a>` : ''}
            </div>
          </div>
        `;
        card.addEventListener('click', () => {
          this.map.setView([spot.lat, spot.lng], 14);
          marker.openPopup();
          document.getElementById('leaflet-map-spot') || this.map.getContainer();
          this.map.getContainer().scrollIntoView({ behavior: 'smooth' });
        });
        list.appendChild(card);
      }
    });
  }

  // ==========================================================
  // T13: スタンプラリータブ
  // ==========================================================
  async renderStampRally() {
    const root = document.getElementById('stamp-root');
    root.innerHTML = '<p class="loading-placeholder">読み込み中...</p>';

    const [spots, stamps, pointData, gifts] = await Promise.all([
      fetch('/api/spots').then(r => r.json()),
      fetch(`/api/stamps/${this.sessionId}`).then(r => r.json()),
      fetch(`/api/points/${this.sessionId}`).then(r => r.json()),
      fetch('/api/gifts').then(r => r.json()),
    ]);

    const stampedIds = new Set(stamps.map(s => s.spot_id));
    const total = pointData.totalPoints || 0;
    const progress = spots.length ? Math.round(stampedIds.size / spots.length * 100) : 0;

    root.innerHTML = `
      <div class="section-title">🏛️ スタンプラリー</div>

      <div class="point-display">
        <div class="point-num">${total}</div>
        <div class="point-label">累計ポイント</div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <span style="font-size:0.9rem;font-weight:600">進捗: ${stampedIds.size} / ${spots.length} スポット</span>
        <span style="font-size:0.85rem;color:var(--text-muted)">${progress}%</span>
      </div>
      <div class="progress-wrap">
        <div class="progress-bar" style="width:${progress}%"></div>
      </div>

      <div class="stamp-grid" id="stamp-grid"></div>

      <div class="section-title">🎁 お土産プレゼント</div>
      <div id="gift-list"></div>
    `;

    // スタンプグリッド
    const grid = document.getElementById('stamp-grid');
    spots.forEach(spot => {
      const stamped = stampedIds.has(spot.id);
      const card = document.createElement('div');
      card.className = 'stamp-card' + (stamped ? ' stamped' : '');
      card.innerHTML = `
        <div class="stamp-icon">${stamped ? '✅' : '⬜'}</div>
        <div class="stamp-name">${spot.name}</div>
        <div class="stamp-pts">+${spot.stamp_points}pt</div>
        <button class="stamp-btn" data-spot-id="${spot.id}" ${stamped ? 'disabled' : ''}>
          ${stamped ? '取得済み' : 'スタンプを押す'}
        </button>
      `;
      card.querySelector('.stamp-btn').addEventListener('click', () => this.doStamp(spot, card));
      grid.appendChild(card);
    });

    // プレゼント一覧
    const giftList = document.getElementById('gift-list');
    gifts.forEach(gift => {
      const reachable = total >= gift.required_points;
      const div = document.createElement('div');
      div.className = 'gift-card' + (reachable ? ' reachable' : '');
      div.innerHTML = `
        <span class="gift-pts">${gift.required_points}pt</span>
        <div>
          <div style="font-weight:700">${gift.name}</div>
          <div style="font-size:0.8rem;color:var(--text-muted)">${gift.description || ''}</div>
          ${reachable ? '<span class="tag tag-primary" style="margin-top:4px">交換可能 🎉</span>' : ''}
        </div>
      `;
      giftList.appendChild(div);
    });
  }

  async doStamp(spot, card) {
    const btn = card.querySelector('.stamp-btn');
    btn.disabled = true;
    btn.textContent = '処理中...';

    const res = await fetch('/api/stamps', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: this.sessionId, spotId: spot.id }),
    }).then(r => r.json());

    if (res.stamped) {
      card.classList.add('stamped');
      card.querySelector('.stamp-icon').textContent = '✅';
      card.querySelector('.stamp-icon').classList.add('stamp-pop');
      btn.textContent = '取得済み';
      showToast(`⭐ スタンプ取得！ +${res.pointsEarned}pt`);

      // ポイント表示更新
      const ptEl = document.querySelector('.point-num');
      if (ptEl) ptEl.textContent = res.totalPoints;

      // バッジチェック
      const badgeRes = await fetch(`/api/badges/check/${this.sessionId}`, { method: 'POST' }).then(r => r.json());
      if (badgeRes.newBadges && badgeRes.newBadges.length > 0) {
        badgeRes.newBadges.forEach(b => this.showCelebrationModal(b));
      }
    } else {
      btn.textContent = '取得済み';
    }
  }

  showCelebrationModal(badge) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay center';
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="celebration-icon">${badge.icon_emoji}</div>
        <div class="celebration-title">🎉 バッジ取得！</div>
        <div style="font-size:1.1rem;font-weight:700;margin-bottom:8px">${badge.name}</div>
        <div style="color:var(--text-muted);margin-bottom:20px">${badge.description}</div>
        <button class="btn btn-primary btn-block close-celebration">閉じる</button>
      </div>
    `;
    overlay.querySelector('.close-celebration').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  }

  // ==========================================================
  // T14: グルメマップタブ
  // ==========================================================
  async renderGourmetMap() {
    const root = document.getElementById('gourmet-root');
    if (!this.allRestaurants.length) {
      try {
        this.allRestaurants = await fetch('/api/restaurants').then(r => r.json());
      } catch {
        root.innerHTML = '<p class="loading-placeholder">飲食店情報の取得に失敗しました。</p>';
        return;
      }
    }

    const categories = ['all', ...new Set(this.allRestaurants.map(r => r.category).filter(Boolean))];

    root.innerHTML = `
      <div class="section-title">🍜 グルメマップ</div>
      <div class="filter-row" id="rest-filter"></div>
      <div class="map-container" id="leaflet-map-rest"></div>
      <div id="rest-list"></div>
    `;

    // 地図（スポットマップと共有インスタンス）
    if (!this.map) {
      this.map = L.map('leaflet-map-rest').setView([34.9, 139.0], 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(this.map);
    } else {
      this.map.getContainer().remove();
      document.getElementById('leaflet-map-rest').replaceWith(this.map.getContainer());
      this.map.invalidateSize();
    }

    // フィルターUI
    const filterRow = document.getElementById('rest-filter');
    categories.forEach(cat => {
      const chip = document.createElement('button');
      chip.className = 'filter-chip' + (cat === this.currentRestFilter ? ' active' : '');
      chip.textContent = cat === 'all' ? '全て' : cat;
      chip.addEventListener('click', () => {
        this.currentRestFilter = cat;
        this.updateRestMarkers();
        filterRow.querySelectorAll('.filter-chip').forEach(c =>
          c.classList.toggle('active', c.textContent === (cat === 'all' ? '全て' : cat)));
      });
      filterRow.appendChild(chip);
    });

    this.updateRestMarkers();
  }

  updateRestMarkers() {
    this.restaurantMarkers.forEach(m => this.map.removeLayer(m));
    this.restaurantMarkers = [];

    const filtered = this.currentRestFilter === 'all'
      ? this.allRestaurants
      : this.allRestaurants.filter(r => r.category === this.currentRestFilter);

    const list = document.getElementById('rest-list');
    if (list) list.innerHTML = '';

    const redIcon = L.divIcon({
      className: '',
      html: `<div style="background:#e53e3e;color:#fff;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 4px rgba(0,0,0,0.3)">🍜</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    filtered.forEach(rest => {
      const marker = L.marker([rest.lat, rest.lng], { icon: redIcon }).addTo(this.map);
      marker.bindPopup(`
        <strong>${rest.name}</strong><br>
        <small>${rest.category || ''} ${rest.price_range || ''}</small>
      `);
      this.restaurantMarkers.push(marker);

      if (list) {
        const card = document.createElement('div');
        card.className = 'card';
        card.style.cursor = 'pointer';
        card.innerHTML = `
          <div class="card-body">
            <div class="card-title">${rest.name}</div>
            <div class="card-desc">${rest.description || ''}</div>
            <div class="card-meta">
              <span class="tag">${rest.category || '未分類'}</span>
              <span>${rest.price_range || ''}</span>
            </div>
          </div>
        `;
        card.addEventListener('click', () => this.openRestaurantModal(rest));
        list.appendChild(card);
      }
    });
  }

  async openRestaurantModal(rest) {
    const reviews = await fetch(`/api/restaurants/${rest.id}/reviews`).then(r => r.json());
    const avgRating = reviews.length
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <span class="modal-title">${rest.name}</span>
          <button class="modal-close">✕</button>
        </div>
        <div class="card-meta" style="margin-bottom:10px">
          <span class="tag">${rest.category || '未分類'}</span>
          <span>${rest.price_range || ''}</span>
          ${avgRating ? `<span style="color:var(--secondary)">${starsHtml(avgRating)} ${avgRating}</span>` : ''}
        </div>
        <p style="margin-bottom:12px;font-size:0.9rem">${rest.description || ''}</p>
        ${rest.external_booking_url
          ? `<a href="${rest.external_booking_url}" target="_blank" class="btn btn-secondary btn-sm btn-block" style="margin-bottom:14px;display:block;text-align:center">🔗 外部予約サイトへ</a>`
          : ''}

        <div class="section-title">レビュー (${reviews.length}件)</div>
        <div id="modal-reviews">
          ${reviews.length === 0 ? '<p style="color:var(--text-muted);font-size:0.9rem">まだレビューはありません。</p>' : ''}
        </div>
        <div class="section-title">レビューを投稿</div>
        <div class="form-group">
          <label class="form-label">ニックネーム</label>
          <input class="form-input" id="review-nickname" placeholder="例: 旅好きさん">
        </div>
        <div class="form-group">
          <label class="form-label">評価</label>
          <div class="star-rating" id="star-rating">
            ${[1,2,3,4,5].map(i => `<span class="star" data-val="${i}">★</span>`).join('')}
          </div>
          <input type="hidden" id="review-rating" value="0">
        </div>
        <div class="form-group">
          <label class="form-label">コメント</label>
          <textarea class="form-textarea" id="review-comment" placeholder="感想を入力..."></textarea>
        </div>
        <button class="btn btn-primary btn-block" id="submit-review">投稿する</button>
      </div>
    `;

    // レビュー表示
    const reviewsContainer = overlay.querySelector('#modal-reviews');
    reviews.forEach(rv => {
      const div = document.createElement('div');
      div.className = 'review-item';
      div.innerHTML = `
        <div class="review-header">
          <span class="review-nickname">${rv.nickname}</span>
          <span class="review-date">${formatDate(rv.created_at)}</span>
        </div>
        <div class="review-stars">${starsHtml(rv.rating)}</div>
        <div class="review-comment">${rv.comment || ''}</div>
      `;
      reviewsContainer.appendChild(div);
    });

    // 星評価クリック
    let selectedRating = 0;
    const stars = overlay.querySelectorAll('.star');
    stars.forEach(star => {
      star.addEventListener('click', () => {
        selectedRating = parseInt(star.dataset.val, 10);
        overlay.querySelector('#review-rating').value = selectedRating;
        stars.forEach(s => s.classList.toggle('active', parseInt(s.dataset.val) <= selectedRating));
      });
    });

    // 投稿ボタン
    overlay.querySelector('#submit-review').addEventListener('click', async () => {
      const nickname = overlay.querySelector('#review-nickname').value.trim();
      const comment = overlay.querySelector('#review-comment').value.trim();
      if (!nickname) { showToast('ニックネームを入力してください'); return; }
      if (!selectedRating) { showToast('評価を選択してください'); return; }

      const btn = overlay.querySelector('#submit-review');
      btn.disabled = true;
      btn.textContent = '投稿中...';

      const result = await fetch(`/api/restaurants/${rest.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, rating: selectedRating, comment, sessionId: this.sessionId }),
      });

      if (result.ok) {
        showToast('✅ レビューを投稿しました！');
        overlay.remove();
        // バッジチェック
        const badgeRes = await fetch(`/api/badges/check/${this.sessionId}`, { method: 'POST' }).then(r => r.json());
        if (badgeRes.newBadges && badgeRes.newBadges.length > 0) {
          badgeRes.newBadges.forEach(b => this.showCelebrationModal(b));
        }
      } else {
        const err = await result.json();
        showToast('投稿エラー: ' + (err.error || '不明なエラー'));
        btn.disabled = false;
        btn.textContent = '投稿する';
      }
    });

    overlay.querySelector('.modal-close').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  }

  // ==========================================================
  // T15: Izu-Championバッジタブ + T16: AIレコメンドUI
  // ==========================================================
  async renderBadges() {
    const root = document.getElementById('badge-root');
    root.innerHTML = '<p class="loading-placeholder">読み込み中...</p>';

    // バッジチェックを先に実行
    const [allBadges, earnedBadgesRes, checkRes] = await Promise.all([
      fetch('/api/badges').then(r => r.json()),
      fetch(`/api/badges/${this.sessionId}`).then(r => r.json()),
      fetch(`/api/badges/check/${this.sessionId}`, { method: 'POST' }).then(r => r.json()),
    ]);

    const earnedIds = new Set(earnedBadgesRes.map(b => b.badge_id));
    const total = allBadges.length;
    const earned = earnedIds.size;

    root.innerHTML = `
      <div class="section-title">🏆 Izu-Champion バッジ</div>
      <div class="point-display" style="background:linear-gradient(135deg,#f4a22a,#e8840a)">
        <div class="point-num">${earned} / ${total}</div>
        <div class="point-label">バッジ取得数</div>
      </div>
      <div class="badge-grid" id="badge-grid"></div>

      <div class="section-title" style="margin-top:20px">🤖 AIレコメンド</div>
      ${this.renderAiSectionHtml()}
    `;

    const grid = document.getElementById('badge-grid');
    allBadges.forEach(badge => {
      const isEarned = earnedIds.has(badge.id);
      const card = document.createElement('div');
      card.className = 'badge-card ' + (isEarned ? 'earned' : 'unearned');
      card.innerHTML = `
        <div class="badge-icon">${badge.icon_emoji}</div>
        <div class="badge-name">${badge.name}</div>
        <div class="badge-cond">${isEarned ? '✅ 取得済み' : this.badgeCondText(badge)}</div>
      `;
      grid.appendChild(card);
    });

    // 新バッジがあれば祝福
    if (checkRes.newBadges && checkRes.newBadges.length > 0) {
      checkRes.newBadges.forEach(b => this.showCelebrationModal(b));
    }

    // AIレコメンドのイベント設定
    this.setupAiSection();
  }

  badgeCondText(badge) {
    if (badge.condition_type === 'stamp_count') return `スタンプ ${badge.condition_value} 個`;
    if (badge.condition_type === 'review_count') return `レビュー ${badge.condition_value} 件`;
    if (badge.condition_type === 'points') return `ポイント ${badge.condition_value} 以上`;
    return '';
  }

  // AIレコメンドHTML生成
  renderAiSectionHtml() {
    return `
      <div class="ai-section">
        <h3>🎁 お土産AIコーディネート</h3>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:10px">好みのタグを選んで「AIに相談」</p>
        <div class="pref-tag-group" id="souvenir-tags">
          ${['食品', '工芸品', '体験', 'お酒', 'スイーツ', '〜1,000円', '〜3,000円', '5,000円〜']
            .map(t => `<button class="pref-tag" data-pref="${t}">${t}</button>`).join('')}
        </div>
        <button class="btn btn-primary btn-block" id="btn-souvenir-ai">✨ お土産をAIコーディネート</button>
        <div id="souvenir-result"></div>
      </div>

      <div class="ai-section">
        <h3>🍜 食べ歩きルートAI生成</h3>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:10px">好みのジャンルを選んで生成</p>
        <div class="pref-tag-group" id="route-tags">
          ${['海鮮', '和食', 'カフェ', 'スイーツ', '地酒', '朝食向き', '夕食向き']
            .map(t => `<button class="pref-tag" data-pref="${t}">${t}</button>`).join('')}
        </div>
        <button class="btn btn-secondary btn-block" id="btn-route-ai">🗺️ 食べ歩きルートをAI生成</button>
        <div id="route-result"></div>
      </div>
    `;
  }

  setupAiSection() {
    // 好みタグのトグル
    document.querySelectorAll('#souvenir-tags .pref-tag, #route-tags .pref-tag').forEach(tag => {
      tag.addEventListener('click', () => tag.classList.toggle('selected'));
    });

    // お土産AI
    document.getElementById('btn-souvenir-ai').addEventListener('click', () =>
      this.callAiRecommend('souvenir', '#souvenir-tags', '#souvenir-result', '#btn-souvenir-ai'));

    // ルートAI
    document.getElementById('btn-route-ai').addEventListener('click', () =>
      this.callAiRecommend('route', '#route-tags', '#route-result', '#btn-route-ai'));
  }

  async callAiRecommend(type, tagsSelector, resultSelector, btnSelector) {
    const tags = [...document.querySelectorAll(`${tagsSelector} .pref-tag.selected`)].map(t => t.dataset.pref);
    const btn = document.querySelector(btnSelector);
    const resultEl = document.querySelector(resultSelector);

    btn.disabled = true;
    btn.innerHTML = `<span class="loading-spinner"></span> 生成中...`;
    resultEl.innerHTML = '';

    const res = await fetch('/api/ai/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, preferences: tags }),
    }).then(r => r.json());

    btn.disabled = false;
    btn.innerHTML = type === 'souvenir' ? '✨ お土産をAIコーディネート' : '🗺️ 食べ歩きルートをAI生成';

    if (!res.ok) {
      resultEl.innerHTML = `<p style="color:var(--danger);font-size:0.9rem">
        ${res.error === 'AI_NOT_CONFIGURED'
          ? '⚠️ AI機能はご利用いただけません（APIキー未設定）'
          : '⚠️ AIの呼び出しに失敗しました: ' + res.error}
      </p>`;
      return;
    }

    // マークダウン簡易レンダリング（改行 → <br>、**text** → <strong>）
    const html = res.recommendation
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
    resultEl.innerHTML = `<div class="ai-result">${html}</div>`;
  }
}

// アプリ起動
document.addEventListener('DOMContentLoaded', () => new IzuApp().init());
