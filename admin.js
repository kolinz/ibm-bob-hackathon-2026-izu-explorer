'use strict';

/* ==========================================================
   IZU Explorer — 管理画面JS (admin.js)
   ========================================================== */

class AdminApp {
  constructor() {
    this.adminKey = '';
    this.adminMap = null;
    this.latInput = null;
    this.lngInput = null;
  }

  async init() {
    // 保存済みキーがあれば自動ログイン試行
    const saved = localStorage.getItem('izu_admin_key');
    if (saved) {
      const ok = await this.tryLogin(saved);
      if (ok) return;
    }

    document.getElementById('login-btn').addEventListener('click', async () => {
      const key = document.getElementById('admin-key-input').value.trim();
      const ok = await this.tryLogin(key);
      if (!ok) {
        document.getElementById('login-error').textContent = '管理キーが正しくありません';
      }
    });
  }

  async tryLogin(key) {
    // ヘルスチェックの代わりに stats で認証確認
    const res = await fetch('/api/admin/stats', {
      headers: { 'x-admin-key': key },
    });
    if (!res.ok) return false;

    this.adminKey = key;
    localStorage.setItem('izu_admin_key', key);
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('admin-app').style.display = 'block';

    this.setupNav();
    await this.loadStats();
    return true;
  }

  setupNav() {
    document.querySelectorAll('#admin-nav .nav-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#admin-nav .nav-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
        const sec = document.getElementById(`section-${btn.dataset.section}`);
        if (sec) sec.classList.add('active');

        // 各セクション初期化
        if (btn.dataset.section === 'stats') this.loadStats();
        if (btn.dataset.section === 'spots') this.loadSpots();
        if (btn.dataset.section === 'restaurants') this.loadRestaurants();
        if (btn.dataset.section === 'badges') this.loadBadges();
        if (btn.dataset.section === 'gifts') this.loadGifts();
      });
    });

    // 追加ボタン
    document.getElementById('btn-add-spot').addEventListener('click', () => this.showSpotForm(null));
    document.getElementById('btn-add-restaurant').addEventListener('click', () => this.showRestaurantForm(null));
    document.getElementById('btn-add-badge').addEventListener('click', () => this.showBadgeForm(null));
    document.getElementById('btn-add-gift').addEventListener('click', () => this.showGiftForm(null));
  }

  headers() {
    return { 'Content-Type': 'application/json', 'x-admin-key': this.adminKey };
  }

  // =========================================================
  // 統計
  // =========================================================
  async loadStats() {
    const stats = await fetch('/api/admin/stats', { headers: this.headers() }).then(r => r.json());
    document.getElementById('stats-cards').innerHTML = `
      <div class="stat-card"><div class="stat-num">${stats.sessionCount}</div><div class="stat-label">セッション数</div></div>
      <div class="stat-card"><div class="stat-num">${stats.stampTotal}</div><div class="stat-label">スタンプ取得数</div></div>
      <div class="stat-card"><div class="stat-num">${stats.reviewTotal}</div><div class="stat-label">レビュー数</div></div>
    `;
    document.getElementById('badge-ranking').innerHTML = stats.badgeRanking.map(b =>
      `<tr><td>${b.icon_emoji} ${b.name}</td><td>${b.earned_count}</td></tr>`
    ).join('');
  }

  // =========================================================
  // スポット管理
  // =========================================================
  async loadSpots() {
    const spots = await fetch('/api/admin/spots', { headers: this.headers() }).then(r => r.json());
    document.getElementById('spot-table').innerHTML = spots.map(s => `
      <tr>
        <td>${s.id}</td>
        <td>${s.name}</td>
        <td>${s.category || ''}</td>
        <td>${s.stamp_points}pt</td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="adminApp.showSpotForm(${s.id})">編集</button>
          <button class="btn btn-sm" style="background:var(--danger);color:#fff;margin-left:4px" onclick="adminApp.deleteItem('spots',${s.id})">削除</button>
        </td>
      </tr>
    `).join('');
  }

  showSpotForm(id) {
    const formArea = document.getElementById('spot-form-area');
    formArea.innerHTML = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div style="font-weight:700;margin-bottom:12px">${id ? 'スポット編集' : 'スポット追加'}</div>
          <input type="hidden" id="sf-id" value="${id || ''}">
          <div class="form-group"><label class="form-label">名前</label><input class="form-input" id="sf-name"></div>
          <div class="form-group"><label class="form-label">説明</label><textarea class="form-textarea" id="sf-desc"></textarea></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="form-group"><label class="form-label">緯度(lat)</label><input class="form-input" id="sf-lat" type="number" step="0.0001"></div>
            <div class="form-group"><label class="form-label">経度(lng)</label><input class="form-input" id="sf-lng" type="number" step="0.0001"></div>
          </div>
          <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px">📍 地図をクリックしてlat/lngを自動入力できます</p>
          <div id="admin-map" class="admin-map"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="form-group"><label class="form-label">カテゴリ</label><input class="form-input" id="sf-cat"></div>
            <div class="form-group"><label class="form-label">スタンプポイント</label><input class="form-input" id="sf-pts" type="number" value="10"></div>
          </div>
          <div class="form-group"><label class="form-label">外部URL</label><input class="form-input" id="sf-url"></div>
          <div class="form-group"><label class="form-label">画像URL</label><input class="form-input" id="sf-img"></div>
          <div class="form-group"><label class="form-label">並び順</label><input class="form-input" id="sf-order" type="number" value="0"></div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" id="sf-save">保存</button>
            <button class="btn btn-outline" onclick="document.getElementById('spot-form-area').innerHTML=''">キャンセル</button>
          </div>
        </div>
      </div>
    `;

    // 地図初期化
    this.latInput = document.getElementById('sf-lat');
    this.lngInput = document.getElementById('sf-lng');
    if (this.adminMap) { this.adminMap.remove(); this.adminMap = null; }
    this.adminMap = L.map('admin-map').setView([34.9, 139.0], 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(this.adminMap);
    this.adminMap.on('click', e => {
      this.latInput.value = e.latlng.lat.toFixed(6);
      this.lngInput.value = e.latlng.lng.toFixed(6);
    });

    // 編集の場合は既存値を取得して埋める
    if (id) {
      fetch(`/api/spots/${id}`).then(r => r.json()).then(spot => {
        document.getElementById('sf-name').value = spot.name || '';
        document.getElementById('sf-desc').value = spot.description || '';
        document.getElementById('sf-lat').value = spot.lat;
        document.getElementById('sf-lng').value = spot.lng;
        document.getElementById('sf-cat').value = spot.category || '';
        document.getElementById('sf-pts').value = spot.stamp_points;
        document.getElementById('sf-url').value = spot.external_url || '';
        document.getElementById('sf-img').value = spot.image_url || '';
        document.getElementById('sf-order').value = spot.sort_order;
      });
    }

    document.getElementById('sf-save').addEventListener('click', () => this.saveSpot(id));
  }

  async saveSpot(id) {
    const body = {
      name: document.getElementById('sf-name').value,
      description: document.getElementById('sf-desc').value,
      lat: parseFloat(document.getElementById('sf-lat').value),
      lng: parseFloat(document.getElementById('sf-lng').value),
      category: document.getElementById('sf-cat').value,
      stamp_points: parseInt(document.getElementById('sf-pts').value),
      external_url: document.getElementById('sf-url').value,
      image_url: document.getElementById('sf-img').value,
      sort_order: parseInt(document.getElementById('sf-order').value) || 0,
    };
    const url = id ? `/api/admin/spots/${id}` : '/api/admin/spots';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: this.headers(), body: JSON.stringify(body) });
    if (res.ok) {
      document.getElementById('spot-form-area').innerHTML = '';
      this.loadSpots();
      alert(id ? 'スポットを更新しました' : 'スポットを追加しました');
    } else {
      const err = await res.json();
      alert('エラー: ' + (err.error || '不明'));
    }
  }

  // =========================================================
  // 飲食店管理
  // =========================================================
  async loadRestaurants() {
    const items = await fetch('/api/admin/restaurants', { headers: this.headers() }).then(r => r.json());
    document.getElementById('restaurant-table').innerHTML = items.map(r => `
      <tr>
        <td>${r.id}</td>
        <td>${r.name}</td>
        <td>${r.category || ''}</td>
        <td>${r.price_range || ''}</td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="adminApp.showRestaurantForm(${r.id})">編集</button>
          <button class="btn btn-sm" style="background:var(--danger);color:#fff;margin-left:4px" onclick="adminApp.deleteItem('restaurants',${r.id})">削除</button>
        </td>
      </tr>
    `).join('');
  }

  showRestaurantForm(id) {
    const formArea = document.getElementById('restaurant-form-area');
    formArea.innerHTML = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div style="font-weight:700;margin-bottom:12px">${id ? '飲食店編集' : '飲食店追加'}</div>
          <div class="form-group"><label class="form-label">名前</label><input class="form-input" id="rf-name"></div>
          <div class="form-group"><label class="form-label">説明</label><textarea class="form-textarea" id="rf-desc"></textarea></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="form-group"><label class="form-label">緯度(lat)</label><input class="form-input" id="rf-lat" type="number" step="0.0001"></div>
            <div class="form-group"><label class="form-label">経度(lng)</label><input class="form-input" id="rf-lng" type="number" step="0.0001"></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="form-group"><label class="form-label">カテゴリ</label><input class="form-input" id="rf-cat"></div>
            <div class="form-group"><label class="form-label">価格帯</label>
              <select class="form-select" id="rf-price">
                <option value="¥">¥</option><option value="¥¥">¥¥</option><option value="¥¥¥">¥¥¥</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label class="form-label">外部予約URL</label><input class="form-input" id="rf-url"></div>
          <div class="form-group"><label class="form-label">画像URL</label><input class="form-input" id="rf-img"></div>
          <div class="form-group"><label class="form-label">並び順</label><input class="form-input" id="rf-order" type="number" value="0"></div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" id="rf-save">保存</button>
            <button class="btn btn-outline" onclick="document.getElementById('restaurant-form-area').innerHTML=''">キャンセル</button>
          </div>
        </div>
      </div>
    `;

    if (id) {
      fetch(`/api/restaurants/${id}`).then(r => r.json()).then(item => {
        document.getElementById('rf-name').value = item.name || '';
        document.getElementById('rf-desc').value = item.description || '';
        document.getElementById('rf-lat').value = item.lat;
        document.getElementById('rf-lng').value = item.lng;
        document.getElementById('rf-cat').value = item.category || '';
        document.getElementById('rf-price').value = item.price_range || '¥';
        document.getElementById('rf-url').value = item.external_booking_url || '';
        document.getElementById('rf-img').value = item.image_url || '';
        document.getElementById('rf-order').value = item.sort_order;
      });
    }
    document.getElementById('rf-save').addEventListener('click', () => this.saveRestaurant(id));
  }

  async saveRestaurant(id) {
    const body = {
      name: document.getElementById('rf-name').value,
      description: document.getElementById('rf-desc').value,
      lat: parseFloat(document.getElementById('rf-lat').value),
      lng: parseFloat(document.getElementById('rf-lng').value),
      category: document.getElementById('rf-cat').value,
      price_range: document.getElementById('rf-price').value,
      external_booking_url: document.getElementById('rf-url').value,
      image_url: document.getElementById('rf-img').value,
      sort_order: parseInt(document.getElementById('rf-order').value) || 0,
    };
    const url = id ? `/api/admin/restaurants/${id}` : '/api/admin/restaurants';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: this.headers(), body: JSON.stringify(body) });
    if (res.ok) {
      document.getElementById('restaurant-form-area').innerHTML = '';
      this.loadRestaurants();
    } else {
      alert('エラー');
    }
  }

  // =========================================================
  // バッジ管理
  // =========================================================
  async loadBadges() {
    const items = await fetch('/api/admin/badges', { headers: this.headers() }).then(r => r.json());
    document.getElementById('badge-table').innerHTML = items.map(b => `
      <tr>
        <td>${b.id}</td>
        <td>${b.icon_emoji}</td>
        <td>${b.name}</td>
        <td>${b.condition_type} ≥ ${b.condition_value}</td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="adminApp.showBadgeForm(${b.id})">編集</button>
          <button class="btn btn-sm" style="background:var(--danger);color:#fff;margin-left:4px" onclick="adminApp.deleteItem('badges',${b.id})">削除</button>
        </td>
      </tr>
    `).join('');
  }

  showBadgeForm(id) {
    const formArea = document.getElementById('badge-form-area');
    formArea.innerHTML = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div style="font-weight:700;margin-bottom:12px">${id ? 'バッジ編集' : 'バッジ追加'}</div>
          <div class="form-group"><label class="form-label">名前</label><input class="form-input" id="bf-name"></div>
          <div class="form-group"><label class="form-label">説明</label><textarea class="form-textarea" id="bf-desc"></textarea></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="form-group"><label class="form-label">アイコン絵文字</label><input class="form-input" id="bf-icon" placeholder="🏅"></div>
            <div class="form-group"><label class="form-label">並び順</label><input class="form-input" id="bf-order" type="number" value="0"></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="form-group"><label class="form-label">条件タイプ</label>
              <select class="form-select" id="bf-ctype">
                <option value="stamp_count">stamp_count</option>
                <option value="review_count">review_count</option>
                <option value="points">points</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">条件値</label><input class="form-input" id="bf-cval" type="number" value="1"></div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" id="bf-save">保存</button>
            <button class="btn btn-outline" onclick="document.getElementById('badge-form-area').innerHTML=''">キャンセル</button>
          </div>
        </div>
      </div>
    `;
    if (id) {
      fetch(`/api/badges`).then(r => r.json()).then(badges => {
        const b = badges.find(x => x.id === id);
        if (!b) return;
        document.getElementById('bf-name').value = b.name;
        document.getElementById('bf-desc').value = b.description || '';
        document.getElementById('bf-icon').value = b.icon_emoji || '';
        document.getElementById('bf-order').value = b.sort_order;
        document.getElementById('bf-ctype').value = b.condition_type;
        document.getElementById('bf-cval').value = b.condition_value;
      });
    }
    document.getElementById('bf-save').addEventListener('click', () => this.saveBadge(id));
  }

  async saveBadge(id) {
    const body = {
      name: document.getElementById('bf-name').value,
      description: document.getElementById('bf-desc').value,
      icon_emoji: document.getElementById('bf-icon').value,
      condition_type: document.getElementById('bf-ctype').value,
      condition_value: parseInt(document.getElementById('bf-cval').value),
      sort_order: parseInt(document.getElementById('bf-order').value) || 0,
    };
    const url = id ? `/api/admin/badges/${id}` : '/api/admin/badges';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: this.headers(), body: JSON.stringify(body) });
    if (res.ok) {
      document.getElementById('badge-form-area').innerHTML = '';
      this.loadBadges();
    } else {
      alert('エラー');
    }
  }

  // =========================================================
  // プレゼント管理
  // =========================================================
  async loadGifts() {
    const items = await fetch('/api/admin/gifts', { headers: this.headers() }).then(r => r.json());
    document.getElementById('gift-table').innerHTML = items.map(g => `
      <tr>
        <td>${g.id}</td>
        <td>${g.name}</td>
        <td>${g.required_points}pt</td>
        <td>${g.is_active ? '✅' : '❌'}</td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="adminApp.showGiftForm(${g.id})">編集</button>
          <button class="btn btn-sm" style="background:var(--danger);color:#fff;margin-left:4px" onclick="adminApp.deleteItem('gifts',${g.id})">削除</button>
        </td>
      </tr>
    `).join('');
  }

  showGiftForm(id) {
    const formArea = document.getElementById('gift-form-area');
    formArea.innerHTML = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div style="font-weight:700;margin-bottom:12px">${id ? 'プレゼント編集' : 'プレゼント追加'}</div>
          <div class="form-group"><label class="form-label">名前</label><input class="form-input" id="gf-name"></div>
          <div class="form-group"><label class="form-label">説明</label><textarea class="form-textarea" id="gf-desc"></textarea></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="form-group"><label class="form-label">必要ポイント</label><input class="form-input" id="gf-pts" type="number" value="100"></div>
            <div class="form-group"><label class="form-label">有効</label>
              <select class="form-select" id="gf-active"><option value="1">有効</option><option value="0">無効</option></select>
            </div>
          </div>
          <div class="form-group"><label class="form-label">問い合わせURL</label><input class="form-input" id="gf-url"></div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" id="gf-save">保存</button>
            <button class="btn btn-outline" onclick="document.getElementById('gift-form-area').innerHTML=''">キャンセル</button>
          </div>
        </div>
      </div>
    `;
    if (id) {
      fetch('/api/gifts').then(r => r.json()).then(gifts => {
        const g = gifts.find(x => x.id === id);
        if (!g) {
          // is_active=0 の場合は /api/gifts に出ないので admin API から取得
          fetch(`/api/admin/gifts`, { headers: this.headers() }).then(r => r.json()).then(all => {
            const gf = all.find(x => x.id === id);
            if (gf) this.fillGiftForm(gf);
          });
          return;
        }
        this.fillGiftForm(g);
      });
    }
    document.getElementById('gf-save').addEventListener('click', () => this.saveGift(id));
  }

  fillGiftForm(g) {
    document.getElementById('gf-name').value = g.name;
    document.getElementById('gf-desc').value = g.description || '';
    document.getElementById('gf-pts').value = g.required_points;
    document.getElementById('gf-active').value = g.is_active;
    document.getElementById('gf-url').value = g.contact_url || '';
  }

  async saveGift(id) {
    const body = {
      name: document.getElementById('gf-name').value,
      description: document.getElementById('gf-desc').value,
      required_points: parseInt(document.getElementById('gf-pts').value),
      is_active: parseInt(document.getElementById('gf-active').value),
      contact_url: document.getElementById('gf-url').value,
      image_url: '',
    };
    const url = id ? `/api/admin/gifts/${id}` : '/api/admin/gifts';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: this.headers(), body: JSON.stringify(body) });
    if (res.ok) {
      document.getElementById('gift-form-area').innerHTML = '';
      this.loadGifts();
    } else {
      alert('エラー');
    }
  }

  // =========================================================
  // 共通削除
  // =========================================================
  async deleteItem(resource, id) {
    if (!confirm('削除しますか？')) return;
    await fetch(`/api/admin/${resource}/${id}`, { method: 'DELETE', headers: this.headers() });
    if (resource === 'spots') this.loadSpots();
    if (resource === 'restaurants') this.loadRestaurants();
    if (resource === 'badges') this.loadBadges();
    if (resource === 'gifts') this.loadGifts();
  }
}

const adminApp = new AdminApp();
document.addEventListener('DOMContentLoaded', () => adminApp.init());
