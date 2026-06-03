function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

// ─── DATA ───
const depts = [
  { id:'hr',  name:'Хүний нөөцийн хэлтэс',    icon:'👥', color:'#2dd4a0', progress:85, workers:42, page:'hr' },
  { id:'legal', name:'Хуулийн хэлтэс',         icon:'⚖️', color:'#4f8ef7', progress:72, workers:18, page:'legal' },
  { id:'it',  name:'Мэдээлэл, технологийн хэлтэс', icon:'💻', color:'#a78bfa', progress:92, workers:31, page:'it' },
  { id:'finance', name:'Санхүүгийн хэлтэс',    icon:'💰', color:'#f5a623', progress:74, workers:24, page:'finance' },
  { id:'asset', name:'Хөрөнгийн удирдлагын хэлтэс', icon:'🏛️', color:'#2dd4a0', progress:88, workers:19, page:'asset' },
  { id:'construction', name:'Барилга байгууламж, захиалагч', icon:'🏗️', color:'#e05c5c', progress:61, workers:35, page:'construction' },
  { id:'pm',  name:'Төслийн менежментийн хэлтэс', icon:'📋', color:'#2dd4a0', progress:80, workers:28, page:'pm' },
  { id:'land', name:'Газрын менежментийн хэлтэс', icon:'🗺️', color:'#f472b6', progress:76, workers:22, page:'land' },
];

// ─── THEME ───
let isLight = false;
function toggleTheme() {
  isLight = !isLight;
  document.documentElement.classList.toggle('light', isLight);
  document.getElementById('theme-icon').textContent = isLight ? '🌙' : '☀';
  document.getElementById('theme-label').textContent = isLight ? 'Харлаг' : 'Цайлган';
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
  // Destroy and reinit all charts
  Object.keys(chartsInit).forEach(id => { chartsInit[id] = false; });
  Object.values(Chart.instances || {}).forEach(c => { try { c.destroy(); } catch(e){} });
  Object.values(sparkCharts).forEach(c => { try { c.destroy(); } catch(e){} });
  Object.keys(sparkCharts).forEach(k => delete sparkCharts[k]);
  setTimeout(() => {
    initCharts(currentPage);
    chartsInit[currentPage] = true;
    if (currentPage === 'home') { initSparklines(); initGauges(); }
  }, 50);
}
(function() {
  const saved = localStorage.getItem('theme');
  if (saved === 'light') {
    isLight = true;
    document.documentElement.classList.add('light');
    document.getElementById('theme-icon').textContent = '🌙';
    document.getElementById('theme-label').textContent = 'Харлаг';
  }
})();

// ─── SIDEBAR COLLAPSE ───
let sidebarCollapsed = false;
function toggleSidebar() {
  sidebarCollapsed = !sidebarCollapsed;
  document.getElementById('sidebar').classList.toggle('collapsed', sidebarCollapsed);
  document.getElementById('main').classList.toggle('expanded', sidebarCollapsed);
  document.getElementById('collapse-btn').textContent = sidebarCollapsed ? '›' : '‹';
}

// ─── MOBILE SIDEBAR ───
function openMobileSidebar() {
  document.getElementById('sidebar').classList.add('mobile-open');
  document.getElementById('mobile-overlay').classList.add('open');
}
function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('mobile-open');
  document.getElementById('mobile-overlay').classList.remove('open');
}

// ─── NOTIFICATIONS ───
function toggleNotif() {
  document.getElementById('notif-panel').classList.toggle('open');
}
function clearNotifs() {
  document.getElementById('notif-list').innerHTML = '<div style="padding:20px 16px;text-align:center;font-size:12px;color:var(--text3);font-family:var(--mono);">Шинэ мэдэгдэл байхгүй</div>';
  document.getElementById('notif-count').style.display = 'none';
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.topbar-notif-wrap')) {
    document.getElementById('notif-panel').classList.remove('open');
  }
});

// ─── SEARCH ───
const searchPages = [
  { label: '⊞ Нийт тойм', id: 'home' },
  ...depts.map(d => ({ label: d.icon + ' ' + d.name, id: d.page })),
  { label: '⚙ Google Sheets тохиргоо', id: 'config' },
];
function handleSearch(val) {
  const q = val.trim().toLowerCase();
  const res = document.getElementById('search-results');
  if (!q) { res.classList.remove('open'); res.innerHTML = ''; return; }
  const matches = searchPages.filter(p => p.label.toLowerCase().includes(q));
  if (!matches.length) { res.innerHTML = '<div class="search-result-item" style="color:var(--text3);">Олдсонгүй</div>'; res.classList.add('open'); return; }
  res.innerHTML = matches.map(m => `<div class="search-result-item" onclick="goSearch('${m.id}')">${m.label}</div>`).join('');
  res.classList.add('open');
}
function goSearch(id) {
  const parentEl = document.getElementById('parent-' + id);
  if (parentEl) {
    if (!openGroups.has(id)) toggleGroup(id, id);
    else showPage(id, null);
  } else {
    const navEl = document.querySelector(`.nav-item[onclick*="'${id}'"]`);
    showPage(id, navEl);
  }
  document.getElementById('sidebar-search').value = '';
  document.getElementById('search-results').classList.remove('open');
}
function showSearchResults() {
  if (document.getElementById('sidebar-search').value.trim()) document.getElementById('search-results').classList.add('open');
}
function hideSearchResults() { document.getElementById('search-results').classList.remove('open'); }

// ─── CLOCK ───
function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2,'0');
  const m = String(now.getMinutes()).padStart(2,'0');
  const s = String(now.getSeconds()).padStart(2,'0');
  const el = document.getElementById('sidebar-clock');
  if (el) el.textContent = h + ':' + m + ':' + s;
}
function updateDate() {
  const now = new Date();
  const str = now.getFullYear() + '.' + String(now.getMonth()+1).padStart(2,'0') + '.' + String(now.getDate()).padStart(2,'0');
  const d1 = document.getElementById('topbar-date');
  const d2 = document.getElementById('sidebar-date');
  if (d1) d1.textContent = str;
  if (d2) d2.textContent = str;
}
updateDate();
updateClock();
setInterval(updateClock, 1000);

// ─── FILE UPLOAD STATE ───
const deptFiles = {};
let modalTargetDept = null;
let pendingFiles = [];

function formatSize(bytes) {
  if (bytes < 1024) return bytes + 'B';
  if (bytes < 1048576) return (bytes/1024).toFixed(1) + 'KB';
  return (bytes/1048576).toFixed(1) + 'MB';
}
function openUploadModal(deptId) {
  modalTargetDept = deptId || currentPage;
  const d = depts.find(x => x.id === modalTargetDept);
  document.getElementById('modal-dept-title').textContent = (d ? d.icon + ' ' + d.name : 'Файл') + ' — файл хавсаргах';
  document.getElementById('modal-dept-sub').textContent = 'Excel, CSV, PDF эсвэл Word файл оруулна уу';
  pendingFiles = [];
  renderPendingFiles();
  document.getElementById('upload-modal').classList.add('open');
}
function closeUploadModal() {
  document.getElementById('upload-modal').classList.remove('open');
  pendingFiles = [];
  document.getElementById('file-input').value = '';
}
function handleFileSelect(e) { addFiles(Array.from(e.target.files)); }
function handleDragOver(e) { e.preventDefault(); document.getElementById('drop-zone').classList.add('dragover'); }
function handleDragLeave() { document.getElementById('drop-zone').classList.remove('dragover'); }
function handleDrop(e) { e.preventDefault(); document.getElementById('drop-zone').classList.remove('dragover'); addFiles(Array.from(e.dataTransfer.files)); }
function addFiles(files) {
  files.forEach(f => { if (f.size <= 10*1024*1024) pendingFiles.push(f); });
  renderPendingFiles();
}
function removeFile(i) { pendingFiles.splice(i, 1); renderPendingFiles(); }
function renderPendingFiles() {
  const list = document.getElementById('file-list');
  const btn = document.getElementById('confirm-upload');
  if (!pendingFiles.length) { list.innerHTML=''; btn.disabled=true; return; }
  list.innerHTML = pendingFiles.map((f,i) => `<div class="file-item"><span class="file-item-name">📄 ${f.name}</span><span class="file-item-size">${formatSize(f.size)}</span><span class="file-item-remove" onclick="removeFile(${i})">×</span></div>`).join('');
  btn.disabled = false;
}
async function confirmUpload() {
  if (!modalTargetDept || !pendingFiles.length) return;
  const cfg = loadLiveConfig();
  const btn = document.getElementById('confirm-upload');
  if (!cfg.url || !cfg.key) {
    // Google Sheets тохиргоогүй бол хуучин аргаар санах ойд хадгал
    if (!deptFiles[modalTargetDept]) deptFiles[modalTargetDept] = [];
    pendingFiles.forEach(f => deptFiles[modalTargetDept].push({ name: f.name, size: f.size }));
    updateNavFileDots();
    updateFileStatusInConfig();
    closeUploadModal();
    return;
  }
  // Drive руу байршуулах
  const CHUNK = 200 * 1024; // 200KB chunk
  if (btn) { btn.disabled = true; btn.textContent = 'Байршуулж байна…'; }
  const statusEl = document.createElement('div');
  statusEl.style.cssText = 'margin-top:8px;font-size:12px;color:var(--text2);';
  document.getElementById('file-list').after(statusEl);
  for (const file of pendingFiles) {
    const buf = await new Promise((res, rej) => { const r = new FileReader(); r.onload = e => res(e.target.result); r.onerror = rej; r.readAsArrayBuffer(file); });
    const totalChunks = Math.ceil(buf.byteLength / CHUNK);
    statusEl.textContent = `⏳ ${file.name} байршуулж байна…`;
    let initD;
    try {
      const r = await fetch(cfg.url, { method: 'POST', mode: 'cors', redirect: 'follow', body: JSON.stringify({ key: cfg.key, action: 'initUpload', name: file.name, mimeType: file.type || 'application/octet-stream', totalChunks, dept: modalTargetDept }) });
      initD = await r.json();
    } catch(e) { statusEl.textContent = `❌ Сүлжээний алдаа: ${e.message}`; continue; }
    if (!initD.ok) { statusEl.textContent = `❌ ${initD.error || '?'}`; continue; }
    let failed = false;
    for (let ci = 0; ci < totalChunks; ci++) {
      const slice = buf.slice(ci * CHUNK, Math.min((ci + 1) * CHUNK, buf.byteLength));
      const b64 = btoa(String.fromCharCode(...new Uint8Array(slice)));
      statusEl.textContent = `⬆️ ${file.name} — ${ci + 1}/${totalChunks}`;
      let cd;
      try {
        const r = await fetch(cfg.url, { method: 'POST', mode: 'cors', redirect: 'follow', body: JSON.stringify({ key: cfg.key, action: 'uploadChunk', uploadId: initD.uploadId, chunkIndex: ci, data: b64 }) });
        cd = await r.json();
      } catch(e) { statusEl.textContent = `❌ Хэсэг ${ci + 1} алдаа`; failed = true; break; }
      if (!cd.ok) { statusEl.textContent = `❌ ${cd.error || '?'}`; failed = true; break; }
      if (cd.done) {
        if (!deptFiles[modalTargetDept]) deptFiles[modalTargetDept] = [];
        deptFiles[modalTargetDept].push({ id: cd.id, name: file.name, size: file.size, url: cd.url, embedUrl: cd.embedUrl });
        statusEl.textContent = `✅ ${file.name} амжилттай байршлаа`;
        break;
      }
    }
    if (failed) continue;
  }
  updateNavFileDots();
  updateFileStatusInConfig();
  if (btn) { btn.disabled = false; btn.textContent = 'Хавсаргах'; }
  setTimeout(() => { statusEl.remove(); closeUploadModal(); }, 1500);
}

async function loadDeptFilesFromDrive(deptId) {
  const cfg = loadLiveConfig();
  if (!cfg.url || !cfg.key) return;
  try {
    const r = await fetch(`${cfg.url}?key=${encodeURIComponent(cfg.key)}&section=dept_files&dept=${deptId}`, { method: 'GET', redirect: 'follow', mode: 'cors' });
    const data = await r.json();
    if (data.ok && data.files && data.files.length) {
      deptFiles[deptId] = data.files.map(f => ({ id: f.id, name: f.name, size: f.size, url: f.url, embedUrl: f.embedUrl }));
      updateNavFileDots();
      updateFileStatusInConfig();
    }
  } catch {}
}
function updateNavFileDots() {
  depts.forEach(d => {
    const dot = document.getElementById('nav-dot-' + d.id);
    if (dot) dot.style.display = (deptFiles[d.id] && deptFiles[d.id].length) ? 'inline-block' : 'none';
  });
}
function updateFileStatusInConfig() {
  depts.forEach(d => {
    const el = document.getElementById('cfg-file-' + d.id);
    if (!el) return;
    const files = deptFiles[d.id] || [];
    if (files.length) {
      el.innerHTML = files.map((f,i) => `<div class="dept-file-name" style="margin-bottom:3px;">${f.name} <span class="dept-file-clear" onclick="removeDepFile('${d.id}',${i})">×</span></div>`).join('');
    } else {
      el.innerHTML = '<span class="dept-file-status dept-file-unset">— Файл хавсаргаагүй</span>';
    }
  });
}
function removeDepFile(deptId, idx) {
  if (deptFiles[deptId]) { deptFiles[deptId].splice(idx, 1); if (!deptFiles[deptId].length) delete deptFiles[deptId]; }
  updateNavFileDots();
  updateFileStatusInConfig();
}

// ─── SHEETS CONFIG ───
function loadConfig() {
  try { return JSON.parse(localStorage.getItem('sheets_config') || '{}'); } catch { return {}; }
}
function saveConfig() {
  const cfg = {};
  depts.forEach(d => { const inp = document.getElementById('input-' + d.id); if (inp) cfg[d.id] = inp.value.trim(); });
  localStorage.setItem('sheets_config', JSON.stringify(cfg));
  updateConfigStatuses(cfg);
  document.getElementById('save-msg').style.display = 'inline';
  setTimeout(() => document.getElementById('save-msg').style.display = 'none', 2500);
}
function updateConfigStatuses(cfg) {
  depts.forEach(d => {
    const st = document.getElementById('status-' + d.id);
    const lb = document.getElementById('linkbtn-' + d.id);
    if (!st) return;
    const url = cfg[d.id] || '';
    if (url) {
      st.innerHTML = '<span class="config-status status-set">✓ Тохируулсан</span>';
      if (lb) { lb.href = url; lb.style.display = 'inline-flex'; }
    } else {
      st.innerHTML = '<span class="config-status status-unset">— Тохируулаагүй</span>';
      if (lb) lb.style.display = 'none';
    }
  });
}

// ─── CONFIG TABLE ───
const tbody = document.getElementById('config-tbody');
if (tbody) {
  depts.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><div class="dept-name-cell"><span>${d.icon}</span><span>${d.name}</span></div></td>
      <td><input class="config-input" id="input-${d.id}" type="url" placeholder="https://docs.google.com/spreadsheets/d/..." /></td>
      <td id="status-${d.id}"></td>
      <td id="cfg-file-${d.id}"><span class="dept-file-status dept-file-unset">— Файл хавсаргаагүй</span></td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="dept-upload-btn" onclick="openUploadModal('${d.id}')">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            Файл
          </button>
          <a class="config-link-btn" id="linkbtn-${d.id}" href="#" target="_blank" style="display:none;">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            Sheets
          </a>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
  const initCfg = loadConfig();
  depts.forEach(d => {
    const inp = document.getElementById('input-' + d.id);
    if (inp && initCfg[d.id]) inp.value = initCfg[d.id];
  });
  updateConfigStatuses(initCfg);
}

// ═══════════════════════════════════════════════════════════════════
//  ── LIVE DATA SYNC (Google Apps Script backend) ──
// ═══════════════════════════════════════════════════════════════════

const LIVE_CONFIG_KEY = 'live_sync_config_v1';
const LIVE_DATA_CACHE_KEY = 'live_sync_cache_v1';
let liveAutoRefreshTimer = null;
let liveData = null;

const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycby_o-etf1tpVhhksB9qX9EHm4s9iS4LvRe7VyOxo2Hfpa0yOxE5tJttClV3LOGqxzeDlQ/exec';
const DEFAULT_API_KEY = 'YOUR_API_KEY_HERE';

function loadLiveConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(LIVE_CONFIG_KEY) || '{}');
    return {
      url:     saved.url     || DEFAULT_API_URL,
      key:     saved.key     || DEFAULT_API_KEY,
      refresh: saved.refresh || 0,
    };
  } catch { return { url: DEFAULT_API_URL, key: DEFAULT_API_KEY, refresh: 0 }; }
}

function saveLiveConfig() {
  const url = document.getElementById('live-api-url').value.trim();
  const key = document.getElementById('live-api-key').value.trim();
  const refresh = parseInt(document.getElementById('live-auto-refresh').value, 10) || 0;
  if (!url) { liveSetStatus('⚠️ URL оруулна уу', 'warn'); return; }
  if (!key) { liveSetStatus('⚠️ API key оруулна уу', 'warn'); return; }
  const cfg = { url, key, refresh };
  localStorage.setItem(LIVE_CONFIG_KEY, JSON.stringify(cfg));
  liveSetStatus('✓ Хадгалагдлаа. Холболт шалгах товчийг дарж туршина уу.', 'ok');
  setupAutoRefresh();
}

function clearLiveData() {
  if (!confirm('Live data тохиргоо, кэшийг бүгдийг цэвэрлэх үү?')) return;
  localStorage.removeItem(LIVE_CONFIG_KEY);
  localStorage.removeItem(LIVE_DATA_CACHE_KEY);
  document.getElementById('live-api-url').value = '';
  document.getElementById('live-api-key').value = '';
  document.getElementById('live-auto-refresh').value = '300';
  if (liveAutoRefreshTimer) { clearInterval(liveAutoRefreshTimer); liveAutoRefreshTimer = null; }
  liveData = null;
  liveSetStatus('🗑️ Цэвэрлэгдлээ', 'info');
}

function liveSetStatus(msg, kind) {
  const box = document.getElementById('live-status');
  const line = document.getElementById('live-status-line');
  if (!box || !line) return;
  box.style.display = 'block';
  const colors = { ok: 'var(--accent2)', warn: 'var(--accent3)', err: 'var(--accent4)', info: 'var(--accent)' };
  line.style.color = colors[kind] || 'var(--text2)';
  line.textContent = msg;
}

async function testLiveConnection() {
  const cfg = loadLiveConfig();
  if (!cfg.url || !cfg.key) { liveSetStatus('⚠️ Эхлээд URL болон key-г хадгалах хэрэгтэй', 'warn'); return; }
  liveSetStatus('⏳ Холбогдож байна...', 'info');
  try {
    const res = await fetch(`${cfg.url}?key=${encodeURIComponent(cfg.key)}&section=home`, {
      method: 'GET',
      redirect: 'follow',
      mode: 'cors'
    });
    if (!res.ok && res.status !== 0) {
      throw new Error('HTTP ' + res.status);
    }
    const data = await res.json();
    if (data.ok) {
      const kpiCount = Object.keys(data.home?.kpis || {}).length;
      liveSetStatus(`✅ Амжилттай холбогдлоо! Home section дээр ${kpiCount} KPI олдлоо.`, 'ok');
    } else {
      liveSetStatus('❌ Алдаа: ' + (data.error || 'Unknown'), 'err');
    }
  } catch (e) {
    liveSetStatus(`❌ Холбогдож чадсангүй: ${e.message}. Доорх зүйлсийг шалгана уу:\n• Apps Script Deploy хийсэн эсэх\n• "Who has access: Anyone" тохиргоо\n• URL бүтэн (/exec-ээр төгссөн) эсэх`, 'err');
  }
}

async function fetchLiveData(forceRefresh = false) {
  const cfg = loadLiveConfig();
  if (!cfg.url || !cfg.key) {
    liveSetStatus('⚠️ URL болон API key тохируулаагүй байна', 'warn');
    return null;
  }
  liveSetStatus('⏳ Өгөгдөл татаж байна...', 'info');
  try {
    const refreshParam = forceRefresh ? '&refresh=1' : '';
    const res = await fetch(`${cfg.url}?key=${encodeURIComponent(cfg.key)}&section=all${refreshParam}`, {
      method: 'GET',
      redirect: 'follow',
      mode: 'cors'
    });
    if (!res.ok && res.status !== 0) {
      throw new Error('HTTP ' + res.status);
    }
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Unknown');
    liveData = data;
    localStorage.setItem(LIVE_DATA_CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
    applyLiveData(data);
    const sections = Object.keys(data).filter(k => k !== 'ok' && k !== 'updatedAt');
    const line = document.getElementById('live-status-sections');
    if (line) line.textContent = 'Шинэчлэгдсэн: ' + sections.join(', ');
    liveSetStatus('✅ Амжилттай татлаа — ' + new Date(data.updatedAt).toLocaleString('mn-MN'), 'ok');
    return data;
  } catch (e) {
    liveSetStatus('❌ Алдаа: ' + e.message, 'err');
    return null;
  }
}

function setupAutoRefresh() {
  const cfg = loadLiveConfig();
  if (liveAutoRefreshTimer) { clearInterval(liveAutoRefreshTimer); liveAutoRefreshTimer = null; }
  if (cfg.refresh && cfg.refresh > 0) {
    liveAutoRefreshTimer = setInterval(() => fetchLiveData(false), cfg.refresh * 1000);
  }
}

// ─── APPLY LIVE DATA to DOM and CHARTS ───
function applyLiveData(data) {
  if (!data) return;

  // 1. Home KPI strip
  if (data.home?.kpis) {
    const k = data.home.kpis;
    setTextBySelector('#kpi-strip .kpi-val', 0, fmtNum(k.totalEmployees));
    setTextBySelector('#kpi-strip .kpi-val', 1, '₮' + fmtNum(k.budget) + 'Т');
    setTextBySelector('#kpi-strip .kpi-val', 2, fmtNum(k.projects));
    setTextBySelector('#kpi-strip .kpi-val', 3, fmtNum(k.performance) + '%');
  }

  // 2. Dept overview cards, progress rows, gauge cards from live dept array
  if (Array.isArray(data.home?.depts)) {
    data.home.depts.forEach(ld => {
      const deptId = ld.id || ld.key;  // Code.gs returns 'key', future-proof for 'id'
      if (!deptId) return;
      const workers = ld.employees ?? ld.workers ?? null;
      const progress = ld.progress ?? null;

      // Overview card
      const ovCard = document.querySelector(`#dept-ov-grid [data-dept-id="${deptId}"]`);
      if (ovCard) {
        if (workers !== null) {
          const ws = ovCard.querySelector('.dept-ov-workers');
          if (ws) ws.textContent = workers + ' ажилтан';
        }
        if (progress !== null) {
          const stat = ovCard.querySelector('.dept-ov-stat');
          if (stat) stat.textContent = progress + '% гүйцэтгэл';
          const fill = ovCard.querySelector('.dept-ov-fill');
          if (fill) fill.style.width = progress + '%';
        }
      }

      // Progress row
      const progRow = document.querySelector(`#dept-progress-rows [data-dept-id="${deptId}"]`);
      if (progRow && progress !== null) {
        const val = progRow.querySelector('.progress-val');
        if (val) val.textContent = progress + '%';
        const fill = progRow.querySelector('.progress-fill');
        if (fill) fill.style.width = progress + '%';
      }

      // Gauge card
      const gaugeCard = document.querySelector(`#gauge-grid [data-dept-id="${deptId}"]`);
      if (gaugeCard) {
        if (workers !== null) {
          const sub = gaugeCard.querySelector('.gauge-sub');
          if (sub) sub.textContent = workers + ' ажилтан';
        }
        if (progress !== null) {
          const gval = gaugeCard.querySelector('.gauge-val');
          if (gval) gval.textContent = progress + '%';
          const canvas = document.getElementById('gauge-' + deptId);
          if (canvas) {
            const chart = Chart.getChart(canvas);
            if (chart) {
              chart.data.datasets[0].data = [progress, 100 - progress];
              chart.update('none');
            }
          }
        }
      }
    });
  }

  // 3. Generic KPI mapping for every section
  //    Selector:  [data-live="section.key"]  → content injection
  applyDataAttributes(data);

  // 4. Tables: elements with [data-live-table="section.subkey"]
  applyLiveTables(data);

  // 5. Re-render charts on current page (clean re-init)
  rebuildCharts(currentPage);

  // 6. Update timestamp in topbar
  const ts = document.getElementById('live-last-update');
  if (ts) {
    ts.style.display = 'inline-flex';
    ts.textContent = '🔄 ' + new Date(data.updatedAt).toLocaleTimeString('mn-MN');
  }
}

// Traverse all [data-live="section.path"] elements and fill with value
function applyDataAttributes(data) {
  document.querySelectorAll('[data-live]').forEach(el => {
    const path = el.getAttribute('data-live');
    const value = getPath(data, path);
    if (value !== undefined && value !== null && value !== '') {
      const fmt = el.getAttribute('data-fmt') || '';
      el.textContent = applyFormat(value, fmt);
    }
  });
  // [data-live-progress] — updates progress-inline bar width + span text
  document.querySelectorAll('[data-live-progress]').forEach(el => {
    const path = el.getAttribute('data-live-progress');
    const value = getPath(data, path);
    if (value !== undefined && value !== null && value !== '') {
      const n = parseFloat(value) || 0;
      const fill = el.querySelector('.progress-inline-fill');
      const span = el.querySelector('.progress-inline-val');
      if (fill) fill.style.width = Math.min(100, n) + '%';
      if (span) span.textContent = n + '%';
    }
  });
}

function applyLiveTables(data) {
  document.querySelectorAll('[data-live-table]').forEach(tbl => {
    const path = tbl.getAttribute('data-live-table');
    const rows = getPath(data, path);
    if (!Array.isArray(rows) || rows.length === 0) return;
    const tbody = tbl.querySelector('tbody');
    if (!tbody) return;
    const cols = (tbl.getAttribute('data-live-cols') || '').split(',').map(s => s.trim()).filter(Boolean);
    if (cols.length === 0) return;
    tbody.innerHTML = '';
    rows.forEach(row => {
      const tr = document.createElement('tr');
      cols.forEach(col => {
        const td = document.createElement('td');
        const v = row[col];
        td.textContent = (v === undefined || v === null) ? '' : String(v);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  });
}

// Helper: dot-path getter
function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function fmtNum(n) {
  if (n == null || n === '') return '—';
  if (typeof n === 'number') return n.toLocaleString('mn-MN');
  return String(n);
}

function applyFormat(value, fmt) {
  if (fmt === 'currency') return '₮' + fmtNum(value);
  if (fmt === 'currency_m') return '₮' + fmtNum(value) + 'M';
  if (fmt === 'currency_b') return '₮' + fmtNum(value) + 'Т';
  if (fmt === 'percent') return fmtNum(value) + '%';
  if (fmt === 'num') return fmtNum(value);
  return String(value);
}

function setTextBySelector(rootSel, idx, text) {
  const all = document.querySelectorAll(rootSel);
  if (all[idx]) all[idx].textContent = text;
}

// Rebuild chart instances on a given page using liveData overrides when available
function rebuildCharts(pageId) {
  if (!liveData || !pageId) return;
  // Destroy chart instances whose canvas lives on this page
  const page = document.getElementById('page-' + pageId);
  if (!page) return;
  page.querySelectorAll('canvas').forEach(c => {
    try {
      const existing = Chart.getChart(c);
      if (existing) existing.destroy();
    } catch(e) {}
  });
  chartsInit[pageId] = false;
  // Patch chart datasets from liveData before re-init
  patchChartOverrides(pageId);
  initCharts(pageId);
  chartsInit[pageId] = true;
}

// Patch hardcoded chart data with liveData values (if present)
function patchChartOverrides(pageId) {
  if (!liveData) return;
  window.__liveCharts = window.__liveCharts || {};
  const section = liveData[pageId];
  if (!section?.charts) return;
  const ch = section.charts;
  if (Array.isArray(ch) && ch.length > 0) {
    // Flat row format from sheet: {chart, dataset, q1, q2, q3, q4, ...}
    const metaKeys = new Set(['chart', 'dataset']);
    const periodKeys = Object.keys(ch[0]).filter(k => !metaKeys.has(k));
    const groups = {};
    ch.forEach(row => {
      const cname = String(row.chart || row.chartKey || row.name || '').trim();
      if (!cname) return;
      if (!groups[cname]) groups[cname] = { labels: periodKeys, datasets: [] };
      groups[cname].datasets.push({
        label: String(row.dataset || row.label || ''),
        data: periodKeys.map(k => parseFloat(row[k]) || 0)
      });
    });
    Object.entries(groups).forEach(([name, spec]) => {
      window.__liveCharts[pageId + '.' + name] = spec;
    });
  } else if (ch && typeof ch === 'object' && !Array.isArray(ch)) {
    Object.entries(ch).forEach(([name, spec]) => {
      window.__liveCharts[pageId + '.' + name] = spec;
    });
  }
}

// ─── Load config and data on boot ───
(function initLiveSync() {
  const cfg = loadLiveConfig();
  const urlEl = document.getElementById('live-api-url');
  const keyEl = document.getElementById('live-api-key');
  const refEl = document.getElementById('live-auto-refresh');
  if (urlEl && cfg.url) urlEl.value = cfg.url;
  if (keyEl && cfg.key) keyEl.value = cfg.key;
  if (refEl && cfg.refresh !== undefined) refEl.value = String(cfg.refresh);

  // Load cached data immediately so UI isn't empty during fetch
  try {
    const cached = JSON.parse(localStorage.getItem(LIVE_DATA_CACHE_KEY) || 'null');
    if (cached?.data) {
      liveData = cached.data;
      setTimeout(() => applyLiveData(cached.data), 200);
    }
  } catch {}

  // Kick off fetch if configured
  if (cfg.url && cfg.key) {
    setTimeout(() => fetchLiveData(false), 1000);
    setupAutoRefresh();
  }
  // Load locally-saved records into tables
  setTimeout(loadAllLocalRecords, 400);
  // Apply locally-saved KPI overrides
  setTimeout(loadAllKPIOverrides, 500);
})();

// ─── HOME: DEPT OVERVIEW CARDS ───
const ovGrid = document.getElementById('dept-ov-grid');
if (ovGrid) {
  depts.forEach(d => {
    const card = document.createElement('div');
    card.className = 'dept-ov-card';
    card.dataset.deptId = d.id;
    card.innerHTML = `
      <div class="dept-ov-top">
        <span class="dept-ov-icon">${d.icon}</span>
        <span class="dept-ov-workers" style="font-size:10px;font-family:var(--mono);color:var(--text3);">${d.workers} ажилтан</span>
      </div>
      <div class="dept-ov-name">${d.name}</div>
      <div class="dept-ov-stat">${d.progress}% гүйцэтгэл</div>
      <div class="dept-ov-progress"><div class="dept-ov-fill" style="width:0%;background:${d.color};"></div></div>
    `;
    card.onclick = () => {
      if (!openGroups.has(d.page)) toggleGroup(d.page, d.page);
      else showPage(d.page, null);
    };
    ovGrid.appendChild(card);
    setTimeout(() => { card.querySelector('.dept-ov-fill').style.width = d.progress + '%'; }, 150);
  });
}

// ─── HOME: PROGRESS ROWS ───
const progRows = document.getElementById('dept-progress-rows');
if (progRows) {
  depts.forEach(d => {
    const row = document.createElement('div');
    row.className = 'progress-row';
    row.dataset.deptId = d.id;
    row.innerHTML = `
      <div class="progress-label">${d.icon} ${d.name.split(',')[0].split('байгууламж')[0]}</div>
      <div class="progress-track"><div class="progress-fill" style="width:0%;background:${d.color};"></div></div>
      <div class="progress-val">${d.progress}%</div>
    `;
    progRows.appendChild(row);
    setTimeout(() => { row.querySelector('.progress-fill').style.width = d.progress + '%'; }, 250);
  });
}

// ─── HOME: GAUGE CARDS ───
const gaugeGrid = document.getElementById('gauge-grid');
if (gaugeGrid) {
  depts.forEach(d => {
    const card = document.createElement('div');
    card.className = 'gauge-card';
    card.dataset.deptId = d.id;
    card.innerHTML = `
      <div class="gauge-ring-wrap">
        <canvas id="gauge-${d.id}"></canvas>
        <div class="gauge-val">${d.progress}%</div>
      </div>
      <div class="gauge-label">${d.icon} ${d.name.split('хэлтэс')[0].split(',')[0].trim()}</div>
      <div class="gauge-sub">${d.workers} ажилтан</div>
    `;
    gaugeGrid.appendChild(card);
  });
}

// ─── NAVIGATION ───
let currentPage = 'home';
const titles = {
  home:'Нийт тойм', hr:'Хүний нөөцийн хэлтэс', legal:'Хуулийн хэлтэс',
  it:'Мэдээлэл, технологийн хэлтэс', finance:'Санхүүгийн хэлтэс',
  asset:'Хөрөнгийн удирдлагын хэлтэс', construction:'Барилга байгууламж',
  pm:'Төслийн менежментийн хэлтэс', land:'Газрын менежментийн хэлтэс',
  config:'Google Sheets тохиргоо',
};

// ─── Page id ↔ html файлын нэр ───
const PAGE_FILE = {
  home: 'dashboard.html',
  hr: 'hr.html',
  legal: 'legal.html',
  it: 'it.html',
  finance: 'finance.html',
  asset: 'asset.html',
  construction: 'construction.html',
  pm: 'pm.html',
  land: 'land.html',
  config: 'settings.html',
};

function showPage(id, el) {
  // Хэрэв яг энэ хуудас дээр байвал, page-ийг дотроо active болгоно (single-file горимд хуучнаар ажиллах)
  const current = window.PAGE_ID;
  if (current === id) {
    const pg = document.getElementById('page-' + id);
    if (pg) {
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      pg.classList.add('active');
    }
    currentPage = id;
    if (!chartsInit[id]) { initCharts(id); chartsInit[id] = true; }
    if (window.innerWidth <= 960) closeMobileSidebar();
    return;
  }
  // Өөр файл руу шилжих
  const target = PAGE_FILE[id];
  if (target) window.location.href = target;
}

// ─── SUBMENU / GROUP LOGIC ───
const openGroups = new Set();

function toggleGroup(groupId, pageId) {
  const submenu = document.getElementById('submenu-' + groupId);
  const parent = document.getElementById('parent-' + groupId);
  const sidebar = document.getElementById('sidebar');
  if (!submenu || !parent) return;

  if (sidebar.classList.contains('collapsed')) {
    showPage(pageId, parent);
    return;
  }

  // Хэрэв яг тухайн хуудас дээр биш бол, шууд очно
  if (window.PAGE_ID !== pageId) {
    showPage(pageId, parent);
    return;
  }

  const isOpen = openGroups.has(groupId);
  if (isOpen) {
    submenu.classList.remove('open');
    parent.classList.remove('open');
    openGroups.delete(groupId);
  } else {
    submenu.classList.add('open');
    parent.classList.add('open');
    openGroups.add(groupId);
  }
}

function showSubPage(pageId, subId, el, groupId) {
  // Өөр хуудас дээр байвал, эхлээд тухайн хуудас руу hash-аар шилжих
  if (window.PAGE_ID !== pageId) {
    const target = PAGE_FILE[pageId];
    if (target) window.location.href = target + '#' + subId;
    return;
  }

  // Active sub-item
  const submenu = document.getElementById('submenu-' + pageId);
  if (submenu) {
    submenu.querySelectorAll('.sub-item').forEach(s => s.classList.remove('active'));
  }
  if (el) el.classList.add('active');

  // parent highlight
  document.querySelectorAll('.nav-item-parent').forEach(p => p.classList.remove('has-active'));
  const parent = document.getElementById('parent-' + pageId);
  if (parent) parent.classList.add('has-active');

  // Sub-tabs + sub-pages
  const page = document.getElementById('page-' + pageId);
  if (page) {
    page.querySelectorAll('.sub-tab').forEach(t => {
      const onclick = t.getAttribute('onclick') || '';
      t.classList.remove('active');
      if (onclick.includes("'" + subId + "'")) t.classList.add('active');
    });
    page.querySelectorAll('.sub-page').forEach(p => p.classList.remove('active'));
    const sp = document.getElementById('subp-' + subId);
    if (sp) sp.classList.add('active');
  }

  const subLabel = el && el.querySelector('span:nth-child(2)') ? el.querySelector('span:nth-child(2)').textContent.trim() : subId;
  const crumb = document.getElementById('topbar-crumb');
  if (crumb) crumb.textContent = pageId + ' / ' + subLabel.toLowerCase();
}


const chartsInit = {};
const sparkCharts = {};
const Q = ['I улирал','II улирал','III улирал','IV улирал'];

function getChartColors() {
  return isLight
    ? { grid: 'rgba(0,0,0,0.04)', tick: '#8a90a4', pieBorder: '#f0f2f5', pieLegend: '#4a5068', tooltipBg: 'rgba(255,255,255,0.98)', tooltipTitle: '#0f1118', tooltipBody: '#4a5068', tooltipBorder: 'rgba(0,0,0,0.1)' }
    : { grid: 'rgba(255,255,255,0.035)', tick: '#454c60', pieBorder: '#080a10', pieLegend: '#7e869c', tooltipBg: 'rgba(14,17,24,0.97)', tooltipTitle: '#eaecf4', tooltipBody: '#7e869c', tooltipBorder: 'rgba(255,255,255,0.08)' };
}

const baseOpts = () => {
  const c = getChartColors();
  return {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: c.tooltipBg,
        titleColor: c.tooltipTitle,
        bodyColor: c.tooltipBody,
        borderColor: c.tooltipBorder,
        borderWidth: 1,
        padding: 12,
        cornerRadius: 10,
        displayColors: true,
        boxPadding: 4,
      }
    },
    scales: {
      x: {
        grid: { color: c.grid, drawBorder: false },
        ticks: { color: c.tick, font: { size: 11, family: "'IBM Plex Mono'" } },
        border: { display: false }
      },
      y: {
        grid: { color: c.grid, drawBorder: false },
        ticks: { color: c.tick, font: { size: 11, family: "'IBM Plex Mono'" } },
        border: { display: false }
      }
    },
    animation: { duration: 700, easing: 'easeOutQuart' }
  };
};

function bar(id, labels, datasets) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: datasets.map(d => ({ ...d, borderRadius: 6, borderWidth: 0 })) },
    options: baseOpts()
  });
}
function line(id, labels, datasets) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: datasets.map(d => ({ ...d, tension: 0.42, pointRadius: 4, pointHoverRadius: 7, pointBackgroundColor: d.borderColor, fill: false })) },
    options: baseOpts()
  });
}

// ─── Pie / Doughnut helper ───
function pie(id, labels, data, colors, type='doughnut') {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  const c = getChartColors();
  new Chart(ctx, {
    type,
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.map(cl => cl + 'cc'),
        borderColor: c.pieBorder,
        borderWidth: 2
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: c.pieLegend, font: { size: 10, family: "'IBM Plex Mono'" }, boxWidth: 10, padding: 6 } },
        tooltip: { backgroundColor: c.tooltipBg, titleColor: c.tooltipTitle, bodyColor: c.tooltipBody, borderColor: c.tooltipBorder, borderWidth: 1, cornerRadius: 10 }
      },
      animation: { animateRotate: true, duration: 800 },
      cutout: type === 'doughnut' ? '55%' : 0
    }
  });
}

// ─── Stacked bar helper ───
function stackedBar(id, labels, datasets) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  const c = getChartColors();
  const opts = baseOpts();
  opts.scales.x.stacked = true;
  opts.scales.y.stacked = true;
  new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: datasets.map(d => ({ ...d, borderRadius: 4, borderWidth: 0 })) },
    options: opts
  });
}

// ─── Radar helper ───
function radar(id, labels, datasets) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  const c = getChartColors();
  new Chart(ctx, {
    type: 'radar',
    data: {
      labels,
      datasets: datasets.map(d => ({ ...d, pointRadius: 3, pointBackgroundColor: d.borderColor, fill: true }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: c.pieLegend, font: { size: 10, family: "'IBM Plex Mono'" } } },
        tooltip: { backgroundColor: c.tooltipBg, titleColor: c.tooltipTitle, bodyColor: c.tooltipBody, borderColor: c.tooltipBorder, borderWidth: 1, cornerRadius: 10 }
      },
      scales: {
        r: {
          beginAtZero: true, max: 100,
          grid: { color: c.gridColor },
          angleLines: { color: c.gridColor },
          pointLabels: { color: c.tickColor, font: { size: 10, family: "'IBM Plex Mono'" } },
          ticks: { display: false }
        }
      }
    }
  });
}

// ─── Scatter/Bubble risk matrix ───
function bubbleChart(id, datasets) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  const c = getChartColors();
  new Chart(ctx, {
    type: 'bubble',
    data: { datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: c.pieLegend, font: { size: 10, family: "'IBM Plex Mono'" } } },
        tooltip: {
          backgroundColor: c.tooltipBg, titleColor: c.tooltipTitle, bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder, borderWidth: 1, cornerRadius: 10,
          callbacks: { label: (ctx) => ctx.raw.label || '' }
        }
      },
      scales: {
        x: { title: { display: true, text: 'Магадлал', color: c.tickColor, font: { size: 10, family: "'IBM Plex Mono'" } }, min: 0, max: 10, grid: { color: c.gridColor }, ticks: { color: c.tickColor, font: { size: 10, family: "'IBM Plex Mono'" } } },
        y: { title: { display: true, text: 'Нөлөөлөл', color: c.tickColor, font: { size: 10, family: "'IBM Plex Mono'" } }, min: 0, max: 10, grid: { color: c.gridColor }, ticks: { color: c.tickColor, font: { size: 10, family: "'IBM Plex Mono'" } } }
      }
    }
  });
}

// Sparkline
function spark(id, data, color) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  if (sparkCharts[id]) { try { sparkCharts[id].destroy(); } catch(e){} }
  sparkCharts[id] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map((_,i) => i),
      datasets: [{ data, borderColor: color, backgroundColor: color + '15', fill: true, tension: 0.4, pointRadius: 0, borderWidth: 1.8 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
      animation: { duration: 800, easing: 'easeOutQuart' }
    }
  });
}

// Gauge ring
function gauge(id, val, color) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [val, 100 - val],
        backgroundColor: [color, isLight ? '#eaecf2' : '#1a1e2a'],
        borderWidth: 0,
        circumference: 270,
        rotation: 225,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      cutout: '74%',
      animation: { animateRotate: true, duration: 900, easing: 'easeOutBack' }
    }
  });
}

function initSparklines() {
  spark('spark-employee', [220, 228, 235, 239, 242, 247], '#4f8ef7');
  spark('spark-budget', [3.8, 3.9, 4.0, 4.1, 4.1, 4.2], '#2dd4a0');
  spark('spark-projects', [24, 27, 29, 31, 33, 34], '#f5a623');
  spark('spark-perf', [72, 74, 75, 76, 77, 78], '#a78bfa');
}

function initGauges() {
  depts.forEach(d => {
    gauge('gauge-' + d.id, d.progress, d.color);
  });
}

function initCharts(id) {
  const MONTHS = ['1-р','2-р','3-р','4-р','5-р','6-р','7-р','8-р','9-р','10-р','11-р','12-р'];

  // Helper to grab live chart override or fallback to defaults
  function chartData(key, fallbackLabels, fallbackDatasets) {
    const override = window.__liveCharts?.[id + '.' + key];
    if (override?.labels && override.datasets) {
      const out = { labels: override.labels, datasets: [] };
      for (let i = 0; i < override.datasets.length; i++) {
        const src = override.datasets[i];
        const fb = fallbackDatasets[i] || {};
        out.datasets.push({ ...fb, label: src.label || fb.label, data: src.data });
      }
      return out;
    }
    return { labels: fallbackLabels, datasets: fallbackDatasets };
  }
  // Helper for distribution charts (pie/bar with per-label values stored as dist rows)
  function distribData(key, fbLabels, fbData) {
    const ov = window.__liveCharts?.[id + '.' + key];
    if (ov?.datasets?.length) {
      return { labels: ov.datasets.map(d => d.label), data: ov.datasets.map(d => d.data[0] || 0) };
    }
    return { labels: fbLabels, data: fbData };
  }
  if (id === 'home') {
    const pieCtx = document.getElementById('home-pie');
    if (pieCtx) {
      const c = getChartColors();
      new Chart(pieCtx, {
        type: 'doughnut',
        data: {
          labels: depts.map(d => d.icon + ' ' + d.name.split(',')[0].split('байгууламж')[0].trim()),
          datasets: [{ data: [222, 55, 98, 140, 117, 95, 170, 68], backgroundColor: depts.map(d => d.color + 'cc'), borderColor: c.pieBorder, borderWidth: 3 }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { color: c.pieLegend, font: { size: 10, family: "'IBM Plex Mono'" }, boxWidth: 10, padding: 8 } },
            tooltip: { backgroundColor: c.tooltipBg, titleColor: c.tooltipTitle, bodyColor: c.tooltipBody, borderColor: c.tooltipBorder, borderWidth: 1, cornerRadius: 10 }
          },
          animation: { animateRotate: true, duration: 800 }
        }
      });
    }
    line('home-line', Q, [{ label: 'Гүйцэтгэл %', data: [72, 75, 76, 78], borderColor: '#4f8ef7', backgroundColor: '#4f8ef720' }]);
  }

  if (id === 'hr') {
    const hrMove = chartData('movement', Q, [
      { label: 'Ажилд орсон', data: [3,5,6,8], backgroundColor: '#2dd4a0bb' },
      { label: 'Чөлөөлөгдсөн', data: [1,2,1,2], backgroundColor: '#e05c5cbb' }
    ]);
    bar('hr-bar', hrMove.labels, hrMove.datasets);

    const hrPay = chartData('payroll', Q, [
      { label: 'Цалингийн зардал', data: [210,215,218,222], borderColor: '#4f8ef7', backgroundColor: '#4f8ef720' }
    ]);
    line('hr-line', hrPay.labels, hrPay.datasets);
    const dd = distribData('deptDist',
      ['ХН','Хуулийн','МТ','Санхүү','Хөрөнгө','Барилга','Төсөл','Газрын'],
      [5,18,31,12,19,35,28,22]
    );
    pie('hr-dept-pie', dd.labels, dd.data,
      ['#4f8ef7','#f5a623','#a78bfa','#2dd4a0','#e05c5c','#f472b6','#c4b5fd','#5ef5d4']);
    const ad = distribData('ageDist', ['18-25','26-35','36-45','46-55','56+'], [8,72,68,42,18]);
    bar('hr-age-bar', ad.labels, [{ label: 'Ажилтны тоо', data: ad.data, backgroundColor: '#4f8ef7bb' }]);
    stackedBar('hr-payroll-stacked', Q, [
      { label: 'Үндсэн цалин', data: [180,182,185,188], backgroundColor: '#4f8ef7bb' },
      { label: 'Нэмэгдэл', data: [20,22,22,24], backgroundColor: '#2dd4a0bb' },
      { label: 'Урамшуулал', data: [10,11,11,10], backgroundColor: '#f5a623bb' },
      { label: 'Шимтгэл', data: [34,35,35,37], backgroundColor: '#a78bfabb' }
    ]);
    pie('hr-payroll-dept',
      ['Барилга','МТ','Төсөл','Санхүү','Хөрөнгө','ХН','Хуулийн','Газрын'],
      [140,180,118,68,78,26,95,87],
      ['#f472b6','#a78bfa','#c4b5fd','#2dd4a0','#e05c5c','#4f8ef7','#f5a623','#5ef5d4']
    );
    pie('hr-training-pie',
      ['Манлайлал','Аюулгүй байдал','Санхүү','Хэл','МТ','Зөөлөн ур чадвар'],
      [40, 8, 24, 80, 16, 12],
      ['#4f8ef7','#e05c5c','#2dd4a0','#f5a623','#a78bfa','#f472b6']
    );
    radar('hr-skills-radar', ['Техникийн','Харилцаа','Удирдлага','Санаачлага','Багийн ажиллагаа'], [
      { label: 'Одоогийн', data: [78, 85, 72, 68, 88], borderColor: '#4f8ef7', backgroundColor: '#4f8ef725' },
      { label: 'Зорилт', data: [90, 90, 85, 85, 90], borderColor: '#2dd4a0', backgroundColor: '#2dd4a020' }
    ]);
    pie('hr-recruit-source',
      ['Job.mn','LinkedIn','Дотоод шилжилт','Танилаар','Сошиал медиа','Бусад'],
      [18, 12, 7, 6, 3, 1],
      ['#4f8ef7','#2dd4a0','#a78bfa','#f5a623','#f472b6','#e05c5c']
    );
    buildAttendanceHeatmap();
  }

  if (id === 'legal') {
    const cases = chartData('cases', Q, [
      { label: 'Гэрээ', data: [12,15,18,21], backgroundColor: '#4f8ef7bb' },
      { label: 'Маргаан', data: [3,5,4,6], backgroundColor: '#f5a623bb' },
      { label: 'Шийдвэрлэсэн', data: [10,12,14,13], backgroundColor: '#2dd4a0bb' }
    ]);
    bar('legal-bar', cases.labels, cases.datasets);
    const costs = chartData('costs', Q, [
      { label: 'Зардал', data: [45,48,52,55], borderColor: '#a78bfa', backgroundColor: '#a78bfa20' }
    ]);
    line('legal-line', costs.labels, costs.datasets);
    pie('legal-type-pie',
      ['Гэрээний','Ажлын','Газрын','Татварын','Хангамжийн','Бусад'],
      [28, 8, 12, 6, 10, 6],
      ['#4f8ef7','#2dd4a0','#f472b6','#e05c5c','#f5a623','#a78bfa']
    );
  }

  if (id === 'it') {
    const it1 = chartData('tickets', Q, [
      { label: 'Хүсэлт', data: [145,162,138,175], backgroundColor: '#a78bfabb' },
      { label: 'Шийдвэрлэсэн', data: [140,158,135,171], backgroundColor: '#2dd4a0bb' }
    ]);
    bar('it-bar', it1.labels, it1.datasets);
    const it2 = chartData('cost', Q, [
      { label: 'Зардал', data: [88,92,95,98], borderColor: '#4f8ef7', backgroundColor: '#4f8ef720' }
    ]);
    line('it-line', it2.labels, it2.datasets);
    pie('it-ticket-category',
      ['И-мэйл','Нэвтрэлт','Төхөөрөмж','Сүлжээ','Прог. хангамж','Бусад'],
      [42, 38, 35, 28, 22, 10],
      ['#4f8ef7','#2dd4a0','#f5a623','#a78bfa','#e05c5c','#f472b6']
    );
    pie('it-risk-pie',
      ['Нэвтрэлтийн эрх','2FA дутуу','Хуучин нууц үг','Сертификат','Backup','Бусад'],
      [1, 1, 1, 1, 0, 0],
      ['#e05c5c','#f5a623','#4f8ef7','#a78bfa','#2dd4a0','#f472b6']
    );
    buildUptimeBars();
    // Facebook charts
    line('fb-reach-chart',
      ['04/05','04/08','04/11','04/14','04/17','04/20','04/23','04/26','04/29','05/02','05/05'],
      [{ label: 'Хүрэлт', data: [3200,4100,3800,5200,4800,6100,5400,7200,6800,8100,8420], borderColor:'#1877F2', backgroundColor:'rgba(24,119,242,0.12)' }]
    );
    bar('fb-followers-chart',
      ['11-р сар','12-р сар','1-р сар','2-р сар','3-р сар','4-р сар','5-р сар'],
      [{ label: 'Шинэ дагагч', data: [148,192,165,178,210,234,87], backgroundColor:'#1877F2bb' }]
    );
    pie('fb-post-type-chart',
      ['Мэдэгдэл','Ажлын байр','Арга хэмжээ','Нийгмийн хариуцлага','Бусад'],
      [38, 22, 20, 12, 8],
      ['#1877F2','#2dd4a0','#f5a623','#a78bfa','#e05c5c']
    );
  }

  if (id === 'finance') {
    const fIE = chartData('incomeVsExpense', Q, [
      { label: 'Орлого', data: [280,310,295,320], backgroundColor: '#2dd4a0bb' },
      { label: 'Зардал', data: [245,270,260,290], backgroundColor: '#e05c5cbb' }
    ]);
    bar('finance-bar', fIE.labels, fIE.datasets);
    line('finance-line', Q, [{ label: 'Ашиг', data: [35,40,35,30], borderColor: '#f5a623', backgroundColor: '#f5a62320' }]);
    const fCF = chartData('cashflow', Q, [
      { label: 'Үйл ажиллагаа', data: [42, 48, 38, 45], borderColor: '#2dd4a0', backgroundColor: '#2dd4a020' },
      { label: 'Хөрөнгө оруулалт', data: [-18, -24, -32, -28], borderColor: '#e05c5c', backgroundColor: '#e05c5c20' },
      { label: 'Санхүүжилт', data: [-8, -10, -6, -9], borderColor: '#a78bfa', backgroundColor: '#a78bfa20' }
    ]);
    line('finance-cashflow', fCF.labels, fCF.datasets);
    pie('finance-expense-pie',
      ['Цалин','Барилга','МТ','Захиргаа','Тээвэр','Хуулийн','Бусад'],
      [448, 290, 98, 229, 52, 49, 43],
      ['#4f8ef7','#f5a623','#a78bfa','#2dd4a0','#e05c5c','#f472b6','#c4b5fd']
    );
    bar('finance-budget-dept', ['HR','МТ','Барилга','Санхүү','Хөрөнгө','Хууль','Төсөл','Газрын'], [
      { label: 'Төлөвлөсөн', data: [180, 220, 320, 140, 180, 85, 180, 120], backgroundColor: '#4f8ef7bb' },
      { label: 'Гүйцэтгэл', data: [172, 215, 290, 132, 185, 78, 168, 115], backgroundColor: '#2dd4a0bb' }
    ]);
    line('finance-monthly', MONTHS, [
      { label: 'Зарцуулалт', data: [78, 82, 85, 76, 84, 92, 88, 95, 82, 76, 72, 80], borderColor: '#a78bfa', backgroundColor: '#a78bfa20' }
    ]);
    pie('finance-income-pie',
      ['Үндсэн үйл ажиллагаа','Түрээс, зээл','Бусад'],
      [1049, 122, 34],
      ['#2dd4a0','#4f8ef7','#f5a623']
    );
    line('finance-margin-line', Q, [
      { label: 'Ашгийн хувь %', data: [12.5, 12.9, 11.9, 9.4], borderColor: '#f5a623', backgroundColor: '#f5a62320' }
    ]);
  }

  if (id === 'asset') {
    const assetMaint = chartData('maintenance', Q, [{ label: 'Засварын зардал', data: [92,105,98,117], backgroundColor: '#2dd4a0bb' }]);
    bar('asset-bar', assetMaint.labels, assetMaint.datasets);
    pie('asset-location-pie',
      ['Захиргаа','МТ','Барилга','Хөрөнгө','Газрын','HR','Хуулийн','Санхүү'],
      [1842, 1240, 1168, 920, 684, 562, 428, 396],
      ['#4f8ef7','#a78bfa','#f472b6','#e05c5c','#5ef5d4','#2dd4a0','#f5a623','#c4b5fd']
    );
    bar('asset-age-bar', ['<1 жил','1-3 жил','3-5 жил','5-7 жил','7-10 жил','>10 жил'], [
      { label: 'Хөрөнгийн тоо', data: [285, 1820, 2460, 2180, 1240, 435], backgroundColor: '#a78bfabb' }
    ]);
  }

  if (id === 'construction') {
    const constProg = chartData('progress', Q, [{ label: 'Гүйцэтгэл %', data: [35,48,55,61], borderColor: '#e05c5c', backgroundColor: '#e05c5c20' }]);
    line('const-line', constProg.labels, constProg.datasets);
    bar('const-budget-bar', ['Захиргаа','Агуулах','Гадна зам','Ус хангамж','Цахилгаан','Хашаа','Гараж','Сургууль'], [
      { label: 'Төлөвлөсөн', data: [420, 320, 150, 95, 78, 42, 65, 580], backgroundColor: '#4f8ef7bb' },
      { label: 'Гүйцэтгэл', data: [328, 144, 82, 28, 12, 42, 65, 232], backgroundColor: '#2dd4a0bb' }
    ]);
  }

  if (id === 'pm') {
    const pmStat = chartData('status', Q, [
      { label: 'Шинэ', data: [4,6,8,5], backgroundColor: '#4f8ef7bb' },
      { label: 'Дуусгасан', data: [5,6,4,7], backgroundColor: '#2dd4a0bb' },
      { label: 'Хоцрогдол', data: [2,3,2,2], backgroundColor: '#f5a623bb' }
    ]);
    bar('pm-bar', pmStat.labels, pmStat.datasets);
    const pmCost = chartData('cost', Q, [{ label: 'Зардал', data: [145,162,158,170], borderColor: '#a78bfa', backgroundColor: '#a78bfa20' }]);
    line('pm-line', pmCost.labels, pmCost.datasets);
    pie('pm-health-pie',
      ['🟢 Хэвийн','🟡 Анхаарах','🔴 Эрсдэлтэй','✅ Дуусгасан','📝 Шинэ'],
      [18, 6, 2, 5, 3],
      ['#2dd4a0','#f5a623','#e05c5c','#4f8ef7','#a78bfa']
    );
    bar('pm-capacity', MONTHS.slice(0,6), [
      { label: 'Capacity (цаг)', data: [4480, 4480, 4480, 4480, 4480, 4480], backgroundColor: '#4f8ef760' },
      { label: 'Demand (цаг)', data: [3800, 4250, 4620, 4480, 4180, 3920], backgroundColor: '#e05c5cbb' }
    ]);
    bubbleChart('pm-risk-matrix', [
      { label: 'Өндөр эрсдэл', data: [
        { x: 8.5, y: 9, r: 14, label: 'R-001 Нөөцийн дутагдал' },
        { x: 9, y: 8.5, r: 16, label: 'R-002 Материалын үнэ' },
        { x: 7, y: 8, r: 12, label: 'R-009 GIS өгөгдөл' }
      ], backgroundColor: 'rgba(224,92,92,0.6)' },
      { label: 'Дунд эрсдэл', data: [
        { x: 6, y: 7, r: 10, label: 'R-003 Техн.саад' },
        { x: 5.5, y: 5.5, r: 9, label: 'R-005 Эсэргүүцэл' },
        { x: 5, y: 6, r: 8, label: 'R-006 GPS' },
        { x: 6.5, y: 7.5, r: 10, label: 'R-007 Хуулийн зөвш.' }
      ], backgroundColor: 'rgba(245,166,35,0.6)' },
      { label: 'Бага эрсдэл', data: [
        { x: 3, y: 4, r: 7, label: 'R-004 Өртөг' },
        { x: 2.5, y: 3.5, r: 6, label: 'R-008 UX' },
        { x: 2, y: 2, r: 5, label: 'R-010 Интеграци' }
      ], backgroundColor: 'rgba(45,212,160,0.6)' }
    ]);
    line('pm-risk-trend', MONTHS.slice(0,6), [
      { label: 'Өндөр', data: [5, 4, 4, 3, 3, 3], borderColor: '#e05c5c', backgroundColor: '#e05c5c20' },
      { label: 'Дунд', data: [9, 8, 8, 7, 7, 7], borderColor: '#f5a623', backgroundColor: '#f5a62320' },
      { label: 'Бага', data: [14, 13, 13, 12, 12, 12], borderColor: '#2dd4a0', backgroundColor: '#2dd4a020' }
    ]);
  }

  if (id === 'land') {
    const landReg = chartData('registration', Q, [{ label: 'Бүртгэл %', data: [60,66,72,76], borderColor: '#f472b6', backgroundColor: '#f472b620' }]);
    line('land-line', landReg.labels, landReg.datasets);
    pie('land-category-pie',
      ['Хот суурин','Хөдөө аж ахуй','Ойн сан','Усны сан'],
      [2450, 5820, 3100, 890],
      ['#4f8ef7','#2dd4a0','#f5a623','#a78bfa']
    );
    pie('land-revenue-pie',
      ['Үйлдвэрлэл','Худалдаа','Оффис','Оршин суух','ХАА','Бусад'],
      [62, 48, 38, 18, 14, 6],
      ['#4f8ef7','#f5a623','#a78bfa','#2dd4a0','#5ef5d4','#f472b6']
    );
  }
}

// ─── Attendance heatmap builder (12 weeks × 7 days) ───
function buildAttendanceHeatmap() {
  const grid = document.getElementById('hr-attendance-heatmap');
  if (!grid || grid.dataset.built) return;
  grid.dataset.built = '1';
  // Use deterministic pseudo-random values so it looks natural
  const seed = 12345;
  function rand(i) { return Math.abs(Math.sin(seed + i * 7.31)) * 100; }
  grid.innerHTML = '';
  for (let w = 0; w < 12; w++) {
    const col = document.createElement('div');
    col.style.cssText = 'display:grid;grid-template-rows:repeat(7,1fr);gap:3px;';
    for (let d = 0; d < 7; d++) {
      const cell = document.createElement('div');
      const v = rand(w * 7 + d);
      let cls = 'heatmap-cell';
      // Weekends (d=5,6) lower activity
      if (d >= 5) cls += v > 60 ? ' hm-1' : '';
      else if (v > 85) cls += ' hm-4';
      else if (v > 65) cls += ' hm-3';
      else if (v > 40) cls += ' hm-2';
      else if (v > 20) cls += ' hm-1';
      cell.className = cls;
      cell.title = `Долоо хоног ${w+1}, Өдөр ${d+1}: ${v > 85 ? '100%' : v > 60 ? '95%' : v > 40 ? '85%' : v > 20 ? '70%' : 'Амралт'}`;
      col.appendChild(cell);
    }
    grid.appendChild(col);
  }
}

// ─── Uptime bars builder (30 day strip per system) ───
function buildUptimeBars() {
  const systems = [
    { id: 'uptime-mail', downDays: [] },
    { id: 'uptime-db', downDays: [12] },
    { id: 'uptime-web', downDays: [8, 22] },
    { id: 'uptime-file', downDays: [3, 14, 19, 26] },
    { id: 'uptime-bi', downDays: [17, 28] }
  ];
  systems.forEach(sys => {
    const host = document.getElementById(sys.id);
    if (!host || host.dataset.built) return;
    host.dataset.built = '1';
    host.innerHTML = '';
    for (let i = 0; i < 30; i++) {
      const span = document.createElement('span');
      const down = sys.downDays.includes(i);
      span.style.cssText = `flex:1;height:16px;border-radius:2px;background:${down ? 'rgba(224,92,92,0.75)' : 'rgba(45,212,160,0.8)'};`;
      span.title = down ? `${i+1}-р өдөр: тасалдал` : `${i+1}-р өдөр: хэвийн`;
      host.appendChild(span);
    }
  });
}

// Init home
initCharts('home');
chartsInit['home'] = true;
initSparklines();
initGauges();

// ─── TABLE FILTER / SORT HELPERS ───
function filterStaffTable() {
  const q = (document.getElementById('hr-staff-search')?.value || '').toLowerCase().trim();
  const dept = document.getElementById('hr-staff-dept')?.value || '';
  const status = document.getElementById('hr-staff-status')?.value || '';
  const tbl = document.getElementById('hr-staff-table');
  if (!tbl) return;
  const rows = tbl.querySelectorAll('tbody tr');
  let shown = 0;
  rows.forEach(r => {
    const txt = r.textContent.toLowerCase();
    const deptCell = r.cells[3]?.textContent.trim() || '';
    const statusCell = r.cells[7]?.textContent.trim() || '';
    const matchQ = !q || txt.includes(q);
    const matchD = !dept || deptCell === dept;
    const matchS = !status || statusCell.includes(status);
    const show = matchQ && matchD && matchS;
    r.style.display = show ? '' : 'none';
    if (show) shown++;
  });
  const info = tbl.closest('.card')?.querySelector('.tbl-page-info');
  if (info) info.textContent = `${shown} / 42 ажилтан`;
}

// Generic sortable table (click column header)
let sortState = {};
function sortTable(tableId, colIdx) {
  const tbl = document.getElementById(tableId);
  if (!tbl) return;
  const tbody = tbl.querySelector('tbody');
  if (!tbody) return;
  const key = tableId + ':' + colIdx;
  const dir = sortState[key] === 'asc' ? 'desc' : 'asc';
  sortState[key] = dir;
  // Clear other sort indicators
  tbl.querySelectorAll('th.sortable').forEach(th => th.classList.remove('sort-asc','sort-desc'));
  const ths = tbl.querySelectorAll('th.sortable');
  if (ths[colIdx]) ths[colIdx].classList.add(dir === 'asc' ? 'sort-asc' : 'sort-desc');
  const rows = Array.from(tbody.querySelectorAll('tr'));
  rows.sort((a, b) => {
    const av = a.cells[colIdx]?.textContent.trim() || '';
    const bv = b.cells[colIdx]?.textContent.trim() || '';
    // Try numeric
    const an = parseFloat(av.replace(/[^\d.-]/g, ''));
    const bn = parseFloat(bv.replace(/[^\d.-]/g, ''));
    if (!isNaN(an) && !isNaN(bn)) return dir === 'asc' ? an - bn : bn - an;
    return dir === 'asc' ? av.localeCompare(bv, 'mn') : bv.localeCompare(av, 'mn');
  });
  rows.forEach(r => tbody.appendChild(r));
}

// Generic search for any table (can be wired via inline oninput)
function filterTableGeneric(inputEl, tableSelector) {
  const q = inputEl.value.toLowerCase().trim();
  const tbl = inputEl.closest('.card')?.querySelector('table');
  if (!tbl) return;
  tbl.querySelectorAll('tbody tr').forEach(r => {
    r.style.display = (!q || r.textContent.toLowerCase().includes(q)) ? '' : 'none';
  });
}

// Auto-wire generic search + filter inputs after initial load and page switch
function wireGenericTableFilters() {
  // Wire search inputs
  document.querySelectorAll('.tbl-search').forEach(inp => {
    if (inp.dataset.wired) return;
    inp.dataset.wired = '1';
    if (inp.id === 'hr-staff-search') return; // has specific handler
    inp.addEventListener('input', () => filterTableGeneric(inp));
  });
  // Wire filter <select>s inside table-toolbar
  document.querySelectorAll('.table-toolbar .tbl-filter').forEach(sel => {
    if (sel.dataset.wired) return;
    sel.dataset.wired = '1';
    if (sel.id && sel.id.startsWith('hr-staff-')) return;
    sel.addEventListener('change', () => {
      const toolbar = sel.closest('.table-toolbar');
      const tbl = sel.closest('.card')?.querySelector('table');
      if (!tbl || !toolbar) return;
      const searchInp = toolbar.querySelector('.tbl-search');
      const q = (searchInp?.value || '').toLowerCase().trim();
      const filters = Array.from(toolbar.querySelectorAll('.tbl-filter'))
        .map(s => s.value)
        .filter(v => v && !/^Бүх/.test(v) && !/^Сүүлийн/.test(v));
      tbl.querySelectorAll('tbody tr').forEach(r => {
        const txt = r.textContent.toLowerCase();
        const matchQ = !q || txt.includes(q);
        const matchF = filters.every(f => r.textContent.includes(f));
        r.style.display = (matchQ && matchF) ? '' : 'none';
      });
    });
  });
}

// Run on init + after page switches
wireGenericTableFilters();
document.addEventListener('click', (e) => {
  if (e.target.closest('.nav-item, .sub-tab, .sub-item')) {
    setTimeout(wireGenericTableFilters, 300);
  }
});

// (LOGIN SYSTEM бусад хэсгээ index.html-д шилжсэн — доод талын AUTH+ROUTING блокыг үз)

function toggleUserMenu() {
  document.getElementById('user-menu').classList.toggle('open');
}
function closeUserMenu() {
  document.getElementById('user-menu').classList.remove('open');
}
document.addEventListener('click', function(e) {
  if (!e.target.closest('#user-badge-wrap')) closeUserMenu();
});

// ─── SUB-TAB LOGIC ───
function showSubTab(pageId, subId, tabEl) {
  // update tabs
  const page = document.getElementById('page-' + pageId);
  if (!page) return;
  page.querySelectorAll('.sub-tab').forEach(t => t.classList.remove('active'));
  tabEl.classList.add('active');

  // update sub-pages
  page.querySelectorAll('.sub-page').forEach(p => p.classList.remove('active'));
  const sp = document.getElementById('subp-' + subId);
  if (sp) sp.classList.add('active');

  // sync sidebar sub-item
  const sidebar = document.getElementById('sidebar-nav') || document.querySelector('.sidebar-nav');
  if (sidebar) {
    const submenu = document.getElementById('submenu-' + pageId);
    if (submenu) {
      submenu.querySelectorAll('.sub-item').forEach(s => {
        s.classList.remove('active');
        // match by sub text or onclick
        const onclick = s.getAttribute('onclick') || '';
        if (onclick.includes("'" + subId + "'")) s.classList.add('active');
      });
    }
  }

  // update breadcrumb
  const label = tabEl.textContent.replace(/^[^\s]+\s/, '').trim();
  const crumb = document.getElementById('topbar-crumb');
  if (crumb) crumb.textContent = pageId + ' / ' + label.toLowerCase();
}

// ─── CONTRACT FORM ───
let contractList = [];
let annexList = [];

function switchCtab(id, el) {
  document.querySelectorAll('.ctab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.ctab-content').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('ctab-' + id).classList.add('active');
  if (id === 'cannex') { calcAnnex(); renderSavedAnnexes(); }
}

function saveContract() {
  const num    = document.getElementById('c-num').value.trim();
  const name   = document.getElementById('c-name').value.trim();
  const party2 = document.getElementById('c-party2').value.trim();
  const amount = document.getElementById('c-amount').value.trim();
  const start  = document.getElementById('c-start').value;
  const end    = document.getElementById('c-end').value;
  const type   = document.getElementById('c-type').value;
  const status = document.getElementById('c-status').value;

  if (!num || !name || !party2 || !amount) {
    alert('Заавал бөглөх талбаруудыг бөглөнө үү (дугаар, нэр, харилцагч, дүн).');
    return;
  }
  const id = num || ('G-' + Date.now());
  contractList.push({ id, name, party2, amount: parseFloat(amount), start, end, type, status });

  // append to table
  const tbody = document.getElementById('contracts-tbody');
  const statusBadge = status === 'Хүчинтэй' ? 'badge-ok' :
                      status === 'Хянагдаж байна' ? 'badge-warn' :
                      status === 'Гарын үсэг хүлээж байна' ? 'badge-info' : 'badge-danger';
  const tr = document.createElement('tr');
  tr.innerHTML = `<td>${esc(id)}</td><td>${esc(name)}</td><td>${esc(party2)}</td><td>${parseFloat(amount).toLocaleString()}</td><td>${esc(start)||'—'}</td><td>${esc(end)||'—'}</td><td><span class="badge ${statusBadge}">${esc(status)}</span></td><td><button class="annex-act-btn" data-id="${esc(id)}" data-name="${esc(name)}" data-party="${esc(party2)}" data-amount="${esc(amount)}" onclick="loadContractToAnnex(this.dataset.id,this.dataset.name,this.dataset.party,parseFloat(this.dataset.amount))">🧮 Хавсралт</button></td>`;
  tbody.appendChild(tr);

  document.getElementById('contract-success').classList.add('show');
  setTimeout(() => document.getElementById('contract-success').classList.remove('show'), 3000);
  resetContractForm();
}

function resetContractForm() {
  ['c-num','c-name','c-party2','c-amount','c-start','c-end','c-note'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = el.tagName === 'INPUT' && el.id === 'c-party1' ? el.value : '';
  });
}

function loadContractToAnnex(num, name, party, amount) {
  document.getElementById('annex-contract-ref').value = num;
  document.getElementById('annex-contract-name').value = name;
  document.getElementById('annex-party').value = party;
  // Switch to annex tab
  document.querySelectorAll('.ctab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.ctab-content').forEach(c => c.classList.remove('active'));
  document.querySelectorAll('.ctab')[2].classList.add('active');
  document.getElementById('ctab-cannex').classList.add('active');
  calcAnnex(); renderSavedAnnexes();
}

// ─── ANNEX CALCULATOR ───
let annexRowId = 0;

function addAnnexRow(name='', qty=1, unit='ш', price=0) {
  const id = ++annexRowId;
  const wrap = document.getElementById('annex-rows');
  const div = document.createElement('div');
  div.className = 'annex-item-row';
  div.id = 'arow-' + id;
  div.innerHTML = `
    <input class="col-name" placeholder="Ажил/бараа/үйлчилгээний нэр" value="${name}" oninput="calcAnnex()" />
    <input class="col-qty" type="number" min="0" value="${qty}" oninput="calcAnnex()" />
    <input class="col-unit" placeholder="ш/м²/цаг" value="${unit}" />
    <input class="col-price" type="number" min="0" value="${price}" placeholder="0" oninput="calcAnnex()" />
    <span class="col-del" onclick="removeAnnexRow(${id})" title="Устгах">×</span>`;
  wrap.appendChild(div);
  calcAnnex();
}

function removeAnnexRow(id) {
  const el = document.getElementById('arow-' + id);
  if (el) el.remove();
  calcAnnex();
}

function fmtMoney(v) {
  return '₮' + Math.round(v).toLocaleString('mn-MN');
}

function calcAnnex() {
  const rows = document.querySelectorAll('#annex-rows .annex-item-row');
  let subtotal = 0, count = 0;
  rows.forEach(row => {
    const qty   = parseFloat(row.querySelector('.col-qty').value) || 0;
    const price = parseFloat(row.querySelector('.col-price').value) || 0;
    const name  = row.querySelector('.col-name').value.trim();
    if (name || price) { subtotal += qty * price; count++; }
  });
  const discPct  = Math.min(100, Math.max(0, parseFloat(document.getElementById('annex-discount').value) || 0));
  const discAmt  = subtotal * discPct / 100;
  const afterDisc = subtotal - discAmt;
  const vatOn    = document.getElementById('annex-vat').checked;
  const vatAmt   = vatOn ? afterDisc * 0.1 : 0;
  const total    = afterDisc + vatAmt;

  document.getElementById('sum-count').textContent    = count;
  document.getElementById('sum-subtotal').textContent = fmtMoney(subtotal);
  document.getElementById('sum-discount').textContent = '−' + fmtMoney(discAmt);
  document.getElementById('sum-after-disc').textContent = fmtMoney(afterDisc);
  document.getElementById('sum-vat').textContent      = fmtMoney(vatAmt);
  document.getElementById('sum-total').textContent    = fmtMoney(total);
}

function saveAnnex() {
  const ref    = document.getElementById('annex-contract-ref').value.trim();
  const num    = document.getElementById('annex-num').value.trim();
  const cname  = document.getElementById('annex-contract-name').value.trim();
  const party  = document.getElementById('annex-party').value.trim();
  const total  = document.getElementById('sum-total').textContent;
  const count  = document.getElementById('sum-count').textContent;
  if (!ref) { alert('Гэрээний дугаарыг оруулна уу.'); return; }

  const rows = [];
  document.querySelectorAll('#annex-rows .annex-item-row').forEach(row => {
    rows.push({
      name:  row.querySelector('.col-name').value,
      qty:   row.querySelector('.col-qty').value,
      unit:  row.querySelector('.col-unit').value,
      price: row.querySelector('.col-price').value,
    });
  });

  annexList.push({ ref, num, cname, party, total, count, rows, date: new Date().toLocaleDateString('mn-MN') });
  renderSavedAnnexes();
  document.getElementById('annex-success').classList.add('show');
  setTimeout(() => document.getElementById('annex-success').classList.remove('show'), 3000);
}

function renderSavedAnnexes() {
  const container = document.getElementById('annex-saved-list');
  const countEl   = document.getElementById('saved-annex-count');
  countEl.textContent = annexList.length;
  if (!annexList.length) {
    container.innerHTML = '<div style="font-size:12px;color:var(--text3);padding:8px 0;">Хадгалсан хавсралт алга.</div>';
    return;
  }
  container.innerHTML = annexList.map((a, i) => `
    <div class="annex-saved-item">
      <div class="annex-saved-info">
        <span class="annex-saved-name">${esc(a.num)} · ${esc(a.ref)}</span>
        <span class="annex-saved-meta">${esc(a.cname || a.party)} · ${esc(a.count)} зүйл · ${esc(a.total)} · ${esc(a.date)}</span>
      </div>
      <div class="annex-saved-actions">
        <button class="annex-act-btn" onclick="loadAnnex(${i})">📂 Нээх</button>
        <button class="annex-act-btn del" onclick="deleteAnnex(${i})">🗑️</button>
      </div>
    </div>`).join('');
}

function loadAnnex(i) {
  const a = annexList[i];
  if (!a) return;
  document.getElementById('annex-contract-ref').value  = a.ref;
  document.getElementById('annex-num').value           = a.num;
  document.getElementById('annex-contract-name').value = a.cname;
  document.getElementById('annex-party').value         = a.party;
  // clear rows
  document.getElementById('annex-rows').innerHTML = '';
  annexRowId = 0;
  a.rows.forEach(r => addAnnexRow(r.name, r.qty, r.unit, r.price));
  calcAnnex();
}

function deleteAnnex(i) {
  if (confirm('Устгах уу?')) {
    annexList.splice(i, 1);
    renderSavedAnnexes();
  }
}

function clearAnnex() {
  document.getElementById('annex-rows').innerHTML = '';
  annexRowId = 0;
  document.getElementById('annex-discount').value = '0';
  document.getElementById('annex-vat').checked = false;
  ['annex-contract-ref','annex-contract-name','annex-party'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('annex-num').value = 'Хавсралт №1';
  calcAnnex();
}

// ─── MORTGAGE CONTRACT TYPE CHANGE ───
function onContractTypeChange(val) {
  const mf = document.getElementById('mortgage-fields');
  const btn = document.getElementById('btn-go-mortgage-annex');
  if (val === 'mortgage') {
    mf.style.display = 'block';
    btn.style.display = 'inline-flex';
    calcMortgagePreview();
  } else {
    mf.style.display = 'none';
    btn.style.display = 'none';
  }
}

function calcMortgagePreview() {
  const P = (parseFloat(document.getElementById('m-loan-amount').value) || 0) - (parseFloat(document.getElementById('m-down').value) || 0);
  const r = (parseFloat(document.getElementById('m-rate').value) || 0) / 100 / 12;
  const n = (parseFloat(document.getElementById('m-term').value) || 15) * 12;
  const collateral = parseFloat(document.getElementById('m-collateral').value) || 0;
  
  if (P <= 0 || r <= 0 || n <= 0) return;
  const monthly = r === 0 ? P/n : P * r * Math.pow(1+r,n) / (Math.pow(1+r,n)-1);
  const totalPay = monthly * n;
  const totalInterest = totalPay - P;
  const ltv = collateral > 0 ? ((P/collateral)*100).toFixed(1) : '—';

  document.getElementById('mp-monthly').textContent = '₮' + Math.round(monthly).toLocaleString('mn-MN');
  document.getElementById('mp-total-interest').textContent = '₮' + Math.round(totalInterest).toLocaleString('mn-MN');
  document.getElementById('mp-total-pay').textContent = '₮' + Math.round(totalPay).toLocaleString('mn-MN');
  document.getElementById('mp-ltv').textContent = ltv + '%';
}

function goToMortgageAnnex() {
  // Pre-fill mortgage annex from contract form
  const ref = document.getElementById('c-num').value;
  const borrower = document.getElementById('c-party2').value;
  const loanAmt = document.getElementById('m-loan-amount').value;
  const rate = document.getElementById('m-rate').value;
  const term = document.getElementById('m-term').value;
  const down = document.getElementById('m-down').value;
  const start = document.getElementById('c-start').value;
  const addr = document.getElementById('m-address').value;

  if (ref) document.getElementById('mg-contract-ref').value = ref;
  if (borrower) document.getElementById('mg-borrower').value = borrower;
  if (loanAmt) document.getElementById('mg-amount').value = loanAmt;
  if (rate) document.getElementById('mg-rate').value = rate;
  if (term) document.getElementById('mg-term').value = term;
  if (down) document.getElementById('mg-down').value = down;
  if (start) document.getElementById('mg-start').value = start;
  if (addr) document.getElementById('mg-address').value = addr;

  document.querySelectorAll('.ctab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.ctab-content').forEach(c => c.classList.remove('active'));
  // find the mortgage tab
  const tabs = document.querySelectorAll('.ctab');
  tabs.forEach(t => { if (t.textContent.includes('Орон сууцны')) t.classList.add('active'); });
  document.getElementById('ctab-cmortgage').classList.add('active');
  calcMortgageAnnex();
}

// ─── MORTGAGE ANNEX ───
let mgChartMonthly = null, mgChartBalance = null, mgChartPie = null;
let currentMgTab = 'schedule';

function showMgTab(tab) {
  currentMgTab = tab;
  ['schedule','summary','chart'].forEach(t => {
    const el = document.getElementById('mg-panel-' + t);
    const btn = document.getElementById('mg-tab-' + t);
    if (el) el.style.display = t === tab ? 'block' : 'none';
    if (btn) {
      btn.classList.toggle('accent', t === tab);
    }
  });
  if (tab === 'chart') { setTimeout(renderMortgageCharts, 50); }
}

function calcMortgageAnnex() {
  const totalLoan = parseFloat(document.getElementById('mg-amount').value) || 0;
  const down = parseFloat(document.getElementById('mg-down').value) || 0;
  const P = Math.max(0, totalLoan - down);
  const annualRate = parseFloat(document.getElementById('mg-rate').value) || 8;
  const years = parseFloat(document.getElementById('mg-term').value) || 15;
  const r = annualRate / 100 / 12;
  const n = years * 12;
  const startStr = document.getElementById('mg-start').value;

  if (P <= 0) {
    document.getElementById('mg-schedule-body').innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text3);padding:24px;">Зээлийн дүн оруулна уу.</td></tr>';
    return;
  }

  const monthly = r === 0 ? P/n : P * r * Math.pow(1+r,n) / (Math.pow(1+r,n)-1);
  const totalPay = monthly * n;
  const totalInterest = totalPay - P;

  // Update summary cards
  document.getElementById('mg-s-monthly').textContent = '₮' + Math.round(monthly).toLocaleString('mn-MN');
  document.getElementById('mg-s-interest').textContent = '₮' + Math.round(totalInterest).toLocaleString('mn-MN');
  document.getElementById('mg-s-total').textContent = '₮' + Math.round(totalPay).toLocaleString('mn-MN');
  document.getElementById('mg-s-months').textContent = n;

  // Generate schedule
  let balance = P;
  let cumInterest = 0;
  const rows = [];
  const annualRows = [];
  let startDate = startStr ? new Date(startStr) : new Date();
  
  // Annual accumulators
  let annualPrincipal = 0, annualInterest = 0, annualPayment = 0;

  for (let i = 1; i <= n; i++) {
    const interestPart = balance * r;
    const principalPart = monthly - interestPart;
    balance = Math.max(0, balance - principalPart);
    cumInterest += interestPart;
    annualPrincipal += principalPart;
    annualInterest += interestPart;
    annualPayment += monthly;

    const d = new Date(startDate);
    d.setMonth(d.getMonth() + i);
    const dateStr = d.getFullYear() + '.' + String(d.getMonth()+1).padStart(2,'0') + '.' + String(d.getDate()).padStart(2,'0');

    const isLast = i === n;
    rows.push(`<tr style="${i%2===0?'background:rgba(255,255,255,0.02)':''}">
      <td style="font-family:var(--mono);font-size:11px;">${i}</td>
      <td style="font-size:11px;">${dateStr}</td>
      <td style="font-family:var(--mono);font-size:12px;color:var(--accent);font-weight:500;">₮${Math.round(monthly).toLocaleString('mn-MN')}</td>
      <td style="font-family:var(--mono);font-size:11px;color:var(--accent2);">₮${Math.round(principalPart).toLocaleString('mn-MN')}</td>
      <td style="font-family:var(--mono);font-size:11px;color:var(--accent4);">₮${Math.round(interestPart).toLocaleString('mn-MN')}</td>
      <td style="font-family:var(--mono);font-size:11px;">₮${Math.round(balance).toLocaleString('mn-MN')}</td>
      <td style="font-family:var(--mono);font-size:11px;color:var(--text3);">₮${Math.round(cumInterest).toLocaleString('mn-MN')}</td>
    </tr>`);

    if (i % 12 === 0 || isLast) {
      const yr = Math.ceil(i/12);
      annualRows.push({ yr, annualPayment, annualPrincipal, annualInterest, balance: Math.round(balance) });
      annualPrincipal = 0; annualInterest = 0; annualPayment = 0;
    }
  }

  document.getElementById('mg-schedule-body').innerHTML = rows.join('');

  // Annual summary
  document.getElementById('mg-annual-body').innerHTML = annualRows.map(a =>
    `<tr>
      <td>${a.yr} жил (${Math.min(a.yr*12,n)} сар)</td>
      <td style="font-family:var(--mono);color:var(--accent);">₮${Math.round(a.annualPayment).toLocaleString('mn-MN')}</td>
      <td style="font-family:var(--mono);color:var(--accent2);">₮${Math.round(a.annualPrincipal).toLocaleString('mn-MN')}</td>
      <td style="font-family:var(--mono);color:var(--accent4);">₮${Math.round(a.annualInterest).toLocaleString('mn-MN')}</td>
      <td style="font-family:var(--mono);">₮${a.balance.toLocaleString('mn-MN')}</td>
    </tr>`
  ).join('');

  // Store for charts
  window._mgData = { P, r, n, monthly, totalInterest, totalPay, annualRows };
  if (currentMgTab === 'chart') renderMortgageCharts();
}

function renderMortgageCharts() {
  if (!window._mgData) return;
  const { P, r, n, monthly, totalInterest, totalPay, annualRows } = window._mgData;
  const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text2').trim() || '#7e869c';
  const gridColor = 'rgba(255,255,255,0.06)';

  // Monthly chart (first 24 months sampled)
  const sampleStep = Math.max(1, Math.floor(n/60));
  const monthLabels=[], principalData=[], interestData=[];
  let bal = P;
  for (let i=1; i<=n; i+=sampleStep) {
    const iP = bal * r;
    const pp = monthly - iP;
    bal = Math.max(0, bal - pp);
    monthLabels.push(i+'р сар');
    principalData.push(Math.round(pp));
    interestData.push(Math.round(iP));
  }

  const chartDefaults = { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ labels:{ color:textColor, font:{size:11} } } }, scales:{ x:{ ticks:{color:textColor,font:{size:10}}, grid:{color:gridColor} }, y:{ ticks:{color:textColor,font:{size:10}}, grid:{color:gridColor} } } };

  if (mgChartMonthly) mgChartMonthly.destroy();
  mgChartMonthly = new Chart(document.getElementById('mg-chart-monthly'), {
    type:'bar',
    data:{ labels:monthLabels, datasets:[
      { label:'Үндсэн зээл', data:principalData, backgroundColor:'rgba(45,212,160,0.7)', borderRadius:2 },
      { label:'Хүү', data:interestData, backgroundColor:'rgba(224,92,92,0.7)', borderRadius:2 }
    ]},
    options:{ ...chartDefaults, scales:{ x:{stacked:true,ticks:{color:textColor,font:{size:9}},grid:{color:gridColor}}, y:{stacked:true,ticks:{color:textColor,font:{size:10}},grid:{color:gridColor}} } }
  });

  // Balance chart by year
  if (mgChartBalance) mgChartBalance.destroy();
  const yrLabels = annualRows.map(a => a.yr+'р жил');
  const balData = annualRows.map(a => a.balance);
  mgChartBalance = new Chart(document.getElementById('mg-chart-balance'), {
    type:'line',
    data:{ labels:yrLabels, datasets:[{ label:'Үлдэгдэл зээл (₮)', data:balData, borderColor:'#4f8ef7', backgroundColor:'rgba(79,142,247,0.12)', fill:true, tension:0.3, pointRadius:3 }]},
    options:{ ...chartDefaults }
  });

  // Pie
  if (mgChartPie) mgChartPie.destroy();
  mgChartPie = new Chart(document.getElementById('mg-chart-pie'), {
    type:'doughnut',
    data:{ labels:['Үндсэн зээл','Хүү'], datasets:[{ data:[Math.round(P), Math.round(totalInterest)], backgroundColor:['rgba(45,212,160,0.8)','rgba(224,92,92,0.8)'], borderColor:['#2dd4a0','#e05c5c'], borderWidth:2 }]},
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ labels:{ color:textColor, font:{size:12} } } } }
  });
}

function saveMortgageAnnex() {
  const ref = document.getElementById('mg-contract-ref').value.trim();
  if (!ref) { alert('Гэрээний дугаар оруулна уу.'); return; }
  if (!window._mgData) { alert('Эхлээд тооцоолно уу.'); return; }
  document.getElementById('mg-success').classList.add('show');
  setTimeout(() => document.getElementById('mg-success').classList.remove('show'), 3000);
}

function resetMortgageAnnex() {
  ['mg-contract-ref','mg-borrower','mg-amount','mg-down','mg-address'].forEach(id => {
    const el = document.getElementById(id); if(el) el.value='';
  });
  document.getElementById('mg-rate').value = '8.0';
  document.getElementById('mg-term').value = '15';
  document.getElementById('mg-start').value = '';
  document.getElementById('mg-schedule-body').innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text3);padding:24px;">Мэдээлэл оруулж тооцоолно уу.</td></tr>';
  document.getElementById('mg-annual-body').innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:24px;">Мэдээлэл оруулж тооцоолно уу.</td></tr>';
  ['mg-s-monthly','mg-s-interest','mg-s-total'].forEach(id => { document.getElementById(id).textContent='₮—'; });
  document.getElementById('mg-s-months').textContent='180';
  window._mgData = null;
}

// Override switchCtab to handle mortgage tab
const _origSwitchCtab = typeof switchCtab === 'function' ? switchCtab : null;
function switchCtab(id, btn) {
  document.querySelectorAll('.ctab').forEach(t => t.classList.remove('active'));
  if (btn) btn.classList.add('active');
  else {
    document.querySelectorAll('.ctab').forEach(t => { if(t.getAttribute('onclick') && t.getAttribute('onclick').includes("'"+id+"'")) t.classList.add('active'); });
  }
  document.querySelectorAll('.ctab-content').forEach(c => c.classList.remove('active'));
  const el = document.getElementById('ctab-' + id);
  if (el) el.classList.add('active');
  if (id === 'cannex') { calcAnnex(); renderSavedAnnexes(); }
  if (id === 'cmortgage') { calcMortgageAnnex(); }
}

// Init mortgage annex on load
document.addEventListener('DOMContentLoaded', function() {
  // Set today's date for mortgage start
  const today = new Date().toISOString().split('T')[0];
  const mgStart = document.getElementById('mg-start');
  if (mgStart && !mgStart.value) mgStart.value = today;
  showMgTab('schedule');
  addAnnexRow('', 1, 'ш', 0);
  addAnnexRow('', 1, 'ш', 0);
  addAnnexRow('', 1, 'ш', 0);
});

// ═══════════════════════════════════════════════════════════════════
//  ── AUTH + ROUTING (multi-file navigation) ──
// ═══════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════
//  ХЭРЭГЛЭГЧИЙН ЭРХИЙН СИСТЕМ (Permission System)
// ═══════════════════════════════════════════════════════════════════
// admin localStorage-д хадгалсан тохиргоотой, тохиргоогүй бол DEFAULT ашиглана.

const ALL_DEPTS = ['hr','legal','it','finance','asset','construction','pm','land'];
const ALL_GROUPS = ALL_DEPTS.map(d => 'group-' + d);

// DEFAULT тохиргоо (admin settings.html дотор өөрчлөх боломжтой):
const DEFAULT_PERMISSIONS = {
  admin:        { depts: 'all',              home: true,  settings: true  },
  hr:           { depts: ['hr'],             home: false, settings: false },
  finance:      { depts: ['finance'],        home: false, settings: false },
  it:           { depts: ['it'],             home: false, settings: false },
  legal:        { depts: ['legal'],          home: false, settings: false },
  construction: { depts: ['construction'],   home: false, settings: false },
  asset:        { depts: ['asset'],          home: false, settings: false },
  pm:           { depts: ['pm'],             home: false, settings: false },
  land:         { depts: ['land'],           home: false, settings: false },
};

function loadPermissions() {
  try {
    const saved = JSON.parse(localStorage.getItem('user_permissions') || 'null');
    if (saved) {
      saved['admin'] = { depts: 'all', home: true, settings: true };
      // Merge any missing roles from DEFAULT_PERMISSIONS into saved cache
      for (const [role, perm] of Object.entries(DEFAULT_PERMISSIONS)) {
        if (!saved[role]) saved[role] = perm;
      }
      return saved;
    }
  } catch {}
  return DEFAULT_PERMISSIONS;
}

function savePermissions(perms) {
  localStorage.setItem('user_permissions', JSON.stringify(perms));
  // Google Sheets-д ч хадгална — өөр device-т ч ажиллах болно
  const cfg = loadLiveConfig();
  if (cfg.url && cfg.key) {
    fetch(cfg.url, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: cfg.key, action: 'setPermissions', permissions: perms })
    }).catch(() => {});
  }
}

async function syncPermissionsFromServer(thenRefreshNav) {
  const cfg = loadLiveConfig();
  if (!cfg.url || !cfg.key) return;
  try {
    const res = await fetch(
      `${cfg.url}?key=${encodeURIComponent(cfg.key)}&section=permissions`,
      { method: 'GET', redirect: 'follow', mode: 'cors' }
    );
    const data = await res.json();
    if (data.ok && data.permissions) {
      data.permissions['admin'] = { depts: 'all', home: true, settings: true };
      localStorage.setItem('user_permissions', JSON.stringify(data.permissions));
      if (thenRefreshNav) {
        const u = getCurrentUser();
        if (u) applyRoleNav(u);
      }
    }
  } catch {}
}

// ─── Permission Table UI (settings.html дотор) ───
const PERM_USERS = ['admin', 'hr', 'finance', 'it', 'legal', 'construction'];

function renderPermissionTable() {
  const tbody = document.getElementById('perm-tbody');
  if (!tbody) return;
  const perms = loadPermissions();
  tbody.innerHTML = '';

  PERM_USERS.forEach(username => {
    const isAdmin = username === 'admin';
    const p = isAdmin
      ? { depts: 'all', home: true, settings: true }
      : (perms[username] || { depts: [], home: false, settings: false });
    const allDepts = (p.depts === 'all');
    const depts = allDepts ? ALL_DEPTS : (Array.isArray(p.depts) ? p.depts : []);

    const tr = document.createElement('tr');
    tr.style.borderBottom = '1px solid var(--border)';
    if (isAdmin) tr.style.background = 'rgba(79,142,247,0.06)';

    const userTd = document.createElement('td');
    userTd.style.cssText = 'padding:12px 8px; font-weight:600; position:sticky; left:0; background:' + (isAdmin ? 'rgba(79,142,247,0.06)' : 'var(--card)') + ';';
    userTd.innerHTML = username + (isAdmin ? ' <span style="font-size:10px;color:#4f8ef7;font-weight:400;">(бүх эрх)</span>' : '');
    tr.appendChild(userTd);

    // Home checkbox
    tr.appendChild(makePermCell(username, 'home', p.home || allDepts, isAdmin));
    // 8 department checkboxes
    ALL_DEPTS.forEach(d => {
      tr.appendChild(makePermCell(username, d, depts.includes(d) || allDepts, isAdmin));
    });
    // Settings checkbox
    tr.appendChild(makePermCell(username, 'settings', p.settings === true, isAdmin));

    tbody.appendChild(tr);
  });
}

function makePermCell(username, key, checked, disabled) {
  const td = document.createElement('td');
  td.style.cssText = 'text-align:center; padding:10px 8px;';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = !!checked;
  cb.dataset.user = username;
  cb.dataset.key = key;
  cb.style.cssText = 'width:18px; height:18px; cursor:' + (disabled ? 'not-allowed' : 'pointer') + '; accent-color:#4f8ef7; opacity:' + (disabled ? '0.5' : '1') + ';';
  if (disabled) cb.disabled = true;
  td.appendChild(cb);
  return td;
}

function savePermissionTable() {
  const tbody = document.getElementById('perm-tbody');
  if (!tbody) return;
  const newPerms = {};

  PERM_USERS.forEach(username => {
    newPerms[username] = { depts: [], home: false, settings: false };
  });

  tbody.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    const u = cb.dataset.user;
    const k = cb.dataset.key;
    if (!newPerms[u]) return;
    if (k === 'home') newPerms[u].home = cb.checked;
    else if (k === 'settings') newPerms[u].settings = cb.checked;
    else if (cb.checked) newPerms[u].depts.push(k);
  });

  // Бүх хэлтсийг сонгосон бол 'all' болгох (admin хувьд илүү цэвэрхэн)
  PERM_USERS.forEach(u => {
    if (newPerms[u].depts.length === ALL_DEPTS.length) {
      newPerms[u].depts = 'all';
    }
  });

  // Admin-г тохиргооноосоо зайлшгүй lock out болохоос хамгаалах
  if (newPerms['admin']) {
    newPerms['admin'].settings = true;
    newPerms['admin'].home = true;
    newPerms['admin'].depts = 'all';
  }

  savePermissions(newPerms);
  console.log('[Permissions saved]', JSON.stringify(newPerms));

  // Verify: localStorage-с дахин уншиж баталгаажуулна
  const verify = loadPermissions();
  const st = document.getElementById('perm-save-status');
  if (st) {
    const lines = PERM_USERS.filter(u => u !== 'admin').map(u => {
      const p = verify[u] || {};
      const d = p.depts === 'all' ? 'бүх' : (Array.isArray(p.depts) ? p.depts.join('+') || '—' : '—');
      return `${u}→[${d}]`;
    });
    st.innerHTML = '✓ Хадгаллаа: ' + lines.join(' · ');
    st.style.color = '#2dd4a0';
    setTimeout(() => { st.textContent = ''; }, 6000);
  }
}

function resetPermissionTable() {
  if (!confirm('Permission тохиргоог DEFAULT утга руу буцаах уу?')) return;
  localStorage.removeItem('user_permissions');
  renderPermissionTable();
  const st = document.getElementById('perm-save-status');
  if (st) {
    st.textContent = '↺ Анхны утга руу буцлаа';
    st.style.color = 'var(--muted)';
    setTimeout(() => { st.textContent = ''; }, 3000);
  }
}

function selectAllPerms(checked) {
  const tbody = document.getElementById('perm-tbody');
  if (!tbody) return;
  tbody.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = checked; });
}

/** Хэрэглэгчийн эрхийг авах (username-ээр) */
function getUserPermissions(username) {
  if (username === 'admin') return { depts: 'all', home: true, settings: true };
  const perms = loadPermissions();
  return perms[username] || { depts: [], home: false, settings: false };
}

/** Тухайн хэрэглэгч тухайн хуудсыг үзэх эрхтэй эсэх */
function canAccessPage(username, pageId) {
  const p = getUserPermissions(username);
  if (pageId === 'home') return p.home === true || p.depts === 'all';
  if (pageId === 'config') return p.settings === true;
  if (p.depts === 'all') return true;
  return Array.isArray(p.depts) && p.depts.includes(pageId);
}

/** Нэвтэрсэн дараа аль хуудас руу эхэнд явахыг олно */
function defaultPageFor(username) {
  const p = getUserPermissions(username);
  if (p.home || p.depts === 'all') return 'home';
  if (Array.isArray(p.depts) && p.depts.length > 0) return p.depts[0];
  return null; // ямар ч хандалт байхгүй
}

function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem('currentUser') || 'null'); }
  catch { return null; }
}

function doLogout() {
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

function applyRoleNav(user) {
  const perm = getUserPermissions(user.username);
  const allDepts = (perm.depts === 'all');

  ALL_GROUPS.forEach(gid => {
    const el = document.getElementById(gid);
    if (!el) return;
    const dept = gid.replace('group-', '');
    const ok = allDepts || (Array.isArray(perm.depts) && perm.depts.includes(dept));
    el.style.display = ok ? '' : 'none';
  });

  // Home nav
  const homeItem = document.querySelector('.nav-item[onclick*="home"]');
  if (homeItem) homeItem.style.display = (perm.home || allDepts) ? '' : 'none';

  // Settings nav
  const configItem = document.querySelector('.nav-item[onclick*="config"]');
  if (configItem) configItem.style.display = perm.settings ? '' : 'none';

  // Nav labels ("Нүүр", "Тохиргоо")
  document.querySelectorAll('.nav-label').forEach(lbl => {
    const txt = lbl.textContent.trim();
    if (txt === 'Нүүр') {
      lbl.style.display = (perm.home || allDepts) ? '' : 'none';
    } else if (txt === 'Тохиргоо') {
      lbl.style.display = perm.settings ? '' : 'none';
    }
  });
}

// Идэвхтэй nav эшлэлийг тэмдэглэх (window.PAGE_ID дээр суурилсан)
function markActiveNav() {
  const pageId = window.PAGE_ID;
  if (!pageId) return;

  // бүх идэвхтэйг цэвэрлэх
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.nav-item-parent').forEach(n => n.classList.remove('has-active'));

  if (pageId === 'home') {
    const home = document.querySelector('.nav-item[onclick*="home"]');
    if (home) home.classList.add('active');
  } else if (pageId === 'config') {
    const cfg = document.querySelector('.nav-item[onclick*="config"]');
    if (cfg) cfg.classList.add('active');
  } else {
    const parent = document.getElementById('parent-' + pageId);
    if (parent) parent.classList.add('has-active');
    // submenu-г онгойлгох
    const submenu = document.getElementById('submenu-' + pageId);
    if (submenu) {
      submenu.classList.add('open');
      if (parent) parent.classList.add('open');
      openGroups.add(pageId);
    }
  }

  // Тухайн .page-ийг active болгох
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const pg = document.getElementById('page-' + pageId);
  if (pg) pg.classList.add('active');
}

// ─── Init ───
document.addEventListener('DOMContentLoaded', function() {
  // 1) Login шалгалт (index.html биш бол)
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'index.html';
    return;
  }

  // 1b) Серверээс permission татаж localStorage шинэчлэх, дараа nav refresh хийнэ
  syncPermissionsFromServer(true);

  // 2) Permission-д суурилсан хандалтын шалгалт
  const pageId = window.PAGE_ID;
  if (pageId && !canAccessPage(user.username, pageId)) {
    // Хандалтгүй бол зөвшөөрөгдсөн эхний хуудас руу буцаах
    const fallback = defaultPageFor(user.username);
    if (fallback && fallback !== pageId) {
      window.location.href = PAGE_FILE[fallback];
      return;
    }
    // Хэрэв fallback байхгүй бол → logout
    if (!fallback) {
      doLogout();
      return;
    }
  }

  // 3) Хэрэглэгчийн мэдээлэл topbar-д оруулах
  const initials = user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const avEl = document.getElementById('user-avatar');
  if (avEl) { avEl.textContent = initials; avEl.style.background = user.color; }
  const nmEl = document.getElementById('user-badge-name');
  if (nmEl) nmEl.textContent = user.name;
  const un = document.getElementById('umenu-name');
  if (un) un.textContent = user.name;
  const ur = document.getElementById('umenu-role');
  if (ur) {
    const perm = getUserPermissions(user.username);
    const deptLabel = perm.depts === 'all' ? 'Бүх хэлтэс' :
      Array.isArray(perm.depts) && perm.depts.length > 0 ? perm.depts.join(', ') : '—';
    ur.textContent = user.username + ' · ' + deptLabel;
  }

  // 4) Role-based nav
  applyRoleNav(user);

  // 5) Идэвхтэй nav link-ийг тэмдэглэх
  markActiveNav();

  // 6) Topbar гарчиг
  const titleMap = {
    home: 'Нийт тойм', hr: 'Хүний нөөц', legal: 'Хуулийн', it: 'МТ',
    finance: 'Санхүү', asset: 'Хөрөнгийн удирдлага', construction: 'Барилга',
    pm: 'Төсөл', land: 'Газрын менежмент', config: 'Тохиргоо'
  };
  const tTitle = document.getElementById('topbar-title');
  if (tTitle && pageId) tTitle.textContent = titleMap[pageId] || pageId;
  const tCrumb = document.getElementById('topbar-crumb');
  if (tCrumb) tCrumb.textContent = (pageId === 'home' ? 'home' : 'home / ' + pageId);

  // 7) Sheets global btn
  const d = depts.find(x => x.id === pageId);
  const cfg = loadConfig();
  const url = d ? cfg[d.id] : null;
  const gBtn = document.getElementById('global-sheets-btn');
  if (gBtn) {
    if (url) { gBtn.href = url; gBtn.style.display = 'inline-flex'; }
    else { gBtn.style.display = 'none'; }
  }

  // 8) Upload trigger
  const uploadTrigger = document.getElementById('upload-trigger');
  if (uploadTrigger) {
    if (d && pageId !== 'home' && pageId !== 'config') {
      uploadTrigger.style.display = 'inline-flex';
      uploadTrigger.onclick = () => openUploadModal(pageId);
    } else {
      uploadTrigger.style.display = 'none';
    }
  }

  // 9) Chart init
  currentPage = pageId;
  if (pageId && !chartsInit[pageId]) {
    try { initCharts(pageId); chartsInit[pageId] = true; } catch(e) { console.warn(e); }
  }
  if (pageId === 'home') {
    try { initSparklines(); initGauges(); } catch(e) {}
  }
  if (pageId === 'config') {
    try { renderPermissionTable(); } catch(e) { console.warn(e); }
  }

  // Drive-аас энэ хэлтсийн файлуудыг татах
  if (pageId && pageId !== 'home' && pageId !== 'config') {
    loadDeptFilesFromDrive(pageId);
  }

  // 10) URL hash → sub-tab (hr.html#hr-staff гэх мэт)
  if (window.location.hash) {
    const subId = window.location.hash.slice(1);
    setTimeout(() => {
      const page = document.getElementById('page-' + pageId);
      if (page) {
        const tab = page.querySelector(`.sub-tab[onclick*="'${subId}'"]`);
        if (tab) tab.click();
        const sidebarSub = document.querySelector(`.sub-item[onclick*="'${subId}'"]`);
        if (sidebarSub) {
          const submenu = sidebarSub.closest('.submenu');
          if (submenu) submenu.querySelectorAll('.sub-item').forEach(s => s.classList.remove('active'));
          sidebarSub.classList.add('active');
        }
      }
    }, 100);
  }
});

// ─── SETTINGS EXPORT / IMPORT ───
function exportSettings() {
  const keys = ['live_sync_config_v1', 'sheets_config', 'user_permissions', 'theme'];
  const data = {};
  keys.forEach(k => { const v = localStorage.getItem(k); if (v) data[k] = v; });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'dashboard-settings.json';
  a.click();
  URL.revokeObjectURL(a.href);
  const el = document.getElementById('export-import-status');
  if (el) { el.style.display = 'block'; el.style.background = 'rgba(45,212,160,0.1)'; el.style.border = '1px solid rgba(45,212,160,0.3)'; el.style.color = 'var(--accent2)'; el.textContent = '✅ Тохиргоо амжилттай экспортлогдлоо.'; setTimeout(() => el.style.display = 'none', 3000); }
}

function importSettings(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      const allowed = ['live_sync_config_v1', 'sheets_config', 'user_permissions', 'theme'];
      let count = 0;
      Object.entries(data).forEach(([k, v]) => { if (allowed.includes(k)) { localStorage.setItem(k, v); count++; } });
      const el = document.getElementById('export-import-status');
      if (el) { el.style.display = 'block'; el.style.background = 'rgba(79,142,247,0.1)'; el.style.border = '1px solid rgba(79,142,247,0.3)'; el.style.color = 'var(--accent)'; el.textContent = `✅ ${count} тохиргоо импортлогдлоо. Хуудас дахин ачааллаж байна...`; }
      setTimeout(() => location.reload(), 1200);
    } catch {
      const el = document.getElementById('export-import-status');
      if (el) { el.style.display = 'block'; el.style.background = 'rgba(224,92,92,0.1)'; el.style.border = '1px solid rgba(224,92,92,0.3)'; el.style.color = '#e05c5c'; el.textContent = '❌ JSON файл буруу байна. dashboard-settings.json файл сонгоно уу.'; }
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}


// ═══════════════════════════════════════════════════════════════════
//  GENERIC RECORD ADD MODAL — хэлтэс бүрийн "➕ Нэмэх" товч
// ═══════════════════════════════════════════════════════════════════

async function saveRowToSheets(section, block, row) {
  const cfg = loadLiveConfig();
  if (!cfg.url || !cfg.key) return { ok: null };
  try {
    const r = await fetch(cfg.url, {
      method: 'POST', mode: 'cors', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ key: cfg.key, action: 'append', section, block, row })
    });
    const res = await r.json();
    return { ok: res.ok === true, error: res.error || null };
  } catch(e) { return { ok: false, error: e.message }; }
}

function saveLocalRecord(section, block, row) {
  const key = 'localRec_' + section.toLowerCase() + '_' + block.toLowerCase();
  let arr = [];
  try { arr = JSON.parse(localStorage.getItem(key) || '[]'); } catch{}
  arr.unshift(row);
  if (arr.length > 200) arr = arr.slice(0, 200);
  localStorage.setItem(key, JSON.stringify(arr));
}

function getLocalRecords(section, block) {
  const key = 'localRec_' + section.toLowerCase() + '_' + block.toLowerCase();
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}

function prependRowToTable(tableSelector, row) {
  const tbl = document.querySelector(tableSelector);
  if (!tbl) return;
  const tbody = tbl.querySelector('tbody');
  if (!tbody) return;
  const tr = document.createElement('tr');
  tr.className = 'local-record-row';
  tr.style.cssText = 'background:rgba(45,212,160,0.05);';
  Object.values(row).forEach(val => {
    const td = document.createElement('td');
    td.textContent = val !== undefined && val !== null ? String(val) : '';
    tr.appendChild(td);
  });
  tbody.insertBefore(tr, tbody.firstChild);
}

function loadAllLocalRecords() {
  document.querySelectorAll('[data-live-table][data-live-local-section]').forEach(tbl => {
    const section = tbl.getAttribute('data-live-local-section');
    const block   = tbl.getAttribute('data-live-local-block');
    if (!section || !block) return;
    const tbody = tbl.querySelector('tbody');
    if (!tbody) return;
    // remove previously injected local rows
    tbody.querySelectorAll('.local-record-row').forEach(r => r.remove());
    const rows = getLocalRecords(section, block);
    rows.forEach(row => {
      const tr = document.createElement('tr');
      tr.className = 'local-record-row';
      tr.style.cssText = 'background:rgba(45,212,160,0.05);';
      Object.values(row).forEach(val => {
        const td = document.createElement('td');
        td.textContent = val !== undefined && val !== null ? String(val) : '';
        tr.appendChild(td);
      });
      tbody.insertBefore(tr, tbody.firstChild);
    });
  });
}

let _rmConfig = null;

function openRecordModal(config) {
  _rmConfig = config;

  if (!document.getElementById('__rm-style')) {
    const st = document.createElement('style');
    st.id = '__rm-style';
    st.textContent = [
      '@keyframes __rmIn{from{opacity:0;transform:scale(.96) translateY(10px)}to{opacity:1;transform:none}}',
      '#__rm-card{animation:__rmIn .2s cubic-bezier(.4,0,.2,1)}',
      '#__rm-fields input,#__rm-fields select,#__rm-fields textarea{transition:border-color .15s,box-shadow .15s;outline:none;}',
      '#__rm-fields input:focus,#__rm-fields select:focus,#__rm-fields textarea:focus{border-color:var(--accent,#4f8ef7)!important;box-shadow:0 0 0 3px rgba(79,142,247,.15);}',
      '#__rm-fields input::placeholder,#__rm-fields textarea::placeholder{color:var(--text3,#6b7fa8);opacity:.7;}',
      '#__rm-btn{transition:filter .15s,transform .15s;}#__rm-btn:hover{filter:brightness(1.12);transform:translateY(-1px);}',
      '#__rm-btn:disabled{opacity:.6;cursor:not-allowed;transform:none;}',
      '#__rm-close-btn:hover{background:rgba(255,255,255,0.1)!important;}',
    ].join('');
    document.head.appendChild(st);
  }

  let overlay = document.getElementById('__rm-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = '__rm-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.65);backdrop-filter:blur(6px);padding:16px;box-sizing:border-box;';
    overlay.addEventListener('click', e => { if (e.target === overlay) closeRecordModal(); });
    overlay.innerHTML = `
<div id="__rm-card" style="background:var(--bg2,#162032);border:1px solid var(--border,#2a3a55);border-top:3px solid var(--accent,#4f8ef7);border-radius:14px;width:min(600px,100%);max-height:calc(100vh - 32px);overflow:hidden;display:flex;flex-direction:column;box-shadow:0 32px 80px rgba(0,0,0,0.65);">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;padding:20px 24px 16px;border-bottom:1px solid var(--border,#2a3a55);flex-shrink:0;">
    <div style="min-width:0;">
      <div id="__rm-title" style="font-size:15px;font-weight:700;color:var(--text1,#0C385B);line-height:1.3;"></div>
      <div id="__rm-subtitle" style="font-size:11px;color:var(--text3,#6b7fa8);margin-top:4px;letter-spacing:.07em;text-transform:uppercase;"></div>
    </div>
    <button id="__rm-close-btn" onclick="closeRecordModal()" style="flex-shrink:0;margin-left:16px;background:rgba(255,255,255,0.04);border:1px solid var(--border,#2a3a55);color:var(--text3,#6b7fa8);width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;transition:background .15s;">✕</button>
  </div>
  <div style="padding:20px 24px;overflow-y:auto;flex:1;">
    <div id="__rm-fields" style="display:grid;grid-template-columns:1fr 1fr;gap:15px 20px;"></div>
  </div>
  <div style="display:flex;gap:10px;justify-content:space-between;align-items:center;padding:13px 24px;border-top:1px solid var(--border,#2a3a55);background:rgba(0,0,0,0.18);flex-shrink:0;">
    <div id="__rm-status" style="font-size:12px;font-family:var(--mono,monospace);flex:1;min-height:16px;padding-right:8px;"></div>
    <div style="display:flex;gap:8px;flex-shrink:0;">
      <button onclick="closeRecordModal()" style="padding:9px 18px;border-radius:8px;border:1px solid var(--border,#2a3a55);background:none;color:var(--text2,#94a3b8);cursor:pointer;font-size:13px;transition:background .15s;" onmouseover="this.style.background='rgba(255,255,255,0.05)'" onmouseout="this.style.background='none'">Болих</button>
      <button id="__rm-btn" onclick="submitRecordModal()" style="padding:9px 22px;border-radius:8px;border:none;background:var(--accent,#4f8ef7);color:#fff;font-weight:600;cursor:pointer;font-size:13px;">💾 Хадгалах</button>
    </div>
  </div>
</div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeRecordModal(); return; }
      const btn = document.getElementById('__rm-btn');
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && btn && !btn.disabled) {
        e.preventDefault(); submitRecordModal();
      }
    });
  }

  const card = document.getElementById('__rm-card');
  if (card) { card.style.animation = 'none'; requestAnimationFrame(() => { card.style.animation = ''; }); }

  document.getElementById('__rm-title').textContent = config.title || 'Шинэ бүртгэл';
  const subtitleEl = document.getElementById('__rm-subtitle');
  if (subtitleEl) {
    if (config.kpiMode) subtitleEl.textContent = (config.section || '') + ' · KPI шинэчлэх';
    else if (config.section && config.block) subtitleEl.textContent = config.section + ' · ' + config.block;
    else subtitleEl.textContent = config.section || '';
  }

  const fd = document.getElementById('__rm-fields');
  const base = 'width:100%;background:var(--bg3,#1a2d42);border:1.5px solid var(--border,#2a3a55);border-radius:8px;padding:9px 12px;color:var(--text1,#0C385B);font-size:13px;box-sizing:border-box;';
  fd.innerHTML = config.fields.map(f => {
    const span = f.span2 ? 'style="grid-column:1/-1"' : '';
    let inp;
    if (f.type === 'select') {
      inp = `<select id="__rmf-${f.id}" style="${base}font-family:inherit;cursor:pointer;">${(f.options||[]).map(o => typeof o==='object'?`<option value="${o.v}">${o.l}</option>`:`<option>${o}</option>`).join('')}</select>`;
    } else if (f.type === 'textarea') {
      inp = `<textarea id="__rmf-${f.id}" placeholder="${f.placeholder||''}" rows="3" style="${base}resize:vertical;font-family:inherit;line-height:1.55;"></textarea>`;
    } else {
      inp = `<input id="__rmf-${f.id}" type="${f.type||'text'}" placeholder="${f.placeholder||''}" ${f.value?`value="${f.value}"`:''} style="${base}" autocomplete="off" />`;
    }
    const lbl = `display:block;font-size:11px;font-weight:600;color:var(--text3,#6b7fa8);margin-bottom:6px;letter-spacing:.07em;text-transform:uppercase;`;
    return `<div ${span}><label style="${lbl}">${f.label}${f.required?'<span style="color:#e05c5c;margin-left:2px;">*</span>':''}</label>${inp}</div>`;
  }).join('');

  document.getElementById('__rm-status').textContent = '';
  overlay.style.display = 'flex';
  const first = overlay.querySelector('input,select,textarea');
  if (first) setTimeout(() => first.focus(), 80);
}

function closeRecordModal() {
  const ov = document.getElementById('__rm-overlay');
  if (ov) ov.style.display = 'none';
}

function _setRMStatus(msg, ok) {
  const el = document.getElementById('__rm-status');
  if (el) { el.textContent = msg; el.style.color = ok ? 'var(--accent2,#2dd4a0)' : '#e05c5c'; }
}

async function submitRecordModal() {
  const cfg = _rmConfig;
  if (!cfg) return;
  const btn = document.getElementById('__rm-btn');
  const row = {};
  let valid = true;
  cfg.fields.forEach(f => {
    const el = document.getElementById('__rmf-' + f.id);
    if (!el) return;
    const val = el.value.trim();
    if (f.required && !val) { el.style.border = '1px solid #e05c5c'; valid = false; return; }
    el.style.border = '';
    row[f.id] = val;
  });
  if (!valid) { _setRMStatus('⚠️ Заавал талбаруудыг бөглөнө үү', false); return; }

  if (btn) { btn.disabled = true; btn.textContent = '⏳ Хадгалж байна...'; }

  let sheetsResult;

  if (cfg.kpiMode) {
    // KPI шинэчлэх горим
    saveKPILocally(cfg.section, row);
    applyKPIOverrides(cfg.section, row);
    sheetsResult = await saveKPIToSheets(cfg.section, row);
  } else {
    // Хүснэгтэд мөр нэмэх горим
    saveLocalRecord(cfg.section, cfg.block, row);
    if (cfg.tableSelector) prependRowToTable(cfg.tableSelector, row);
    sheetsResult = await saveRowToSheets(cfg.section, cfg.block, row);
  }

  if (btn) { btn.disabled = false; btn.textContent = '💾 Хадгалах'; }

  if (sheetsResult?.ok === true) {
    _setRMStatus('✅ Дашбоард болон Google Sheets-т амжилттай хадгалагдлаа!', true);
    setTimeout(closeRecordModal, 1600);
  } else if (sheetsResult?.ok === null) {
    _setRMStatus('✅ Дашбоард дээр хадгалагдлаа (Sheets URL тохируулаагүй)', true);
    setTimeout(closeRecordModal, 1600);
  } else {
    const errMsg = sheetsResult?.error || 'Тодорхойгүй алдаа';
    _setRMStatus('⚠️ Дашбоард дээр хадгалагдлаа. Sheets алдаа: ' + errMsg, false);
    // алдааны мэдэгдлийг харуулахын тулд автоматаар хаахгүй
  }
}

// ── CHART EDITOR PANEL ──
// Slide-in right panel for editing chart data and saving to Google Sheets.
// config: { title, section, pageId, charts: [{ key, canvasId, datasets: [{name, fallback:[q1,q2,q3,q4]}] }] }

function openChartPanel(config) {
  const panelId = '__chart-panel';
  let panel = document.getElementById(panelId);
  if (!panel) {
    panel = document.createElement('div');
    panel.id = panelId;
    panel.style.cssText = 'position:fixed;right:0;top:0;bottom:0;z-index:8500;width:min(520px,100vw);background:var(--bg2,#162032);border-left:2px solid var(--border,#2a3a55);box-shadow:-16px 0 60px rgba(0,0,0,0.6);display:flex;flex-direction:column;transform:translateX(100%);transition:transform .28s cubic-bezier(.4,0,.2,1);';
    document.body.appendChild(panel);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeChartPanel(); });
  }

  const rows = [];
  config.charts.forEach(chart => {
    const isDist = chart.type === 'dist';
    const liveKey = config.pageId + '.' + chart.key;
    const live = window.__liveCharts?.[liveKey];
    chart.datasets.forEach(ds => {
      let vals;
      if (isDist) {
        vals = [ds.fallback[0] ?? 0];
        if (live) {
          const found = live.datasets.find(d => d.label === ds.name);
          if (found?.data?.length >= 1) vals = [found.data[0]];
        }
      } else {
        vals = ds.fallback.slice();
        if (live) {
          const found = live.datasets.find(d => d.label === ds.name);
          if (found?.data?.length >= 4) vals = found.data.slice(0, 4);
        }
      }
      rows.push({ chartKey: chart.key, canvasId: chart.canvasId, name: ds.name, vals, dist: isDist });
    });
  });
  panel.__cpRows = rows;
  panel.__cpConfig = config;

  const inp = (id, val, w) =>
    `<input type="number" id="${id}" value="${+val||0}" step="any" style="width:${w||62}px;background:var(--bg3,#1a2d42);border:1.5px solid var(--border,#2a3a55);border-radius:7px;padding:7px 6px;color:var(--text1,#626262);font-size:13px;text-align:right;box-sizing:border-box;font-family:var(--mono,monospace);" />`;

  const thStyle = 'padding:10px 4px;color:var(--text3,#6b7fa8);font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;text-align:center;';

  // Group header row when chart key changes
  let prevKey = null;
  const bodyRows = rows.map((r, i) => {
    let groupHdr = '';
    if (r.chartKey !== prevKey) {
      prevKey = r.chartKey;
      const chartCfg = config.charts.find(c => c.key === r.chartKey);
      const groupLabel = r.dist ? `🔵 ${r.chartKey} — Хувиарлалт` : `📊 ${r.chartKey} — Улирлын`;
      groupHdr = `<tr><td colspan="6" style="padding:8px 20px 5px;font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--text3,#6b7fa8);background:rgba(0,0,0,0.16);border-bottom:1px solid var(--border,#2a3a55);">${groupLabel}</td></tr>`;
    }
    const dataCell = r.dist
      ? `<td colspan="4" style="padding:6px 8px;text-align:center;">${inp('__cp-q1-'+i, r.vals[0], 100)}</td>`
      : `<td style="padding:6px 4px;text-align:center;">${inp('__cp-q1-'+i, r.vals[0])}</td><td style="padding:6px 4px;text-align:center;">${inp('__cp-q2-'+i, r.vals[1]??0)}</td><td style="padding:6px 4px;text-align:center;">${inp('__cp-q3-'+i, r.vals[2]??0)}</td><td style="padding:6px 4px;text-align:center;">${inp('__cp-q4-'+i, r.vals[3]??0)}</td>`;
    return groupHdr + `
      <tr id="__cpr-${i}" style="border-bottom:1px solid rgba(42,58,85,0.4);transition:background .15s;" onmouseover="this.style.background='rgba(79,142,247,0.07)'" onmouseout="this.style.background=''">
        <td style="padding:10px 20px;">
          <div style="color:var(--text1,#626262);font-weight:600;font-size:13px;">${r.name}</div>
        </td>
        ${dataCell}
        <td style="padding:6px 14px;">
          <button id="__cpbtn-${i}" onclick="saveChartRow(${i})" title="Хадгалах" style="background:var(--accent,#4f8ef7);border:none;color:#fff;border-radius:8px;padding:7px 12px;cursor:pointer;font-size:12px;font-weight:700;transition:filter .15s;" onmouseover="this.style.filter='brightness(1.18)'" onmouseout="this.style.filter=''">💾</button>
        </td>
      </tr>`;
  }).join('');

  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:18px 22px 16px;border-bottom:1px solid var(--border,#2a3a55);flex-shrink:0;background:rgba(0,0,0,0.22);">
      <div>
        <div style="font-size:14px;font-weight:700;color:var(--text1,#626262);">${config.title||'График мэдээлэл'}</div>
        <div style="font-size:10px;color:var(--text3,#6b7fa8);margin-top:4px;letter-spacing:.09em;text-transform:uppercase;">${config.section} · Графикийн мэдээлэл шинэчлэх</div>
      </div>
      <button onclick="closeChartPanel()" style="background:rgba(255,255,255,0.06);border:1px solid var(--border,#2a3a55);color:var(--text3,#6b7fa8);width:34px;height:34px;border-radius:9px;cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:background .15s;" onmouseover="this.style.background='rgba(255,255,255,0.12)'" onmouseout="this.style.background='rgba(255,255,255,0.06)'">✕</button>
    </div>
    <div style="overflow-y:auto;flex:1;">
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead>
          <tr style="border-bottom:1px solid var(--border,#2a3a55);background:rgba(0,0,0,0.14);">
            <th style="padding:10px 20px;text-align:left;${thStyle.replace('text-align:center;','')}">Нэр</th>
            <th style="${thStyle}">Q1</th>
            <th style="${thStyle}">Q2</th>
            <th style="${thStyle}">Q3</th>
            <th style="${thStyle}">Q4</th>
            <th style="padding:10px 14px;"></th>
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>
    <div style="padding:12px 22px;border-top:1px solid var(--border,#2a3a55);background:rgba(0,0,0,0.2);flex-shrink:0;display:flex;align-items:center;gap:14px;">
      <div id="__cp-status" style="flex:1;font-size:12px;font-family:var(--mono,monospace);color:var(--text3,#6b7fa8);min-height:18px;"></div>
      <button onclick="saveAllChartRows()" style="background:rgba(45,212,160,0.15);border:1px solid #2dd4a0;color:#2dd4a0;border-radius:8px;padding:7px 16px;cursor:pointer;font-size:12px;font-weight:700;transition:background .15s;flex-shrink:0;" onmouseover="this.style.background='rgba(45,212,160,0.28)'" onmouseout="this.style.background='rgba(45,212,160,0.15)'">✅ Бүгдийг хадгалах</button>
    </div>`;

  requestAnimationFrame(() => { panel.style.transform = 'translateX(0)'; });
}

function closeChartPanel() {
  const panel = document.getElementById('__chart-panel');
  if (panel) panel.style.transform = 'translateX(100%)';
}

async function saveChartRow(rowIdx) {
  const panel = document.getElementById('__chart-panel');
  if (!panel?.__cpConfig) return;
  const cfg = panel.__cpConfig;
  const r = panel.__cpRows[rowIdx];
  if (!r) return;

  const q1 = parseFloat(document.getElementById('__cp-q1-' + rowIdx)?.value) || 0;
  const q2 = r.dist ? 0 : (parseFloat(document.getElementById('__cp-q2-' + rowIdx)?.value) || 0);
  const q3 = r.dist ? 0 : (parseFloat(document.getElementById('__cp-q3-' + rowIdx)?.value) || 0);
  const q4 = r.dist ? 0 : (parseFloat(document.getElementById('__cp-q4-' + rowIdx)?.value) || 0);
  const data = r.dist ? [q1] : [q1, q2, q3, q4];

  const btn = document.getElementById('__cpbtn-' + rowIdx);
  const statusEl = document.getElementById('__cp-status');
  if (btn) { btn.textContent = '⏳'; btn.disabled = true; }
  if (statusEl) { statusEl.textContent = '⏳ Хадгалж байна…'; statusEl.style.color = '#6b7fa8'; }

  // Update window.__liveCharts
  window.__liveCharts = window.__liveCharts || {};
  const liveKey = cfg.pageId + '.' + r.chartKey;
  if (!window.__liveCharts[liveKey]) {
    window.__liveCharts[liveKey] = { labels: r.dist ? [r.name] : ['Q1','Q2','Q3','Q4'], datasets: [] };
  }
  const spec = window.__liveCharts[liveKey];
  const dsIdx = spec.datasets.findIndex(d => d.label === r.name);
  if (dsIdx >= 0) spec.datasets[dsIdx].data = data;
  else spec.datasets.push({ label: r.name, data });

  // Update live Chart.js instance (no re-init needed)
  if (typeof Chart !== 'undefined' && r.canvasId) {
    const inst = Chart.getChart(r.canvasId);
    if (inst) {
      if (r.dist) {
        // Pie / single-dataset bar: update by label index in inst.data.labels
        const li = (inst.data.labels || []).indexOf(r.name);
        if (li >= 0 && inst.data.datasets[0]) inst.data.datasets[0].data[li] = q1;
      } else {
        const di = inst.data.datasets.findIndex(d => d.label === r.name);
        if (di >= 0) inst.data.datasets[di].data = data;
        else inst.data.datasets.push({ label: r.name, data });
      }
      inst.update('active');
    }
  }

  // Persist to Google Sheets
  const sheetRow = r.dist
    ? { chart: r.chartKey, dataset: r.name, q1 }
    : { chart: r.chartKey, dataset: r.name, q1, q2, q3, q4 };
  const result = await saveRowToSheets(cfg.section, 'Charts', sheetRow);

  if (btn) { btn.textContent = '💾'; btn.disabled = false; }

  const rowEl = document.getElementById('__cpr-' + rowIdx);
  if (result?.ok === true) {
    if (statusEl) { statusEl.textContent = '✅ ' + r.name + ' → Google Sheets-т хадгалагдлаа'; statusEl.style.color = '#2dd4a0'; }
    if (rowEl) { rowEl.style.background = 'rgba(45,212,160,0.1)'; setTimeout(() => { rowEl.style.background = ''; }, 1800); }
  } else if (result?.ok === null) {
    if (statusEl) { statusEl.textContent = '✅ ' + r.name + ' → Дашбоард шинэчлэгдлээ (Sheets URL тохируулаагүй)'; statusEl.style.color = '#f5a623'; }
    if (rowEl) { rowEl.style.background = 'rgba(245,166,35,0.1)'; setTimeout(() => { rowEl.style.background = ''; }, 1800); }
  } else {
    if (statusEl) { statusEl.textContent = '⚠️ Sheets алдаа: ' + (result?.error || 'тодорхойгүй'); statusEl.style.color = '#e05c5c'; }
  }
}

async function saveAllChartRows() {
  const panel = document.getElementById('__chart-panel');
  if (!panel?.__cpConfig) return;
  const statusEl = document.getElementById('__cp-status');
  if (statusEl) { statusEl.textContent = '⏳ Бүгдийг хадгалж байна…'; statusEl.style.color = '#6b7fa8'; }
  const total = panel.__cpRows.length;
  for (let i = 0; i < total; i++) { await saveChartRow(i); }
  if (statusEl) { statusEl.textContent = '✅ Бүх ' + total + ' мэдээлэл хадгалагдлаа'; statusEl.style.color = '#2dd4a0'; }
}

// ── KPI шинэчлэлтийн туслах функцүүд ──

function saveKPILocally(section, kpiObj) {
  const key = 'localKPI_' + section.toLowerCase();
  let existing = {};
  try { existing = JSON.parse(localStorage.getItem(key) || '{}'); } catch {}
  const filtered = {};
  for (const k in kpiObj) { if (kpiObj[k] !== '') filtered[k] = kpiObj[k]; }
  Object.assign(existing, filtered);
  localStorage.setItem(key, JSON.stringify(existing));
}

function applyKPIOverrides(section, kpiObj) {
  for (const [k, v] of Object.entries(kpiObj)) {
    if (!v) continue;
    const path = `${section.toLowerCase()}.kpis.${k}`;
    document.querySelectorAll(`[data-live="${path}"]`).forEach(el => { el.textContent = v; });
    document.querySelectorAll(`[data-live-progress="${path}"]`).forEach(el => {
      const n = parseFloat(v) || 0;
      const fill = el.querySelector('.progress-inline-fill');
      const span = el.querySelector('.progress-inline-val');
      if (fill) fill.style.width = Math.min(100, n) + '%';
      if (span) span.textContent = n + '%';
    });
  }
}

function loadAllKPIOverrides() {
  ['hr','finance','it','legal','construction','pm','land','asset','home'].forEach(section => {
    try {
      const obj = JSON.parse(localStorage.getItem('localKPI_' + section) || '{}');
      if (Object.keys(obj).length) applyKPIOverrides(section, obj);
    } catch {}
  });
}

async function saveKPIToSheets(section, kpiObj) {
  const cfg = loadLiveConfig();
  if (!cfg.url || !cfg.key) return { ok: null };
  try {
    const r = await fetch(cfg.url, {
      method: 'POST', mode: 'cors', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ key: cfg.key, action: 'updateKPI', section, kpi: kpiObj })
    });
    const res = await r.json();
    return { ok: res.ok === true, error: res.error || null };
  } catch(e) { return { ok: false, error: e.message }; }
}
