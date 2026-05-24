import './styles.css';
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
const SUPABASE_URL = env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || '';
const isConfigured = SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes('YOUR_PROJECT_ID');
const supabase = isConfigured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const app = document.querySelector('#app');
const toast = document.querySelector('#toast');

const bucketMap = {
  avatars: 'ciyan-avatars',
  music: 'ciyan-music',
  photos: 'ciyan-photos'
};

const pageInfo = {
  dashboard: { icon: '🏠', label: 'Dashboard' },
  music: { icon: '🎧', label: 'My Music' },
  favorites: { icon: '💗', label: 'Favorite' },
  photos: { icon: '🖼️', label: 'Album Foto' },
  notes: { icon: '📝', label: 'Catatan' },
  activities: { icon: '✨', label: 'Activity' },
  settings: { icon: '⚙️', label: 'Setting' }
};

const state = {
  user: null,
  profile: null,
  currentPage: 'dashboard',
  search: '',
  cache: {
    music: [],
    favorites: [],
    photos: [],
    notes: [],
    activities: [],
    categories: []
  }
};

const escapeHtml = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const slugify = (value = '') => value
  .toString()
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9.]+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '');

const uid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function showToast(message, type = 'success') {
  toast.textContent = message;
  toast.className = `toast show ${type === 'error' ? 'error' : ''}`;
  setTimeout(() => toast.className = 'toast', 3200);
}

function getInitial() {
  const name = state.profile?.full_name || state.user?.email || 'C';
  return name.trim().charAt(0).toUpperCase();
}

function avatarHtml(size = 'normal') {
  const url = state.profile?.avatar_url;
  const cls = size === 'small' ? 'avatar small' : 'avatar';
  return `<div class="${cls}">${url ? `<img src="${escapeHtml(url)}" alt="Profile" />` : getInitial()}</div>`;
}

function setLoading(label = 'Memuat CIYAN IMUT...') {
  app.innerHTML = `<div class="loading">${escapeHtml(label)}</div>`;
}

function setupWarning() {
  return `
    <div class="setup-box">
      <strong>Supabase belum disambungkan.</strong><br />
      Isi file <code>.env</code> dari <code>.env.example</code>, lalu jalankan ulang <code>npm run dev</code>.
      Jangan lupa jalankan SQL di file <code>supabase-schema.sql</code>.
    </div>
  `;
}

function renderAuth(mode = 'login') {
  app.innerHTML = `
    <main class="auth-shell">
      <section class="auth-card">
        <div class="auth-art">
          <div>
            <div class="logo-badge"><span class="logo-flower">🌸</span> CIYAN IMUT</div>
            <h2 class="hero-title"><span>Floral</span><span>Fairy</span><span>Dashboard</span></h2>
            <p class="hero-copy">Tempat lucu buat simpan musik, foto, favorit, catatan, dan aktivitas harian kamu. Nuansanya lembut, manis, dan responsif di HP sampai laptop.</p>
          </div>
          <div class="fairy-door" aria-hidden="true"></div>
        </div>
        <div class="auth-panel">
          <h1>${mode === 'login' ? 'Masuk dulu yaa ✨' : 'Buat akun baru 🌷'}</h1>
          <p>${mode === 'login' ? 'Login untuk membuka dashboard pribadi kamu.' : 'Daftar pakai email dan password. Setelah itu semua data tersimpan di Supabase.'}</p>
          <div class="tab-row">
            <button class="tab-btn ${mode === 'login' ? 'active' : ''}" data-auth-tab="login">Login</button>
            <button class="tab-btn ${mode === 'register' ? 'active' : ''}" data-auth-tab="register">Register</button>
          </div>
          ${!isConfigured ? setupWarning() : ''}
          <form id="authForm" class="form-grid">
            ${mode === 'register' ? `
              <div class="field">
                <label>Nama akun</label>
                <input class="input" name="name" placeholder="Contoh: Ciyan Imut" required />
              </div>
            ` : ''}
            <div class="field">
              <label>Email</label>
              <input class="input" name="email" type="email" placeholder="emailkamu@gmail.com" required />
            </div>
            <div class="field">
              <label>Password</label>
              <input class="input" name="password" type="password" placeholder="Minimal 6 karakter" minlength="6" required />
            </div>
            <button class="primary-btn" ${!isConfigured ? 'disabled' : ''}>${mode === 'login' ? 'Masuk ke Dashboard' : 'Daftar Sekarang'}</button>
          </form>
          ${mode === 'login' ? `<p><button class="link-btn" data-forgot>Reset password lewat email</button></p>` : ''}
        </div>
      </section>
    </main>
  `;

  document.querySelectorAll('[data-auth-tab]').forEach(btn => {
    btn.addEventListener('click', () => renderAuth(btn.dataset.authTab));
  });

  document.querySelector('[data-forgot]')?.addEventListener('click', async () => {
    const email = prompt('Masukkan email akun kamu untuk reset password:');
    if (!email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
    if (error) return showToast(error.message, 'error');
    showToast('Link reset password sudah dikirim ke email kamu.');
  });

  document.querySelector('#authForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!isConfigured) return;
    const form = new FormData(event.target);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const name = String(form.get('name') || '').trim();
    const button = event.target.querySelector('button');
    button.disabled = true;
    button.textContent = mode === 'login' ? 'Masuk...' : 'Mendaftar...';
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        showToast('Berhasil login, selamat datang!');
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } }
        });
        if (error) throw error;
        if (data.user) {
          await supabase.from('profiles').upsert({ id: data.user.id, full_name: name, updated_at: new Date().toISOString() });
        }
        showToast('Akun berhasil dibuat. Kalau diminta verifikasi, cek email kamu ya.');
      }
    } catch (error) {
      showToast(error.message || 'Terjadi kesalahan.', 'error');
    } finally {
      button.disabled = false;
      button.textContent = mode === 'login' ? 'Masuk ke Dashboard' : 'Daftar Sekarang';
    }
  });
}

async function boot() {
  if (!isConfigured) {
    renderAuth('login');
    return;
  }
  setLoading();
  const { data } = await supabase.auth.getSession();
  state.user = data.session?.user || null;
  if (state.user) await loadProfile();
  render();
  supabase.auth.onAuthStateChange(async (_event, session) => {
    state.user = session?.user || null;
    if (state.user) await loadProfile();
    else state.profile = null;
    render();
  });
}

async function loadProfile() {
  if (!state.user) return;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', state.user.id).single();
  if (error && error.code !== 'PGRST116') console.warn(error);
  if (!data) {
    const fullName = state.user.user_metadata?.full_name || state.user.email?.split('@')[0] || 'Ciyan';
    const { data: created } = await supabase.from('profiles').insert({ id: state.user.id, full_name: fullName }).select().single();
    state.profile = created || { full_name: fullName };
  } else {
    state.profile = data;
  }
}

function render() {
  if (!state.user) {
    renderAuth('login');
    return;
  }
  app.innerHTML = `
    <div class="mobile-topbar">
      <button class="icon-btn" data-toggle-sidebar>☰</button>
      <strong>CIYAN IMUT</strong>
      ${avatarHtml('small')}
    </div>
    <main class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="brand">
          <div class="brand-icon">🌸</div>
          <div><h2>CIYAN IMUT</h2><span>Floral Fairy App</span></div>
        </div>
        <div class="profile-mini">
          ${avatarHtml()}
          <div>
            <strong>${escapeHtml(state.profile?.full_name || 'Ciyan Imut')}</strong>
            <small>${escapeHtml(state.user.email || '')}</small>
          </div>
        </div>
        <nav class="nav">
          ${Object.entries(pageInfo).map(([key, item]) => `
            <button class="nav-btn ${state.currentPage === key ? 'active' : ''}" data-page="${key}">
              <span class="nav-icon">${item.icon}</span><span>${item.label}</span>
            </button>
          `).join('')}
        </nav>
        <div class="sidebar-bottom">
          <button class="soft-btn" data-page="settings">Edit Profile</button>
          <button class="ghost-btn" data-logout>Sign Out</button>
        </div>
      </aside>
      <section class="content">
        <div class="topbar">
          <div class="search-wrap">
            <input class="input" id="globalSearch" value="${escapeHtml(state.search)}" placeholder="Search music, catatan, foto, activity..." />
          </div>
          <div class="top-actions">
            <button class="icon-btn" title="Refresh" data-refresh>↻</button>
            <button class="icon-btn" title="Setting" data-page="settings">⚙️</button>
          </div>
        </div>
        <div id="pageRoot"></div>
      </section>
    </main>
    <div id="lightbox" class="hidden"></div>
  `;

  document.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.page)));
  document.querySelector('[data-toggle-sidebar]')?.addEventListener('click', () => document.querySelector('#sidebar')?.classList.toggle('open'));
  document.querySelector('[data-logout]')?.addEventListener('click', async () => supabase.auth.signOut());
  document.querySelector('[data-refresh]')?.addEventListener('click', () => loadPage(true));
  document.querySelector('#globalSearch')?.addEventListener('input', (event) => {
    state.search = event.target.value;
    renderCurrentPage();
  });

  loadPage();
}

function navigate(page) {
  state.currentPage = page;
  document.querySelector('#sidebar')?.classList.remove('open');
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.page === page));
  loadPage();
}

async function loadPage(force = false) {
  try {
    const page = state.currentPage;
    if (page === 'dashboard' || force) await loadAll();
    if (page === 'music') await Promise.all([loadRows('music', force), loadCategories(force)]);
    if (page === 'favorites') await Promise.all([loadRows('favorites', force), loadCategories(force)]);
    if (page === 'photos') await Promise.all([loadRows('photos', force), loadCategories(force)]);
    if (page === 'notes') await Promise.all([loadRows('notes', force), loadCategories(force)]);
    if (page === 'activities') await Promise.all([loadRows('activities', force), loadCategories(force)]);
    renderCurrentPage();
  } catch (error) {
    showToast(error.message || 'Gagal memuat data.', 'error');
  }
}

async function loadAll() {
  await Promise.all([
    loadRows('music', true),
    loadRows('favorites', true),
    loadRows('photos', true),
    loadRows('notes', true),
    loadRows('activities', true),
    loadCategories(true)
  ]);
}

async function loadRows(table, force = false) {
  if (!force && state.cache[table]?.length) return;
  const orderColumn = table === 'activities' ? 'activity_date' : 'created_at';
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('user_id', state.user.id)
    .order(orderColumn, { ascending: false });
  if (error) throw error;
  state.cache[table] = data || [];
}

async function loadCategories(force = false) {
  if (!force && state.cache.categories.length) return;
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', state.user.id)
    .order('name', { ascending: true });
  if (error) throw error;
  state.cache.categories = data || [];
}

function renderCurrentPage() {
  const root = document.querySelector('#pageRoot');
  if (!root) return;
  const page = state.currentPage;
  if (page === 'dashboard') root.innerHTML = dashboardPage();
  if (page === 'music') root.innerHTML = musicPage();
  if (page === 'favorites') root.innerHTML = favoritesPage();
  if (page === 'photos') root.innerHTML = photosPage();
  if (page === 'notes') root.innerHTML = notesPage();
  if (page === 'activities') root.innerHTML = activitiesPage();
  if (page === 'settings') root.innerHTML = settingsPage();
  bindPageEvents();
}

function pageHeader(title, copy, action = '') {
  return `
    <div class="page-title">
      <div><h1>${title}</h1><p>${copy}</p></div>
      ${action}
    </div>
  `;
}

function dashboardPage() {
  const music = state.cache.music.length;
  const fav = state.cache.favorites.length;
  const photos = state.cache.photos.length;
  const notes = state.cache.notes.length;
  const activities = state.cache.activities.length;
  const latestNotes = state.cache.notes.slice(0, 3);
  const latestActivities = state.cache.activities.slice(0, 4);
  const hello = state.profile?.full_name || 'Ciyan';
  return `
    ${pageHeader(`Hai, ${escapeHtml(hello)}! 🌷`, 'Dashboard pribadi kamu buat ngatur semua hal manis di CIYAN IMUT.')}
    <section class="hero-panel">
      <div>
        <span class="pill purple">Apothecary Chronicles: Floral Fairy-Witch</span>
        <h1>Kelola musik, foto, favorit, catatan, dan aktivitas dalam satu tempat.</h1>
        <p class="hero-copy" style="color: var(--muted)">Data tersimpan aman per akun lewat Supabase. Kamu bisa upload file, pakai link, edit kategori, dan atur profile sendiri.</p>
        <button class="primary-btn" data-page="music">Mulai Tambah Music</button>
      </div>
    </section>
    <section class="stats-grid">
      <div class="stat-card" data-icon="🎧"><span>My Music</span><strong>${music}</strong><small>Lagu tersimpan</small></div>
      <div class="stat-card" data-icon="💗"><span>Favorite</span><strong>${fav}</strong><small>Hal favorit</small></div>
      <div class="stat-card" data-icon="🖼️"><span>Album Foto</span><strong>${photos}</strong><small>Foto kenangan</small></div>
      <div class="stat-card" data-icon="📝"><span>Catatan</span><strong>${notes}</strong><small>Catatan aktif</small></div>
    </section>
    <section class="two-col">
      <div class="card">
        <h3>Activity terbaru ✨</h3>
        <div class="table-like">
          ${latestActivities.length ? latestActivities.map(activityRow).join('') : emptyState('Belum ada activity', 'Tambahkan jadwal atau aktivitas kamu dulu.')}
        </div>
      </div>
      <div class="card">
        <h3>Catatan terbaru 📝</h3>
        <div class="grid-list two">
          ${latestNotes.length ? latestNotes.map(noteCard).join('') : emptyState('Belum ada catatan', 'Buat catatan pertama kamu di menu Catatan.')}
        </div>
      </div>
    </section>
  `;
}

function categoryOptions(type, selected = '') {
  const categories = state.cache.categories.filter(c => c.type === type);
  return `<option value="">Tanpa kategori</option>${categories.map(c => `<option value="${c.id}" ${selected === c.id ? 'selected' : ''}>${escapeHtml(c.icon || '🌸')} ${escapeHtml(c.name)}</option>`).join('')}`;
}

function categoryName(id) {
  if (!id) return 'Tanpa kategori';
  const item = state.cache.categories.find(c => c.id === id);
  return item ? `${item.icon || '🌸'} ${item.name}` : 'Kategori hilang';
}

function categoryManager(type) {
  const categories = state.cache.categories.filter(c => c.type === type);
  return `
    <div class="form-card">
      <h3>Atur Kategori</h3>
      <form class="manager-grid" data-category-form="${type}">
        <input class="input" name="name" placeholder="Nama kategori baru" required />
        <button class="soft-btn">Tambah</button>
        <input class="input" name="icon" placeholder="Emoji, contoh 🌸" maxlength="4" />
        <input class="input" name="color" placeholder="Warna, contoh pink" />
      </form>
      <div class="category-list">
        ${categories.length ? categories.map(c => `
          <div class="category-card">
            <strong><span>${escapeHtml(c.icon || '🌸')}</span>${escapeHtml(c.name)}</strong>
            <button class="danger-btn" data-delete-category="${c.id}" data-type="${type}">Hapus</button>
          </div>
        `).join('') : '<p class="file-hint">Belum ada kategori. Tambahkan kategori sesuai kebutuhan kamu.</p>'}
      </div>
    </div>
  `;
}

function emptyState(title, copy) {
  return `<div class="empty-state"><div><strong>${title}</strong><span>${copy}</span></div></div>`;
}

function filterData(rows, fields) {
  const q = state.search.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(row => fields.some(field => String(row[field] || '').toLowerCase().includes(q)) || categoryName(row.category_id).toLowerCase().includes(q));
}

function musicPage() {
  const items = filterData(state.cache.music, ['title', 'artist', 'notes']);
  return `
    ${pageHeader('My Music 🎧', 'Tambah musik dari upload file audio atau direct link audio. Semua bisa diputar langsung.')}
    <section class="two-col">
      <div>
        <div class="form-card">
          <h3 id="musicFormTitle">Tambah Music</h3>
          <form class="form-grid" id="musicForm">
            <input type="hidden" name="id" />
            <div class="field"><label>Judul lagu</label><input class="input" name="title" placeholder="Contoh: Sweet Night" required /></div>
            <div class="field"><label>Artist</label><input class="input" name="artist" placeholder="Nama penyanyi / vibes" /></div>
            <div class="field"><label>Kategori</label><select class="select" name="category_id">${categoryOptions('music')}</select></div>
            <div class="field"><label>Upload file audio</label><input class="input" name="audio_file" type="file" accept="audio/*" /><span class="file-hint">Bisa .mp3, .wav, .ogg. File masuk ke Supabase Storage.</span></div>
            <div class="field"><label>Atau pakai link audio</label><input class="input" name="audio_url" placeholder="https://.../lagu.mp3" /></div>
            <div class="field"><label>Catatan kecil</label><textarea class="textarea" name="notes" placeholder="Kenangan lagu ini..."></textarea></div>
            <label class="pill"><input type="checkbox" name="is_favorite" /> Masukkan ke favorit musik</label>
            <button class="primary-btn">Simpan Music</button>
            <button class="ghost-btn hidden" type="button" data-cancel-edit>Batal edit</button>
          </form>
        </div>
        ${categoryManager('music')}
      </div>
      <div class="grid-list two">
        ${items.length ? items.map(musicCard).join('') : emptyState('Belum ada music', 'Upload file audio atau masukkan direct link audio.')}
      </div>
    </section>
  `;
}

function musicCard(item) {
  return `
    <article class="data-card" data-id="${item.id}">
      <div class="music-cover">🎵</div>
      <h4>${escapeHtml(item.title)}</h4>
      <p>${escapeHtml(item.artist || 'Unknown artist')}</p>
      <div class="meta-row">
        <span class="pill purple">${escapeHtml(categoryName(item.category_id))}</span>
        ${item.is_favorite ? '<span class="pill">💗 Favorite</span>' : ''}
      </div>
      ${item.audio_url ? `<audio controls preload="none" src="${escapeHtml(item.audio_url)}"></audio>` : '<p class="file-hint">Audio belum tersedia.</p>'}
      ${item.notes ? `<p>${escapeHtml(item.notes)}</p>` : ''}
      <div class="card-actions">
        <button class="soft-btn" data-edit-music="${item.id}">Edit</button>
        <button class="danger-btn" data-delete-row="music" data-id="${item.id}">Hapus</button>
      </div>
    </article>
  `;
}

function favoritesPage() {
  const items = filterData(state.cache.favorites, ['title', 'description', 'link_url']);
  return `
    ${pageHeader('Favorite 💗', 'Buat kategori sendiri seperti hobi, favorite person, makanan, film, dan lainnya.')}
    <section class="two-col">
      <div>
        <div class="form-card">
          <h3 id="favFormTitle">Tambah Favorite</h3>
          <form class="form-grid" id="favoriteForm">
            <input type="hidden" name="id" />
            <div class="field"><label>Judul</label><input class="input" name="title" placeholder="Contoh: Reygina, basket, sunset" required /></div>
            <div class="field"><label>Kategori</label><select class="select" name="category_id">${categoryOptions('favorite')}</select></div>
            <div class="field"><label>Emoji</label><input class="input" name="emoji" placeholder="💗" maxlength="4" /></div>
            <div class="field"><label>Link opsional</label><input class="input" name="link_url" placeholder="https://..." /></div>
            <div class="field"><label>Gambar dari link opsional</label><input class="input" name="image_url" placeholder="https://...jpg" /></div>
            <div class="field"><label>Deskripsi</label><textarea class="textarea" name="description" placeholder="Kenapa ini favorit kamu?"></textarea></div>
            <div class="field"><label>Rating 1-5</label><input class="input" name="rating" type="number" min="1" max="5" placeholder="5" /></div>
            <button class="primary-btn">Simpan Favorite</button>
            <button class="ghost-btn hidden" type="button" data-cancel-edit>Batal edit</button>
          </form>
        </div>
        ${categoryManager('favorite')}
      </div>
      <div class="grid-list two">
        ${items.length ? items.map(favoriteCard).join('') : emptyState('Belum ada favorite', 'Tambah hal favorit kamu dan kelompokkan pakai kategori.')}
      </div>
    </section>
  `;
}

function favoriteCard(item) {
  const stars = item.rating ? '⭐'.repeat(Number(item.rating)) : '';
  return `
    <article class="data-card">
      ${item.image_url ? `<img class="photo-img" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" />` : `<div class="music-cover">${escapeHtml(item.emoji || '💗')}</div>`}
      <h4>${escapeHtml(item.emoji || '💗')} ${escapeHtml(item.title)}</h4>
      <div class="meta-row"><span class="pill purple">${escapeHtml(categoryName(item.category_id))}</span>${stars ? `<span class="pill yellow">${stars}</span>` : ''}</div>
      ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}
      ${item.link_url ? `<p><a class="link-btn" href="${escapeHtml(item.link_url)}" target="_blank" rel="noreferrer">Buka link ↗</a></p>` : ''}
      <div class="card-actions">
        <button class="soft-btn" data-edit-favorite="${item.id}">Edit</button>
        <button class="danger-btn" data-delete-row="favorites" data-id="${item.id}">Hapus</button>
      </div>
    </article>
  `;
}

function photosPage() {
  const items = filterData(state.cache.photos, ['title', 'caption']);
  return `
    ${pageHeader('Album Foto 🖼️', 'Upload foto dari file atau tempel URL gambar. Bisa dikasih kategori juga.')}
    <section class="two-col">
      <div>
        <div class="form-card">
          <h3 id="photoFormTitle">Tambah Foto</h3>
          <form class="form-grid" id="photoForm">
            <input type="hidden" name="id" />
            <div class="field"><label>Judul foto</label><input class="input" name="title" placeholder="Contoh: Bunga cantik" required /></div>
            <div class="field"><label>Kategori</label><select class="select" name="category_id">${categoryOptions('photo')}</select></div>
            <div class="field"><label>Upload file foto</label><input class="input" name="photo_file" type="file" accept="image/*" /><span class="file-hint">File masuk ke Supabase Storage.</span></div>
            <div class="field"><label>Atau URL gambar</label><input class="input" name="image_url" placeholder="https://.../foto.jpg" /></div>
            <div class="field"><label>Tanggal foto</label><input class="input" name="taken_at" type="date" /></div>
            <div class="field"><label>Caption</label><textarea class="textarea" name="caption" placeholder="Cerita di balik foto..."></textarea></div>
            <button class="primary-btn">Simpan Foto</button>
            <button class="ghost-btn hidden" type="button" data-cancel-edit>Batal edit</button>
          </form>
        </div>
        ${categoryManager('photo')}
      </div>
      <div class="grid-list two">
        ${items.length ? items.map(photoCard).join('') : emptyState('Belum ada foto', 'Upload foto pertama kamu ke album.')}
      </div>
    </section>
  `;
}

function photoCard(item) {
  return `
    <article class="data-card">
      ${item.image_url ? `<img class="photo-img" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" data-open-photo="${item.id}" />` : `<div class="music-cover">🖼️</div>`}
      <h4>${escapeHtml(item.title)}</h4>
      <div class="meta-row">
        <span class="pill purple">${escapeHtml(categoryName(item.category_id))}</span>
        ${item.taken_at ? `<span class="pill green">${formatDate(item.taken_at)}</span>` : ''}
      </div>
      ${item.caption ? `<p>${escapeHtml(item.caption)}</p>` : ''}
      <div class="card-actions">
        <button class="soft-btn" data-open-photo="${item.id}">Lihat</button>
        <button class="soft-btn" data-edit-photo="${item.id}">Edit</button>
        <button class="danger-btn" data-delete-row="photos" data-id="${item.id}">Hapus</button>
      </div>
    </article>
  `;
}

function notesPage() {
  const items = filterData([...state.cache.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned)), ['title', 'content', 'mood']);
  return `
    ${pageHeader('Catatan 📝', 'Simpan catatan pribadi, ide, to-do, atau diary kecil. Bisa pin catatan penting.')}
    <section class="two-col">
      <div>
        <div class="form-card">
          <h3 id="noteFormTitle">Tambah Catatan</h3>
          <form class="form-grid" id="noteForm">
            <input type="hidden" name="id" />
            <div class="field"><label>Judul</label><input class="input" name="title" placeholder="Judul catatan" required /></div>
            <div class="field"><label>Kategori</label><select class="select" name="category_id">${categoryOptions('note')}</select></div>
            <div class="field"><label>Mood</label><input class="input" name="mood" placeholder="Contoh: happy, kangen, semangat" /></div>
            <div class="field"><label>Isi catatan</label><textarea class="textarea" name="content" placeholder="Tulis catatan kamu..." required></textarea></div>
            <label class="pill"><input type="checkbox" name="pinned" /> Pin catatan</label>
            <button class="primary-btn">Simpan Catatan</button>
            <button class="ghost-btn hidden" type="button" data-cancel-edit>Batal edit</button>
          </form>
        </div>
        ${categoryManager('note')}
      </div>
      <div class="grid-list two">
        ${items.length ? items.map(noteCard).join('') : emptyState('Belum ada catatan', 'Tulis catatan pertama kamu.')}
      </div>
    </section>
  `;
}

function noteCard(item) {
  return `
    <article class="data-card note-card ${item.pinned ? 'pinned' : ''}">
      <h4>${item.pinned ? '📌 ' : ''}${escapeHtml(item.title)}</h4>
      <div class="meta-row">
        <span class="pill purple">${escapeHtml(categoryName(item.category_id))}</span>
        ${item.mood ? `<span class="pill">${escapeHtml(item.mood)}</span>` : ''}
      </div>
      <p class="note-content">${escapeHtml(item.content || '')}</p>
      <div class="card-actions">
        <button class="soft-btn" data-edit-note="${item.id}">Edit</button>
        <button class="danger-btn" data-delete-row="notes" data-id="${item.id}">Hapus</button>
      </div>
    </article>
  `;
}

function activitiesPage() {
  const items = filterData(state.cache.activities, ['title', 'description', 'status']);
  return `
    ${pageHeader('Activity ✨', 'Atur aktivitas harian, rencana, progress, dan riwayat kegiatan kamu.')}
    <section class="two-col">
      <div>
        <div class="form-card">
          <h3 id="activityFormTitle">Tambah Activity</h3>
          <form class="form-grid" id="activityForm">
            <input type="hidden" name="id" />
            <div class="field"><label>Nama activity</label><input class="input" name="title" placeholder="Contoh: Belajar Laravel" required /></div>
            <div class="field"><label>Kategori</label><select class="select" name="category_id">${categoryOptions('activity')}</select></div>
            <div class="field"><label>Tanggal</label><input class="input" name="activity_date" type="date" required /></div>
            <div class="field"><label>Jam</label><input class="input" name="activity_time" type="time" /></div>
            <div class="field"><label>Status</label><select class="select" name="status"><option value="plan">Plan</option><option value="progress">Progress</option><option value="done">Done</option><option value="cancel">Cancel</option></select></div>
            <div class="field"><label>Deskripsi</label><textarea class="textarea" name="description" placeholder="Detail aktivitas..."></textarea></div>
            <button class="primary-btn">Simpan Activity</button>
            <button class="ghost-btn hidden" type="button" data-cancel-edit>Batal edit</button>
          </form>
        </div>
        ${categoryManager('activity')}
      </div>
      <div class="card">
        <h3>Daftar Activity</h3>
        <div class="table-like">
          ${items.length ? items.map(activityRow).join('') : emptyState('Belum ada activity', 'Tambahkan aktivitas harian kamu.')}
        </div>
      </div>
    </section>
  `;
}

function activityRow(item) {
  return `
    <div class="list-row">
      <div>
        <strong>${escapeHtml(item.title)}</strong>
        <div class="meta-row">
          <span class="pill purple">${escapeHtml(categoryName(item.category_id))}</span>
          <span class="pill green">${item.activity_date ? formatDate(item.activity_date) : 'Tanpa tanggal'} ${item.activity_time || ''}</span>
          <span class="activity-status status-${escapeHtml(item.status || 'plan')}">${escapeHtml(item.status || 'plan')}</span>
        </div>
        ${item.description ? `<p style="margin: 0; color: var(--muted)">${escapeHtml(item.description)}</p>` : ''}
      </div>
      <div class="card-actions">
        <button class="soft-btn" data-edit-activity="${item.id}">Edit</button>
        <button class="danger-btn" data-delete-row="activities" data-id="${item.id}">Hapus</button>
      </div>
    </div>
  `;
}

function settingsPage() {
  return `
    ${pageHeader('Setting ⚙️', 'Ubah nama akun, password, bio, dan foto profile dari file.')}
    <section class="two-col">
      <div class="form-card">
        <h3>Profile Kamu</h3>
        <form class="form-grid" id="profileForm">
          <div style="display:flex; align-items:center; gap:14px;">${avatarHtml()}<div><strong>${escapeHtml(state.user.email || '')}</strong><p style="margin:3px 0;color:var(--muted)">Akun Supabase Auth</p></div></div>
          <div class="field"><label>Nama akun</label><input class="input" name="full_name" value="${escapeHtml(state.profile?.full_name || '')}" required /></div>
          <div class="field"><label>Bio</label><textarea class="textarea" name="bio" placeholder="Tulis bio singkat...">${escapeHtml(state.profile?.bio || '')}</textarea></div>
          <div class="field"><label>Upload foto profile</label><input class="input" name="avatar_file" type="file" accept="image/*" /></div>
          <button class="primary-btn">Simpan Profile</button>
        </form>
      </div>
      <div class="form-card">
        <h3>Ubah Password</h3>
        <form class="form-grid" id="passwordForm">
          <div class="field"><label>Password baru</label><input class="input" name="password" type="password" minlength="6" placeholder="Minimal 6 karakter" required /></div>
          <div class="field"><label>Ulangi password baru</label><input class="input" name="password2" type="password" minlength="6" placeholder="Ulangi password" required /></div>
          <button class="primary-btn">Update Password</button>
        </form>
        <div class="setup-box"><strong>Tips deploy Vercel:</strong><br />Isi Environment Variables <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di Project Settings Vercel.</div>
      </div>
    </section>
  `;
}

function bindPageEvents() {
  document.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.page)));
  document.querySelectorAll('[data-cancel-edit]').forEach(btn => btn.addEventListener('click', () => renderCurrentPage()));
  document.querySelectorAll('[data-category-form]').forEach(form => form.addEventListener('submit', saveCategory));
  document.querySelectorAll('[data-delete-category]').forEach(btn => btn.addEventListener('click', () => deleteCategory(btn.dataset.deleteCategory)));
  document.querySelectorAll('[data-delete-row]').forEach(btn => btn.addEventListener('click', () => deleteRow(btn.dataset.deleteRow, btn.dataset.id)));

  document.querySelector('#musicForm')?.addEventListener('submit', saveMusic);
  document.querySelector('#favoriteForm')?.addEventListener('submit', saveFavorite);
  document.querySelector('#photoForm')?.addEventListener('submit', savePhoto);
  document.querySelector('#noteForm')?.addEventListener('submit', saveNote);
  document.querySelector('#activityForm')?.addEventListener('submit', saveActivity);
  document.querySelector('#profileForm')?.addEventListener('submit', saveProfile);
  document.querySelector('#passwordForm')?.addEventListener('submit', savePassword);

  bindEditButtons('music', 'musicForm', fillMusicForm);
  bindEditButtons('favorite', 'favoriteForm', fillFavoriteForm);
  bindEditButtons('photo', 'photoForm', fillPhotoForm);
  bindEditButtons('note', 'noteForm', fillNoteForm);
  bindEditButtons('activity', 'activityForm', fillActivityForm);

  document.querySelectorAll('[data-open-photo]').forEach(btn => btn.addEventListener('click', () => openPhoto(btn.dataset.openPhoto)));
}

function bindEditButtons(type, formId, filler) {
  document.querySelectorAll(`[data-edit-${type}]`).forEach(btn => {
    btn.addEventListener('click', () => {
      const item = state.cache[type === 'favorite' ? 'favorites' : type === 'photo' ? 'photos' : type === 'note' ? 'notes' : type === 'activity' ? 'activities' : 'music'].find(row => row.id === btn.dataset[`edit${capitalize(type)}`]);
      const form = document.querySelector(`#${formId}`);
      if (item && form) {
        filler(form, item);
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }

function setFormTitle(id, text) {
  const title = document.querySelector(`#${id}`);
  if (title) title.textContent = text;
  document.querySelector('[data-cancel-edit]')?.classList.remove('hidden');
}

function setField(form, name, value) {
  const field = form.elements[name];
  if (!field) return;
  field.value = value ?? '';
}

function setChecked(form, name, checked) {
  const field = form.elements[name];
  if (!field) return;
  field.checked = !!checked;
}

function fillMusicForm(form, item) {
  setField(form, 'id', item.id);
  setField(form, 'title', item.title || '');
  setField(form, 'artist', item.artist || '');
  setField(form, 'category_id', item.category_id || '');
  setField(form, 'audio_url', item.source_type === 'link' ? item.audio_url || '' : '');
  setField(form, 'notes', item.notes || '');
  setChecked(form, 'is_favorite', item.is_favorite);
  setFormTitle('musicFormTitle', 'Edit Music');
}

function fillFavoriteForm(form, item) {
  setField(form, 'id', item.id);
  setField(form, 'title', item.title || '');
  setField(form, 'category_id', item.category_id || '');
  setField(form, 'emoji', item.emoji || '');
  setField(form, 'link_url', item.link_url || '');
  setField(form, 'image_url', item.image_url || '');
  setField(form, 'description', item.description || '');
  setField(form, 'rating', item.rating || '');
  setFormTitle('favFormTitle', 'Edit Favorite');
}

function fillPhotoForm(form, item) {
  setField(form, 'id', item.id);
  setField(form, 'title', item.title || '');
  setField(form, 'category_id', item.category_id || '');
  setField(form, 'image_url', item.file_path ? '' : item.image_url || '');
  setField(form, 'taken_at', item.taken_at || '');
  setField(form, 'caption', item.caption || '');
  setFormTitle('photoFormTitle', 'Edit Foto');
}

function fillNoteForm(form, item) {
  setField(form, 'id', item.id);
  setField(form, 'title', item.title || '');
  setField(form, 'category_id', item.category_id || '');
  setField(form, 'mood', item.mood || '');
  setField(form, 'content', item.content || '');
  setChecked(form, 'pinned', item.pinned);
  setFormTitle('noteFormTitle', 'Edit Catatan');
}

function fillActivityForm(form, item) {
  setField(form, 'id', item.id);
  setField(form, 'title', item.title || '');
  setField(form, 'category_id', item.category_id || '');
  setField(form, 'activity_date', item.activity_date || '');
  setField(form, 'activity_time', item.activity_time || '');
  setField(form, 'status', item.status || 'plan');
  setField(form, 'description', item.description || '');
  setFormTitle('activityFormTitle', 'Edit Activity');
}

async function saveCategory(event) {
  event.preventDefault();
  const form = event.target;
  const type = form.dataset.categoryForm;
  const fd = new FormData(form);
  const name = String(fd.get('name')).trim();
  if (!name) return;
  const payload = {
    id: uid(),
    user_id: state.user.id,
    type,
    name,
    icon: String(fd.get('icon') || '').trim() || '🌸',
    color: String(fd.get('color') || '').trim() || 'pink'
  };
  const { error } = await supabase.from('categories').insert(payload);
  if (error) return showToast(error.message, 'error');
  form.reset();
  await loadCategories(true);
  renderCurrentPage();
  showToast('Kategori berhasil ditambahkan.');
}

async function deleteCategory(id) {
  if (!confirm('Hapus kategori ini? Item yang memakai kategori ini akan jadi tanpa kategori.')) return;
  const { error } = await supabase.from('categories').delete().eq('id', id).eq('user_id', state.user.id);
  if (error) return showToast(error.message, 'error');
  await loadCategories(true);
  renderCurrentPage();
  showToast('Kategori dihapus.');
}

async function uploadFile(bucketKey, file) {
  if (!file || file.size === 0) return null;
  const bucket = bucketMap[bucketKey];
  const safeName = `${Date.now()}-${slugify(file.name || 'file')}`;
  const path = `${state.user.id}/${safeName}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, cacheControl: '3600' });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

function formButtonLoading(form, text) {
  const btn = form.querySelector('button[type="submit"], button:not([type])');
  const old = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = text; }
  return () => { if (btn) { btn.disabled = false; btn.textContent = old; } };
}

async function saveMusic(event) {
  event.preventDefault();
  const form = event.target;
  const done = formButtonLoading(form, 'Menyimpan...');
  try {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const file = fd.get('audio_file');
    let upload = null;
    if (file && file.size) upload = await uploadFile('music', file);
    const existing = id ? state.cache.music.find(i => i.id === id) : null;
    const link = String(fd.get('audio_url') || '').trim();
    const payload = {
      user_id: state.user.id,
      title: String(fd.get('title')).trim(),
      artist: String(fd.get('artist') || '').trim(),
      category_id: fd.get('category_id') || null,
      audio_url: upload?.url || link || existing?.audio_url || null,
      file_path: upload?.path || existing?.file_path || null,
      source_type: upload ? 'upload' : (link ? 'link' : existing?.source_type || 'link'),
      notes: String(fd.get('notes') || '').trim(),
      is_favorite: fd.get('is_favorite') === 'on',
      updated_at: new Date().toISOString()
    };
    if (!payload.audio_url) throw new Error('Masukkan file audio atau link audio dulu.');
    const query = id ? supabase.from('music').update(payload).eq('id', id).eq('user_id', state.user.id) : supabase.from('music').insert({ id: uid(), ...payload });
    const { error } = await query;
    if (error) throw error;
    await loadRows('music', true);
    renderCurrentPage();
    showToast('Music berhasil disimpan.');
  } catch (error) {
    showToast(error.message, 'error');
  } finally { done(); }
}

async function saveFavorite(event) {
  event.preventDefault();
  const form = event.target;
  const done = formButtonLoading(form, 'Menyimpan...');
  try {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const payload = {
      user_id: state.user.id,
      title: String(fd.get('title')).trim(),
      category_id: fd.get('category_id') || null,
      emoji: String(fd.get('emoji') || '').trim() || '💗',
      link_url: String(fd.get('link_url') || '').trim() || null,
      image_url: String(fd.get('image_url') || '').trim() || null,
      description: String(fd.get('description') || '').trim(),
      rating: fd.get('rating') ? Number(fd.get('rating')) : null,
      updated_at: new Date().toISOString()
    };
    const query = id ? supabase.from('favorites').update(payload).eq('id', id).eq('user_id', state.user.id) : supabase.from('favorites').insert({ id: uid(), ...payload });
    const { error } = await query;
    if (error) throw error;
    await loadRows('favorites', true);
    renderCurrentPage();
    showToast('Favorite berhasil disimpan.');
  } catch (error) { showToast(error.message, 'error'); } finally { done(); }
}

async function savePhoto(event) {
  event.preventDefault();
  const form = event.target;
  const done = formButtonLoading(form, 'Menyimpan...');
  try {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const file = fd.get('photo_file');
    let upload = null;
    if (file && file.size) upload = await uploadFile('photos', file);
    const existing = id ? state.cache.photos.find(i => i.id === id) : null;
    const link = String(fd.get('image_url') || '').trim();
    const payload = {
      user_id: state.user.id,
      title: String(fd.get('title')).trim(),
      category_id: fd.get('category_id') || null,
      image_url: upload?.url || link || existing?.image_url || null,
      file_path: upload?.path || existing?.file_path || null,
      caption: String(fd.get('caption') || '').trim(),
      taken_at: fd.get('taken_at') || null,
      updated_at: new Date().toISOString()
    };
    if (!payload.image_url) throw new Error('Upload file foto atau masukkan URL gambar dulu.');
    const query = id ? supabase.from('photos').update(payload).eq('id', id).eq('user_id', state.user.id) : supabase.from('photos').insert({ id: uid(), ...payload });
    const { error } = await query;
    if (error) throw error;
    await loadRows('photos', true);
    renderCurrentPage();
    showToast('Foto berhasil disimpan.');
  } catch (error) { showToast(error.message, 'error'); } finally { done(); }
}

async function saveNote(event) {
  event.preventDefault();
  const form = event.target;
  const done = formButtonLoading(form, 'Menyimpan...');
  try {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const payload = {
      user_id: state.user.id,
      title: String(fd.get('title')).trim(),
      category_id: fd.get('category_id') || null,
      mood: String(fd.get('mood') || '').trim(),
      content: String(fd.get('content') || '').trim(),
      pinned: fd.get('pinned') === 'on',
      updated_at: new Date().toISOString()
    };
    const query = id ? supabase.from('notes').update(payload).eq('id', id).eq('user_id', state.user.id) : supabase.from('notes').insert({ id: uid(), ...payload });
    const { error } = await query;
    if (error) throw error;
    await loadRows('notes', true);
    renderCurrentPage();
    showToast('Catatan berhasil disimpan.');
  } catch (error) { showToast(error.message, 'error'); } finally { done(); }
}

async function saveActivity(event) {
  event.preventDefault();
  const form = event.target;
  const done = formButtonLoading(form, 'Menyimpan...');
  try {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const payload = {
      user_id: state.user.id,
      title: String(fd.get('title')).trim(),
      category_id: fd.get('category_id') || null,
      activity_date: fd.get('activity_date'),
      activity_time: fd.get('activity_time') || null,
      status: fd.get('status') || 'plan',
      description: String(fd.get('description') || '').trim(),
      updated_at: new Date().toISOString()
    };
    const query = id ? supabase.from('activities').update(payload).eq('id', id).eq('user_id', state.user.id) : supabase.from('activities').insert({ id: uid(), ...payload });
    const { error } = await query;
    if (error) throw error;
    await loadRows('activities', true);
    renderCurrentPage();
    showToast('Activity berhasil disimpan.');
  } catch (error) { showToast(error.message, 'error'); } finally { done(); }
}

async function saveProfile(event) {
  event.preventDefault();
  const form = event.target;
  const done = formButtonLoading(form, 'Menyimpan...');
  try {
    const fd = new FormData(form);
    const file = fd.get('avatar_file');
    let upload = null;
    if (file && file.size) upload = await uploadFile('avatars', file);
    const payload = {
      id: state.user.id,
      full_name: String(fd.get('full_name')).trim(),
      bio: String(fd.get('bio') || '').trim(),
      avatar_url: upload?.url || state.profile?.avatar_url || null,
      avatar_path: upload?.path || state.profile?.avatar_path || null,
      updated_at: new Date().toISOString()
    };
    const { error } = await supabase.from('profiles').upsert(payload);
    if (error) throw error;
    await supabase.auth.updateUser({ data: { full_name: payload.full_name } });
    await loadProfile();
    render();
    showToast('Profile berhasil diperbarui.');
  } catch (error) { showToast(error.message, 'error'); } finally { done(); }
}

async function savePassword(event) {
  event.preventDefault();
  const fd = new FormData(event.target);
  const password = String(fd.get('password'));
  const password2 = String(fd.get('password2'));
  if (password !== password2) return showToast('Password ulang tidak sama.', 'error');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return showToast(error.message, 'error');
  event.target.reset();
  showToast('Password berhasil diubah.');
}

async function deleteRow(table, id) {
  if (!confirm('Yakin mau hapus data ini?')) return;
  try {
    const item = state.cache[table]?.find(row => row.id === id);
    if (item?.file_path) {
      const bucketKey = table === 'music' ? 'music' : table === 'photos' ? 'photos' : null;
      if (bucketKey) await supabase.storage.from(bucketMap[bucketKey]).remove([item.file_path]);
    }
    const { error } = await supabase.from(table).delete().eq('id', id).eq('user_id', state.user.id);
    if (error) throw error;
    await loadRows(table, true);
    renderCurrentPage();
    showToast('Data berhasil dihapus.');
  } catch (error) { showToast(error.message, 'error'); }
}

function openPhoto(id) {
  const item = state.cache.photos.find(photo => photo.id === id);
  if (!item) return;
  const box = document.querySelector('#lightbox');
  box.className = 'lightbox';
  box.innerHTML = `
    <div class="lightbox-content">
      <div class="lightbox-head">
        <div><strong>${escapeHtml(item.title)}</strong><p style="margin:4px 0 0;color:var(--muted)">${escapeHtml(item.caption || '')}</p></div>
        <button class="icon-btn" data-close-lightbox>✕</button>
      </div>
      <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" />
    </div>
  `;
  box.querySelector('[data-close-lightbox]').addEventListener('click', () => {
    box.className = 'hidden';
    box.innerHTML = '';
  });
  box.addEventListener('click', event => {
    if (event.target === box) {
      box.className = 'hidden';
      box.innerHTML = '';
    }
  }, { once: true });
}

function formatDate(dateValue) {
  try {
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(dateValue));
  } catch {
    return dateValue;
  }
}

boot();
