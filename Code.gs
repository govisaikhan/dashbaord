/**
 * ═══════════════════════════════════════════════════════════════════
 *  БАЙГУУЛЛАГЫН ДАШБОАРД — Google Apps Script Backend (v3)
 * ═══════════════════════════════════════════════════════════════════
 *
 *  Хэлтэс тус бүрийн Staff/Employees блокийг автоматаар тоолж,
 *  Home-ийн нийт ажилтан динамикаар нэгтгэгддэг болсон.
 *
 *  АШИГЛАХ АРГА:
 *  1. script.google.com → шинэ төсөл → энэ кодыг Code.gs-д хуулах
 *  2. SHEET_ID болон API_KEY-г солих
 *  3. createAllSheets() нэг удаа ажиллуулах
 *  4. Deploy → New deployment → Web app → Execute as: Me, Access: Anyone
 *
 * ═══════════════════════════════════════════════════════════════════
 */

// ══ ТОХИРГОО ══
const SHEET_ID = 'YOUR_SHEET_ID_HERE';
const API_KEY  = 'YOUR_API_KEY_HERE';
const CACHE_SECONDS = 60;

const DEPTS = ['Home', 'HR', 'Legal', 'IT', 'Finance', 'Asset', 'Construction', 'PM', 'Land'];

// Хэлтэс бүрийн дэлгэрэнгүй мэдээлэл (home aggregation-д хэрэглэгдэнэ)
const DEPT_META = {
  hr:           { name: 'Хүний нөөц',   icon: '👥',  color: '#2dd4a0',
                  progressKey: 'performance' },
  legal:        { name: 'Хуулийн',      icon: '⚖️',  color: '#4f8ef7',
                  progressKey: 'complianceRate' },
  it:           { name: 'МТ',           icon: '💻',  color: '#a78bfa',
                  progressKey: 'uptimePercent' },
  finance:      { name: 'Санхүү',       icon: '💰',  color: '#f5a623',
                  progressKey: 'margin' },
  asset:        { name: 'Хөрөнгийн',   icon: '🏛️', color: '#2dd4a0',
                  progressKey: 'utilRate' },
  construction: { name: 'Барилга',      icon: '🏗️', color: '#e05c5c',
                  progressKey: 'completionAvg' },
  pm:           { name: 'Төсөл',        icon: '📋',  color: '#2dd4a0',
                  progressKey: 'onTimeRate' },
  land:         { name: 'Газар',        icon: '🗺️', color: '#f472b6',
                  progressKey: 'occupancyRate' },
};


// ═══════════════════════════════════════════════════════════════════
//  HTTP Endpoints
// ═══════════════════════════════════════════════════════════════════

function doGet(e) {
  const params = (e && e.parameter) || {};

  if (params.key !== API_KEY) {
    return jsonResponse({ error: 'Unauthorized', ok: false });
  }

  const section = (params.section || 'all').toLowerCase();
  const cache = CacheService.getScriptCache();
  const cacheKey = 'data_' + section;
  const cached = cache.get(cacheKey);
  if (cached && params.refresh !== '1') {
    return jsonResponse(JSON.parse(cached));
  }

  try {
    let data;

    if (section === 'all') {
      // Бүх хэлтсийн мэдээлэл уншиж, Home-ийг нэгтгэнэ
      data = { ok: true, updatedAt: new Date().toISOString() };
      DEPTS.forEach(name => {
        data[name.toLowerCase()] = readSheet(name);
      });
      data.home = aggregateHome(data);

    } else if (section === 'home') {
      // Home-ийг нэгтгэхийн тулд бусад бүх хэлтсийг уншина
      const allData = {};
      DEPTS.forEach(name => { allData[name.toLowerCase()] = readSheet(name); });
      data = { ok: true, updatedAt: new Date().toISOString() };
      data.home = aggregateHome(allData);

    } else if (section === 'permissions') {
      // Cache-д хийхгүй — үргэлж шинэ уншина
      const raw = PropertiesService.getScriptProperties().getProperty('user_permissions');
      return jsonResponse({ ok: true, permissions: raw ? JSON.parse(raw) : null });

    } else if (section === 'pm_files') {
      // Drive фолдероос файлын жагсаалт — cache хийхгүй
      const folder = getPMFolder();
      const files = [];
      const iter = folder.getFiles();
      while (iter.hasNext()) {
        const f = iter.next();
        files.push({
          id:       f.getId(),
          name:     f.getName(),
          size:     f.getSize(),
          mimeType: f.getMimeType(),
          modified: f.getLastUpdated().toISOString(),
          url:      f.getUrl(),
          embedUrl: 'https://drive.google.com/file/d/' + f.getId() + '/preview'
        });
      }
      files.sort((a, b) => new Date(b.modified) - new Date(a.modified));
      return jsonResponse({ ok: true, files });

    } else if (section === 'dept_files') {
      const dept = (params.dept || '').toLowerCase();
      if (!dept) return jsonResponse({ ok: false, error: 'dept param missing' });
      const folder = getDeptFolder(dept);
      const files = [];
      const iter = folder.getFiles();
      while (iter.hasNext()) {
        const f = iter.next();
        files.push({
          id:       f.getId(),
          name:     f.getName(),
          size:     f.getSize(),
          mimeType: f.getMimeType(),
          modified: f.getLastUpdated().toISOString(),
          url:      f.getUrl(),
          embedUrl: 'https://drive.google.com/file/d/' + f.getId() + '/preview'
        });
      }
      files.sort((a, b) => new Date(b.modified) - new Date(a.modified));
      return jsonResponse({ ok: true, files });

    } else {
      const sheetName = DEPTS.find(d => d.toLowerCase() === section);
      if (!sheetName) {
        return jsonResponse({ ok: false, error: 'Unknown section: ' + section });
      }
      data = { ok: true, updatedAt: new Date().toISOString() };
      data[section] = readSheet(sheetName);
    }

    cache.put(cacheKey, JSON.stringify(data), CACHE_SECONDS);
    return jsonResponse(data);

  } catch (err) {
    return jsonResponse({ ok: false, error: String(err), stack: err.stack });
  }
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); }
  catch { return jsonResponse({ ok: false, error: 'Invalid JSON' }); }

  if (body.key !== API_KEY) {
    return jsonResponse({ ok: false, error: 'Unauthorized' });
  }

  try {
    if (body.action === 'append') {
      appendToBlock(body.section, body.block, body.row);
      const sc = CacheService.getScriptCache();
      sc.remove('data_' + body.section.toLowerCase());
      sc.remove('data_home');
      sc.remove('data_all');
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateKPI') {
      updateKPIValues(body.section, body.kpi);
      const sc = CacheService.getScriptCache();
      sc.remove('data_' + body.section.toLowerCase());
      sc.remove('data_home');
      sc.remove('data_all');
      return jsonResponse({ ok: true });
    }

    if (body.action === 'setPermissions') {
      PropertiesService.getScriptProperties().setProperty(
        'user_permissions', JSON.stringify(body.permissions)
      );
      return jsonResponse({ ok: true });
    }

    if (body.action === 'initUpload') {
      const uploadId = Utilities.getUuid();
      const temp = getPMTempFolder();
      temp.createFolder(uploadId);
      PropertiesService.getScriptProperties().setProperty(
        'pmup_' + uploadId,
        JSON.stringify({ name: body.name, mimeType: body.mimeType, total: body.totalChunks, received: 0, dept: body.dept || 'pm' })
      );
      return jsonResponse({ ok: true, uploadId });
    }

    if (body.action === 'uploadChunk') {
      const key = 'pmup_' + body.uploadId;
      const rawMeta = PropertiesService.getScriptProperties().getProperty(key);
      if (!rawMeta) return jsonResponse({ ok: false, error: 'Upload session not found' });
      const meta = JSON.parse(rawMeta);

      // Save this chunk as a temp file
      const decoded = Utilities.base64Decode(body.data);
      const temp = getPMTempFolder();
      const subs = temp.getFoldersByName(body.uploadId);
      if (!subs.hasNext()) return jsonResponse({ ok: false, error: 'Upload folder missing' });
      const sub = subs.next();
      sub.createFile(Utilities.newBlob(decoded, 'application/octet-stream', String(body.chunkIndex)));
      meta.received++;

      if (meta.received >= meta.total) {
        // All chunks received — combine bytes and create final file
        const chunks = [];
        let totalBytes = 0;
        for (let i = 0; i < meta.total; i++) {
          const fi = sub.getFilesByName(String(i));
          if (fi.hasNext()) {
            const bytes = fi.next().getBlob().getBytes();
            chunks.push(bytes);
            totalBytes += bytes.length;
          }
        }
        if (chunks.length < meta.total) {
          return jsonResponse({ ok: false, error: 'Файлын хэсэг дутуу: ' + chunks.length + '/' + meta.total + '. Дахин оролдоно уу.' });
        }
        const combined = new Array(totalBytes);
        let off = 0;
        for (let i = 0; i < chunks.length; i++) {
          const c = chunks[i];
          for (let j = 0; j < c.length; j++) combined[off++] = c[j];
        }
        const blob = Utilities.newBlob(combined, meta.mimeType, meta.name);
        const file = getDeptFolder(meta.dept || 'pm').createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        // Cleanup temp folder and property
        sub.setTrashed(true);
        PropertiesService.getScriptProperties().deleteProperty(key);
        const id = file.getId();
        return jsonResponse({ ok: true, done: true, id, url: file.getUrl(), embedUrl: 'https://drive.google.com/file/d/' + id + '/preview' });
      }

      PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(meta));
      return jsonResponse({ ok: true, done: false });
    }

    if (body.action === 'uploadFile') {
      const folder = getDeptFolder(body.dept || 'pm');
      const decoded = Utilities.base64Decode(body.data);
      const blob = Utilities.newBlob(decoded, body.mimeType || 'application/octet-stream', body.name);
      const file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      const id = file.getId();
      return jsonResponse({
        ok:       true,
        id,
        name:     file.getName(),
        url:      file.getUrl(),
        embedUrl: 'https://drive.google.com/file/d/' + id + '/preview'
      });
    }

    if (body.action === 'deleteFile') {
      DriveApp.getFileById(body.fileId).setTrashed(true);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}


// ═══════════════════════════════════════════════════════════════════
//  Home нэгтгэл — бүх хэлтсийн ажилтан, гүйцэтгэлийг автоматаар нэгтгэх
// ═══════════════════════════════════════════════════════════════════

/**
 * Бүх хэлтсийн өгөгдлөөс Home-ийн нийт тойм автоматаар тооцно.
 * - totalEmployees  = бүх хэлтсийн ажилтны нийлбэр
 * - depts array     = хэлтэс бүрийн ажилтан + гүйцэтгэл
 */
function aggregateHome(allData) {
  const homeSheet = allData.home || {};
  const baseKpis  = (homeSheet.kpis || {});

  const deptKeys = Object.keys(DEPT_META);
  let totalEmployees = 0;
  let totalProgress  = 0;

  const depts = deptKeys.map(key => {
    const d     = allData[key] || {};
    const kpis  = d.kpis || {};
    const meta  = DEPT_META[key];

    // Ажилтны тоо: KPI дотрын утга эсвэл staff блокийн мөрийн тоо
    let empCount = parseInt(kpis.totalEmployees || kpis.employees || 0);
    const staffBlock = d.staff || d.employees || d.workers || d.personnel;
    if (!empCount && Array.isArray(staffBlock)) {
      empCount = staffBlock.length;
    }
    totalEmployees += empCount;

    // Гүйцэтгэлийн хувь
    const PROGRESS_FALLBACKS = [
      meta.progressKey,
      'performance', 'completionAvg', 'onTimeRate',
      'uptimePercent', 'complianceRate', 'occupancyRate', 'progress'
    ];
    let progress = 0;
    for (const pk of PROGRESS_FALLBACKS) {
      const v = parseFloat(kpis[pk] || 0);
      if (v > 0) { progress = Math.round(v); break; }
    }
    totalProgress += progress;

    return {
      key,
      name:      meta.name,
      icon:      meta.icon,
      color:     meta.color,
      employees: empCount,
      progress,
      kpis
    };
  });

  const avgProgress = deptKeys.length ? Math.round(totalProgress / deptKeys.length) : 0;

  // Home KPI-г шинэчлэх: totalEmployees нь бодит тоолсон утга,
  // бусад (budget, performance, projects) нь Home sheet-ийн утга
  const newKpis = Object.assign({}, baseKpis, {
    totalEmployees,
    totalDepts:  deptKeys.length,
    performance: baseKpis.performance || avgProgress,
  });

  return Object.assign({}, homeSheet, { kpis: newKpis, depts });
}


// ═══════════════════════════════════════════════════════════════════
//  Sheet Reader
// ═══════════════════════════════════════════════════════════════════

function readSheet(sheetName) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sh = ss.getSheetByName(sheetName);
  if (!sh) { console.warn('Sheet not found: ' + sheetName); return {}; }

  const values = sh.getDataRange().getValues();
  const result = {};
  let i = 0;

  while (i < values.length) {
    const cell = String(values[i][0] || '').trim();

    if (cell.startsWith('##')) {
      const blockName = cell.replace(/^##+\s*/, '').trim();
      if (!blockName) { i++; continue; }

      const lowerName = blockName.toLowerCase();
      i++;

      const rows = [];
      while (i < values.length) {
        const next = String(values[i][0] || '').trim();
        if (next.startsWith('##')) break;
        if (values[i].every(c => c === '' || c === null)) { i++; continue; }
        rows.push(values[i]);
        i++;
      }

      if (rows.length === 0) continue;

      if (lowerName === 'kpi' || lowerName === 'kpis') {
        const kpis = {};
        rows.forEach(r => {
          const key = String(r[0] || '').trim();
          if (key && key.toLowerCase() !== 'key') {
            kpis[key] = formatCell(r[1]);
          }
        });
        result.kpis = kpis;
      } else {
        const headers  = rows[0].map(h => String(h || '').trim());
        const dataRows = [];
        for (let r = 1; r < rows.length; r++) {
          const obj = {};
          for (let c = 0; c < headers.length; c++) {
            if (headers[c]) obj[headers[c]] = formatCell(rows[r][c]);
          }
          if (Object.values(obj).some(v => v !== '' && v !== null)) {
            dataRows.push(obj);
          }
        }
        result[camelCase(blockName)] = dataRows;
      }
    } else {
      i++;
    }
  }

  // ── АВТОМАТААР: staff блокийн мөр тоологдно ──
  // KPI-д totalEmployees тодорхойлоогүй бол staff/employees блокоос тооцно
  const STAFF_BLOCK_NAMES = ['staff', 'employees', 'workers', 'personnel'];
  for (const bn of STAFF_BLOCK_NAMES) {
    if (Array.isArray(result[bn]) && result[bn].length > 0) {
      if (!result.kpis) result.kpis = {};
      result.kpis.totalEmployees = result[bn].length;
      break;
    }
  }

  return result;
}


// ═══════════════════════════════════════════════════════════════════
//  Helpers
// ═══════════════════════════════════════════════════════════════════

function formatCell(v) {
  if (v instanceof Date) {
    const y = v.getFullYear();
    const m = String(v.getMonth() + 1).padStart(2, '0');
    const d = String(v.getDate()).padStart(2, '0');
    return y + '.' + m + '.' + d;
  }
  return v;
}

function camelCase(s) {
  return s.toLowerCase()
    .replace(/[^a-zа-яA-ZА-Я0-9]+(.)/g, (_, c) => c.toUpperCase())
    .replace(/^./, c => c.toLowerCase());
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// PM хэлтсийн танилцуулга хадгалах Drive фолдер (автоматаар үүсгэнэ)
const PM_PRESENTATIONS_FOLDER = 'PM Presentations';

function getPMFolder() {
  const it = DriveApp.getFoldersByName(PM_PRESENTATIONS_FOLDER);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(PM_PRESENTATIONS_FOLDER);
}

// Хэлтэс бүрийн файл хадгалах Drive фолдер — "Dashboard Files / {dept}"
function getDeptFolder(dept) {
  const ROOT = 'Dashboard Files';
  let root;
  const ri = DriveApp.getFoldersByName(ROOT);
  root = ri.hasNext() ? ri.next() : DriveApp.createFolder(ROOT);
  const label = dept.toUpperCase();
  const di = root.getFoldersByName(label);
  return di.hasNext() ? di.next() : root.createFolder(label);
}

// Chunk байршуулалтын түр фолдер (PM Presentations/_upload_temp)
function getPMTempFolder() {
  const pm = getPMFolder();
  const it = pm.getFoldersByName('_upload_temp');
  return it.hasNext() ? it.next() : pm.createFolder('_upload_temp');
}

/**
 * KPI блокийн утгыг шинэчлэх.
 * Байгаа мөрийг олж value баганыг солино; олдохгүй бол шинэ мөр нэмнэ.
 * POST action='updateKPI': { section, kpi: {key: value, ...} }
 */
function updateKPIValues(sheetName, kpiObj) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sh = ss.getSheetByName(sheetName);
  if (!sh) throw new Error('Sheet not found: ' + sheetName);

  const values = sh.getDataRange().getValues();
  let kpiStart = -1, kpiEnd = values.length;

  for (let i = 0; i < values.length; i++) {
    const cell = String(values[i][0] || '').trim().toUpperCase();
    if (cell === '## KPI' || cell === '##KPI' || cell === '## KPIS') {
      kpiStart = i;
    } else if (kpiStart >= 0 && String(values[i][0] || '').trim().startsWith('##')) {
      kpiEnd = i;
      break;
    }
  }

  if (kpiStart < 0) throw new Error('KPI block not found in: ' + sheetName);

  const updatedKeys = new Set();
  for (let i = kpiStart + 2; i < kpiEnd; i++) {
    const key = String(values[i][0] || '').trim();
    if (key && kpiObj[key] !== undefined && kpiObj[key] !== '') {
      sh.getRange(i + 1, 2).setValue(kpiObj[key]);
      updatedKeys.add(key);
    }
  }

  for (const key in kpiObj) {
    if (!updatedKeys.has(key) && kpiObj[key] !== '') {
      sh.insertRowBefore(kpiEnd + 1);
      sh.getRange(kpiEnd + 1, 1, 1, 2).setValues([[key, kpiObj[key]]]);
      kpiEnd++;
    }
  }
}

/**
 * Блок доторх хүснэгтэд мөр нэмэх.
 * POST action='append': { section, block, row: {col: val, ...} }
 */
function appendToBlock(sheetName, blockName, rowObj) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sh = ss.getSheetByName(sheetName);
  if (!sh) throw new Error('Sheet not found: ' + sheetName);

  const values = sh.getDataRange().getValues();
  let blockStart = -1, headerRow = -1, nextBlockRow = values.length;

  for (let i = 0; i < values.length; i++) {
    const cell = String(values[i][0] || '').trim();
    if (cell.replace(/^##+\s*/, '').trim() === blockName) {
      blockStart = i;
      headerRow  = i + 1;
    } else if (blockStart >= 0 && cell.startsWith('##')) {
      nextBlockRow = i;
      break;
    }
  }

  if (headerRow < 0) throw new Error('Block not found: ' + blockName);

  const headers = values[headerRow].map(h => String(h || '').trim());
  const newRow  = headers.map(h => (rowObj[h] !== undefined ? rowObj[h] : ''));

  sh.insertRowBefore(nextBlockRow + 1);
  sh.getRange(nextBlockRow + 1, 1, 1, newRow.length).setValues([newRow]);
}


// ═══════════════════════════════════════════════════════════════════
//  Template creator
// ═══════════════════════════════════════════════════════════════════

function createAllSheets() {
  const ss = SpreadsheetApp.openById(SHEET_ID);

  // Home: totalEmployees нь aggregateHome-оос тооцогдоно, тиймээс 0 болгоно
  createSheet(ss, 'Home', [
    ['## KPI'],
    ['key', 'value'],
    ['totalDepts', 8],
    ['budget', '4.2B'],
    ['performance', 82],
    ['projects', 34],
    [],
    ['## Depts'],
    ['key', 'name', 'icon', 'employees', 'progress'],
    ['hr', 'Хүний нөөц', '👥', 0, 0],
    ['legal', 'Хуулийн', '⚖️', 0, 0],
    ['it', 'МТ', '💻', 0, 0],
    ['finance', 'Санхүү', '💰', 0, 0],
    ['asset', 'Хөрөнгийн', '🏛️', 0, 0],
    ['construction', 'Барилга', '🏗️', 0, 0],
    ['pm', 'Төсөл', '📋', 0, 0],
    ['land', 'Газар', '🗺️', 0, 0],
  ]);

  createSheet(ss, 'HR', [
    ['## KPI'],
    ['key', 'value'],
    ['turnover', 4.2],
    ['avgSalary', 2850000],
    ['attendance', 96.2],
    ['openPositions', 8],
    ['performance', 85],
    ['dkpi_hn_emp', 5],    ['dkpi_hn_hc', 6],    ['dkpi_hn_perf', 94],  ['dkpi_hn_train', 100], ['dkpi_hn_att', 98],  ['dkpi_hn_sal', 26],
    ['dkpi_legal_emp', 18], ['dkpi_legal_hc', 20], ['dkpi_legal_perf', 88], ['dkpi_legal_train', 94], ['dkpi_legal_att', 97], ['dkpi_legal_sal', 95],
    ['dkpi_it_emp', 31],   ['dkpi_it_hc', 32],   ['dkpi_it_perf', 96],  ['dkpi_it_train', 91],  ['dkpi_it_att', 96],  ['dkpi_it_sal', 180],
    ['dkpi_fin_emp', 12],  ['dkpi_fin_hc', 14],  ['dkpi_fin_perf', 86], ['dkpi_fin_train', 100], ['dkpi_fin_att', 97], ['dkpi_fin_sal', 68],
    ['dkpi_asset_emp', 19], ['dkpi_asset_hc', 20], ['dkpi_asset_perf', 81], ['dkpi_asset_train', 84], ['dkpi_asset_att', 94], ['dkpi_asset_sal', 78],
    ['dkpi_const_emp', 35], ['dkpi_const_hc', 38], ['dkpi_const_perf', 61], ['dkpi_const_train', 78], ['dkpi_const_att', 92], ['dkpi_const_sal', 140],
    ['dkpi_pm_emp', 28],   ['dkpi_pm_hc', 30],   ['dkpi_pm_perf', 87],  ['dkpi_pm_train', 89],  ['dkpi_pm_att', 95],  ['dkpi_pm_sal', 118],
    ['dkpi_land_emp', 22], ['dkpi_land_hc', 24], ['dkpi_land_perf', 76], ['dkpi_land_train', 82], ['dkpi_land_att', 95], ['dkpi_land_sal', 87],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'department', 'startDate', 'attendance', 'performance', 'status'],
    ['001', 'Ц. Бат', 'Гүйцэтгэх захирал', 'Удирдлага', '2020.03.15', 98, 95, 'Идэвхтэй'],
    ['002', 'Д. Уянга', 'Ахлах нягтлан', 'Санхүү', '2021.07.01', 95, 88, 'Идэвхтэй'],
    ['003', 'Б. Мөнх', 'Систем инженер', 'МТ', '2022.01.10', 97, 92, 'Идэвхтэй'],
    [],
    ['## Payroll'],
    ['employee', 'position', 'base', 'bonus', 'reward', 'insurance', 'tax', 'netSalary'],
    ['Б. Болд', 'Захирал', '₮12M', '₮2.5M', '₮1.5M', '₮1.6M', '₮1.3M', '₮13.1M'],
    [],
    ['## Training'],
    ['title', 'trainer', 'participants', 'date', 'status'],
    ['Leadership хөтөлбөр', 'External', 15, '2026.02.20', 'Дууссан'],
    ['Excel ахисан түвшин', 'Internal', 22, '2026.03.15', 'Явагдаж байна'],
    [],
    ['## Recruiting'],
    ['position', 'department', 'openedDate', 'applicants', 'status'],
    ['Бизнес аналист', 'Санхүү', '2026.03.01', 12, 'Нээлттэй'],
    ['DevOps инженер', 'МТ', '2026.03.10', 8, 'Нээлттэй'],
    [],
    ['## Orders'],
    ['id', 'title', 'type', 'date', 'responsible', 'deadline', 'status'],
    ['ТШ-2025-001', 'Ажилтнуудын цалингийн шинэчлэл', 'Тушаал', '2025.01.10', 'Б. Болд', '2025.02.10', 'Гүйцэтгэсэн'],
    [],
    ['## Archive'],
    ['id', 'name', 'category', 'retention', 'archivedDate', 'location', 'status'],
    ['А-2025-001', '2024 оны жилийн тайлан', 'Захиргааны', 'Байнгын', '2025.01.15', 'Шүүгээ 3-А', 'Архивлагдсан'],
    [],
    ['## Procurement'],
    ['id', 'item', 'dept', 'planned', 'tenderType', 'deadline', 'status'],
    ['ХА-2025-001', 'Оффисын тоног төхөөрөмж', 'ХН', '₮18.5M', 'Шууд худалдан авалт', '2025.02.28', 'Гүйцэтгэсэн'],
    [],
    ['## Resolutions'],
    ['id', 'title', 'dept', 'approvedDate', 'deadline', 'progress', 'status'],
    ['ТШ-2025-001', 'Ажилтны гүйцэтгэлийн үнэлгээний журам', 'ХН', '2025.01.10', '2025.02.28', 100, 'Биелэгдсэн'],
    [],
    ['## Reports'],
    ['name', 'dept', 'frequency', 'lastReport', 'nextReport', 'responsible', 'status'],
    ['Ажилтны гүйцэтгэлийн тайлан', 'ХН', 'Улирал бүр', '2025.01.31', '2025.04.30', 'Д. Сарнай', 'Цагтаа'],
    [],
    ['## Letters'],
    ['id', 'content', 'fromTo', 'date', 'direction', 'responsible', 'status'],
    ['З-2025-041', 'Хамтын ажиллагааны санал', 'МТ хэлтэс', '2025.03.10', 'Дотоод', 'Д. Сарнай', 'Шийдвэрлэсэн'],
    [],
    ['## Suppliers'],
    ['id', 'name', 'category', 'contractAmount', 'contractStart', 'contractEnd', 'rating', 'status'],
    ['Н-001', 'МикроТех ХХК', 'Тоног төхөөрөмж', '₮42M', '2024.01.01', '2025.12.31', 'A', 'Идэвхтэй'],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['movement', 'Ажилд орсон', 3, 5, 6, 8],
    ['movement', 'Чөлөөлөгдсөн', 1, 2, 1, 2],
    ['payroll', 'Цалингийн зардал', 210, 215, 218, 222],
  ]);

  createSheet(ss, 'Legal', [
    ['## KPI'],
    ['key', 'value'],
    ['activeContracts', 21],
    ['disputes', 6],
    ['wonCases', 14],
    ['complianceRate', 94],
    ['performance', 72],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'startDate', 'status'],
    ['L-001', 'Г. Нарантуяа', 'Ахлах хуульч', '2019.06.01', 'Идэвхтэй'],
    ['L-002', 'С. Болд', 'Хуульч', '2021.03.15', 'Идэвхтэй'],
    [],
    ['## Contracts'],
    ['num', 'name', 'type', 'party', 'amount', 'currency', 'start', 'end', 'lawyer', 'status', 'notes'],
    ['2026-001', 'Гэрээт ажил', 'Үндсэн', 'ABC ХХК', '50M', '₮', '2026.01.15', '2026.12.31', 'Н.Оюун', 'Идэвхтэй', ''],
    ['2026-002', 'Ханган нийлүүлэлт', 'Худалдан авалт', 'XYZ ХХК', '120M', '₮', '2026.02.01', '2027.02.01', 'С.Болд', 'Идэвхтэй', ''],
    [],
    ['## Disputes'],
    ['caseNo', 'title', 'type', 'party', 'amount', 'lawyer', 'filed', 'side', 'status', 'notes'],
    ['М-001', 'Гэрээний зөрчил — Барилга', 'Гэрээний', 'А Компани', '85', 'Н.Оюун', '2025.10.01', 'Хариуцагч', 'Шүүхэд', ''],
    [],
    ['## Compliance'],
    ['docId', 'name', 'type', 'scope', 'approvedDate', 'approvedBy', 'validUntil', 'status', 'notes'],
    ['ДЖ-2025-001', 'Ажилтны ёс зүйн дүрэм', 'Дүрэм', 'Байгууллагын', '2025.01.08', 'ХН, Хуулийн', '2027.01.08', 'Хүчинтэй', ''],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['cases', 'Гэрээ', 12, 15, 18, 21],
    ['cases', 'Маргаан', 3, 5, 4, 6],
    ['cases', 'Шийдвэрлэсэн', 10, 12, 14, 13],
    ['costs', 'Зардал', 45, 48, 52, 55],
  ]);

  createSheet(ss, 'IT', [
    ['## KPI'],
    ['key', 'value'],
    ['openTickets', 31],
    ['resolvedThisMonth', 187],
    ['avgResolutionHours', 4.2],
    ['uptimePercent', 99.7],
    ['performance', 92],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'startDate', 'status'],
    ['I-001', 'Б. Мөнх', 'Ахлах инженер', '2022.01.10', 'Идэвхтэй'],
    ['I-002', 'О. Эрдэнэ', 'Сүлжээний инженер', '2023.05.01', 'Идэвхтэй'],
    [],
    ['## Tickets'],
    ['id', 'title', 'category', 'priority', 'requester', 'assignee', 'created', 'status', 'notes'],
    ['T-1001', 'VPN холболт тасарсан', 'Сүлжээ', 'Өндөр', 'Д.Уянга', 'Б.Мөнх', '2026.04.20', 'Шийдвэрлэгдсэн', ''],
    ['T-1002', 'Принтер ажилладаггүй', 'Төхөөрөмж', 'Дунд', 'А.Сувд', 'Б.Мөнх', '2026.04.21', 'Нээлттэй', ''],
    [],
    ['## Calls'],
    ['callId', 'dateTime', 'phone', 'agent', 'category', 'duration', 'outcome', 'status'],
    ['D-4891', '2025.03.20 09:14', '+976-9911-2233', 'Б.Энхжин', 'Техникийн дэмжлэг', '6:24 мин', 'Шийдвэрлэгдсэн', 'Дууссан'],
    [],
    ['## Posts'],
    ['title', 'date', 'reach', 'likes', 'comments', 'shares', 'status'],
    ['Шинэ оффис нээллээ!', '2025.05.01', '8420', '312', '48', '97', 'Нийтлэгдсэн'],
    [],
    ['## Reels'],
    ['title', 'category', 'duration', 'publishDate', 'views', 'likes', 'shares', 'status'],
    ['Шинэ оффисын танилцуулга', 'Танилцуулга', '0:45', '2025.05.01', '28400', '1240', '890', 'Нийтлэгдсэн'],
    [],
    ['## Posters'],
    ['name', 'type', 'size', 'designer', 'date', 'impression', 'ctr', 'status'],
    ['Шинэ оффис нээлтийн зар', 'Мэдэгдэл', '1080×1080', 'Б.Нарангэрэл', '2025.05.01', '14200', '5.8%', 'Нийтлэгдсэн'],
    [],
    ['## Systems'],
    ['name', 'type', 'status', 'lastCheck'],
    ['ERP сервер', 'Production', 'Идэвхтэй', '2026.04.24'],
    ['Mail сервер', 'Production', 'Идэвхтэй', '2026.04.24'],
    [],
    ['## Licenses'],
    ['software', 'count', 'expiry', 'cost'],
    ['Microsoft 365', 150, '2026.12.31', '45M'],
    ['Adobe CC', 25, '2026.09.30', '18M'],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['tickets', 'Хүсэлт', 145, 162, 138, 175],
    ['tickets', 'Шийдвэрлэсэн', 140, 158, 135, 171],
    ['cost', 'Зардал', 88, 92, 95, 98],
  ]);

  createSheet(ss, 'Finance', [
    ['## KPI'],
    ['key', 'value'],
    ['revenue', '4.2B'],
    ['expenses', '3.1B'],
    ['profit', '1.1B'],
    ['margin', 26.2],
    ['performance', 74],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'startDate', 'status'],
    ['F-001', 'Д. Уянга', 'Ахлах нягтлан', '2021.07.01', 'Идэвхтэй'],
    ['F-002', 'Э. Мягмар', 'Санхүүч', '2022.09.01', 'Идэвхтэй'],
    [],
    ['## Pnl'],
    ['item', 'q1', 'q2', 'q3', 'q4'],
    ['Орлого', 1050000000, 1100000000, 1150000000, 900000000],
    ['Зардал', 780000000, 820000000, 850000000, 650000000],
    ['Ашиг', 270000000, 280000000, 300000000, 250000000],
    [],
    ['## Budget'],
    ['category', 'dept', 'planned', 'actual', 'quarter', 'year', 'status', 'notes'],
    ['Цалин, хөдөлмөрийн хөлс', 'Бүгд', '450', '438', 'Жилийн нийт', '2025', 'Хэвийн', ''],
    ['МТ зардал', 'МТ', '95', '98', 'Жилийн нийт', '2025', 'Хэтэрсэн', ''],
    ['Барилга, засвар', 'Барилга', '320', '290', 'Жилийн нийт', '2025', 'Хэвийн', ''],
    [],
    ['## Transactions'],
    ['txnId', 'date', 'desc', 'amount', 'type', 'category', 'notes'],
    ['TXN-25133', '2026.04.15', 'Компьютер худалдан авалт', '-12.5', 'Зардал', 'МТ', ''],
    ['TXN-25134', '2026.04.16', 'Захиалгын орлого', '+85', 'Орлого', 'Үйл ажиллагаа', ''],
    [],
    ['## Reports'],
    ['name', 'type', 'date', 'responsible', 'period', 'status', 'notes'],
    ['2025 IV улирлын санхүүгийн тайлан', 'Улирал', '2026.01.15', 'Ерөнхий нягтлан', '2025 IV улирал', 'Батлагдсан', ''],
    ['Татварын тайлан 2025', 'Татвар', '2026.02.15', 'Нягтлан бодогч', '2025 он', 'Тушаасан', ''],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['incomeVsExpense', 'Орлого', 280, 310, 295, 320],
    ['incomeVsExpense', 'Зардал', 245, 270, 260, 290],
    ['cashflow', 'Үйл ажиллагаа', 42, 48, 38, 45],
    ['cashflow', 'Хөрөнгө оруулалт', -18, -24, -32, -28],
    ['cashflow', 'Санхүүжилт', -8, -10, -6, -9],
  ]);

  createSheet(ss, 'Asset', [
    ['## KPI'],
    ['key', 'value'],
    ['totalAssets', '2.8B'],
    ['itemCount', 342],
    ['maintenanceMonth', '12M'],
    ['depreciationYear', '280M'],
    ['performance', 88],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'startDate', 'status'],
    ['A-001', 'Н. Сүрэн', 'Хөрөнгийн менежер', '2020.04.01', 'Идэвхтэй'],
    ['A-002', 'Х. Баяр', 'Нягтлан', '2023.01.15', 'Идэвхтэй'],
    [],
    ['## Items'],
    ['id', 'name', 'category', 'value', 'location', 'status'],
    ['AS-001', 'Dell Server R740', 'Сервер', 15000000, 'Дата төв', 'Идэвхтэй'],
    ['AS-002', 'Toyota Prius', 'Тээврийн хэрэгсэл', 35000000, 'Гараж', 'Идэвхтэй'],
    [],
    ['## Maintenance'],
    ['ticketId', 'assetId', 'assetName', 'type', 'contractor', 'cost', 'startDate', 'duration', 'status', 'notes'],
    ['M-0121', 'A-0045', 'Toyota Prado', 'Ерөнхий үйлчилгээ', 'Toyota зочид', 850000, '2026.01.10', '2 өдөр', 'Дуусгасан', ''],
    [],
    ['## Depreciation'],
    ['category', 'originalValue', 'lifespan', 'depRate', 'accumulated', 'annualDep', 'bookValue', 'status'],
    ['Барилга, байгууламж', 4200, '40 жил', '2.5%', 420, 210, 3780, 'Идэвхтэй'],
    [],
    ['## AssetContracts'],
    ['code', 'name', 'type', 'party', 'amount', 'start', 'end', 'specialist', 'status'],
    ['HC-2026-001', 'Захиргааны барилгын түрээс', 'Түрээс', 'А Properties ХХК', 120, '2026.01.01', '2028.12.31', 'Б. Болд', 'Хүчинтэй'],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['maintenance', 'Засварын зардал', 92, 105, 98, 117],
  ]);

  createSheet(ss, 'Construction', [
    ['## KPI'],
    ['key', 'value'],
    ['activeProjects', 35],
    ['completionAvg', 61],
    ['totalBudget', '1.2B'],
    ['onSchedule', 28],
    ['performance', 61],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'startDate', 'status'],
    ['C-001', 'Д. Батбаяр', 'Ахлах инженер', '2019.03.01', 'Идэвхтэй'],
    ['C-002', 'Х. Ганбаатар', 'Инспектор', '2021.08.01', 'Идэвхтэй'],
    [],
    ['## Objects'],
    ['code', 'name', 'client', 'start', 'end', 'progress', 'status'],
    ['OBJ-01', 'Оффисын барилга', 'ABC ХХК', '2026.01.15', '2026.12.31', 45, 'Явагдаж буй'],
    ['OBJ-02', 'Зочид буудал', 'XYZ ХХК', '2025.09.01', '2026.09.30', 78, 'Явагдаж буй'],
    [],
    ['## Progress'],
    ['name', 'planned', 'actual', 'risk', 'deadline', 'responsible', 'nextCheck', 'status', 'notes'],
    ['Захиргааны байр', 90, 78, 'Материал хүлээлт', '2025.06.30', 'Р. Ганзориг', '2026.04.28', 'Хоцрогдол', ''],
    [],
    ['## Contracts'],
    ['code', 'name', 'subcontractor', 'amount', 'start', 'end', 'paid', 'balance', 'status'],
    ['BC-2024-01', 'Захиргааны байр', 'А ХХК', 420, '2024.03.01', '2025.06.30', 328, 92, 'Явагдаж байна'],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['progress', 'Гүйцэтгэл %', 35, 48, 55, 61],
  ]);

  createSheet(ss, 'PM', [
    ['## KPI'],
    ['key', 'value'],
    ['totalProjects', 34],
    ['completed', 22],
    ['delayed', 2],
    ['totalEmployees', 28],
    ['totalBudget', '1.2T'],
    ['spent', 720],
    ['milestones', 142],
    ['risks', 22],
    ['performance', 80],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'startDate', 'status'],
    ['P-001', 'Д. Саран', 'Ахлах PM', '2020.06.01', 'Идэвхтэй'],
    ['P-002', 'У. Анхбаяр', 'PM', '2022.11.01', 'Идэвхтэй'],
    [],
    ['## Projects'],
    ['code', 'name', 'manager', 'start', 'deadline', 'progress', 'status'],
    ['PRJ-001', 'ERP нэвтрүүлэлт', 'Б.Мөнх', '2026.01.10', '2026.06.30', 65, 'Идэвхтэй'],
    ['PRJ-002', 'Website шинэчлэл', 'Д.Саран', '2026.03.01', '2026.05.15', 40, 'Идэвхтэй'],
    [],
    ['## Resources'],
    ['name', 'role', 'allocation', 'project'],
    ['Б.Мөнх', 'Project Manager', 100, 'PRJ-001'],
    ['Д.Саран', 'PM', 80, 'PRJ-002'],
    [],
    ['## Risks'],
    ['project', 'description', 'probability', 'impact', 'mitigation'],
    ['PRJ-001', 'Төсвийн хэтрэлт', 6, 8, 'Нэмэлт хяналт'],
    [],
    ['## Milestones'],
    ['project', 'title', 'date', 'status'],
    ['PRJ-001', 'Шаардлагын баримт бичиг', '2026.02.15', 'Дууссан'],
    ['PRJ-001', 'Test эхлүүлэх', '2026.05.01', 'Төлөвлөсөн'],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['status', 'Шинэ', 4, 6, 8, 5],
    ['status', 'Дуусгасан', 5, 6, 4, 7],
    ['status', 'Хоцрогдол', 2, 3, 2, 2],
    ['cost', 'Зардал', 145, 162, 158, 170],
  ]);

  createSheet(ss, 'Land', [
    ['## KPI'],
    ['key', 'value'],
    ['totalParcels', 1840],
    ['disputed', 18],
    ['registrationRate', 76],
    ['totalEmployees', 22],
    ['totalArea', 12260],
    ['activeContracts', 842],
    ['leaseRevenue', 186],
    ['pendingRequests', 48],
    ['performance', 76],
    [],
    ['## Staff'],
    ['id', 'name', 'position', 'startDate', 'status'],
    ['LN-001', 'Т. Оюунчимэг', 'Газрын менежер', '2021.01.01', 'Идэвхтэй'],
    ['LN-002', 'Б. Эрдэнэбаяр', 'Инженер', '2023.07.01', 'Идэвхтэй'],
    [],
    ['## Parcels'],
    ['code', 'location', 'area', 'category', 'status'],
    ['Г-2020-0001', 'Сүхбаатар дүүрэг', 1.2, 'Хот суурин', 'Бүртгэлтэй'],
    ['Г-2021-0142', 'Хэлтэслэн сум', 24.5, 'ХАА', 'Бүртгэлтэй'],
    [],
    ['## Leases'],
    ['unitCode', 'tenant', 'start', 'end', 'monthly', 'status'],
    ['Г-2024-0001', 'А ХХК', '2024.01.01', '2026.01.01', '₮12.8M', 'Хүчинтэй'],
    [],
    ['## Categories'],
    ['name', 'count', 'area'],
    ['Оффис', 8, '2.1 га'],
    ['Үйлдвэр', 6, '7.2 га'],
    ['Агуулах', 4, '2.5 га'],
    ['Бусад', 4, '0.7 га'],
    [],
    ['## Charts'],
    ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
    ['registration', 'Бүртгэл %', 60, 66, 72, 76],
  ]);

  SpreadsheetApp.getUi().alert('✅ 9 sheet амжилттай үүсгэгдлээ!\n\nОдоо Deploy → New deployment хийн Web app URL-г авна уу.');
}

function createSheet(ss, name, rows) {
  let sh = ss.getSheetByName(name);
  if (sh) ss.deleteSheet(sh);
  sh = ss.insertSheet(name);
  if (rows.length === 0) return;

  const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 1);
  const padded  = rows.map(r => {
    const row = r.slice();
    while (row.length < maxCols) row.push('');
    return row;
  });

  sh.getRange(1, 1, padded.length, maxCols).setValues(padded);

  for (let i = 0; i < padded.length; i++) {
    if (String(padded[i][0] || '').startsWith('##')) {
      sh.getRange(i + 1, 1, 1, maxCols)
        .setFontWeight('bold')
        .setBackground('#2d5a7a')
        .setFontColor('#ffffff');
    }
  }

  sh.autoResizeColumns(1, maxCols);
}

/**
 * Одоо байгаа sheet-үүдэд дутуу block-уудыг нэмнэ (устгахгүй).
 * Google Sheets аль хэдийн үүсгэсэн байвал энэ функцийг ажиллуул.
 */
function addMissingBlocks() {
  const ss = SpreadsheetApp.openById(SHEET_ID);

  const missing = {
    'HR': [
      [],
      ['## Orders'],
      ['id', 'title', 'type', 'date', 'responsible', 'deadline', 'status'],
      [],
      ['## Archive'],
      ['id', 'name', 'category', 'retention', 'archivedDate', 'location', 'status'],
      [],
      ['## Procurement'],
      ['id', 'item', 'dept', 'planned', 'tenderType', 'deadline', 'status'],
      [],
      ['## Resolutions'],
      ['id', 'title', 'dept', 'approvedDate', 'deadline', 'progress', 'status'],
      [],
      ['## Reports'],
      ['name', 'dept', 'frequency', 'lastReport', 'nextReport', 'responsible', 'status'],
      [],
      ['## Letters'],
      ['id', 'content', 'fromTo', 'date', 'direction', 'responsible', 'status'],
      [],
      ['## Suppliers'],
      ['id', 'name', 'category', 'contractAmount', 'contractStart', 'contractEnd', 'rating', 'status'],
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['movement', 'Ажилд орсон', 3, 5, 6, 8],
      ['movement', 'Чөлөөлөгдсөн', 1, 2, 1, 2],
      ['payroll', 'Цалингийн зардал', 210, 215, 218, 222],
    ],
    'Legal': [
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['cases', 'Гэрээ', 12, 15, 18, 21],
      ['cases', 'Маргаан', 3, 5, 4, 6],
      ['cases', 'Шийдвэрлэсэн', 10, 12, 14, 13],
      ['costs', 'Зардал', 45, 48, 52, 55],
    ],
    'IT': [
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['tickets', 'Хүсэлт', 145, 162, 138, 175],
      ['tickets', 'Шийдвэрлэсэн', 140, 158, 135, 171],
      ['cost', 'Зардал', 88, 92, 95, 98],
    ],
    'Finance': [
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['incomeVsExpense', 'Орлого', 280, 310, 295, 320],
      ['incomeVsExpense', 'Зардал', 245, 270, 260, 290],
      ['cashflow', 'Үйл ажиллагаа', 42, 48, 38, 45],
      ['cashflow', 'Хөрөнгө оруулалт', -18, -24, -32, -28],
      ['cashflow', 'Санхүүжилт', -8, -10, -6, -9],
    ],
    'Asset': [
      [],
      ['## Maintenance'],
      ['ticketId', 'assetId', 'assetName', 'type', 'contractor', 'cost', 'startDate', 'duration', 'status', 'notes'],
      [],
      ['## Depreciation'],
      ['category', 'originalValue', 'lifespan', 'depRate', 'accumulated', 'annualDep', 'bookValue', 'status'],
      [],
      ['## AssetContracts'],
      ['code', 'name', 'type', 'party', 'amount', 'start', 'end', 'specialist', 'status'],
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['maintenance', 'Засварын зардал', 92, 105, 98, 117],
    ],
    'Construction': [
      [],
      ['## Progress'],
      ['name', 'planned', 'actual', 'risk', 'deadline', 'responsible', 'nextCheck', 'status', 'notes'],
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['progress', 'Гүйцэтгэл %', 35, 48, 55, 61],
    ],
    'PM': [
      [],
      ['## Projects'],
      ['code', 'name', 'manager', 'start', 'deadline', 'progress', 'status'],
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['status', 'Шинэ', 4, 6, 8, 5],
      ['status', 'Дуусгасан', 5, 6, 4, 7],
      ['status', 'Хоцрогдол', 2, 3, 2, 2],
      ['cost', 'Зардал', 145, 162, 158, 170],
    ],
    'Land': [
      [],
      ['## Parcels'],
      ['code', 'location', 'area', 'category', 'status'],
      [],
      ['## Leases'],
      ['unitCode', 'tenant', 'start', 'end', 'monthly', 'status'],
      [],
      ['## Charts'],
      ['chart', 'dataset', 'q1', 'q2', 'q3', 'q4'],
      ['registration', 'Бүртгэл %', 60, 66, 72, 76],
    ],
  };

  for (const sheetName in missing) {
    const sh = ss.getSheetByName(sheetName);
    if (!sh) { console.warn('Sheet not found: ' + sheetName); continue; }

    const existingData = sh.getDataRange().getValues();
    const existingBlocks = existingData
      .map(r => String(r[0] || '').trim())
      .filter(c => c.startsWith('##'))
      .map(c => c.replace(/^##+\s*/, '').trim().toLowerCase());

    const newRows = missing[sheetName].filter(row => {
      if (!row.length || !String(row[0] || '').startsWith('##')) return true;
      const blockName = String(row[0]).replace(/^##+\s*/, '').trim().toLowerCase();
      return !existingBlocks.includes(blockName);
    });

    if (newRows.length <= 1) { console.log(sheetName + ': Бүх block аль хэдийн байна'); continue; }

    const lastRow = sh.getLastRow();
    const maxCols = newRows.reduce((m, r) => Math.max(m, r.length), 1);
    const padded = newRows.map(r => { const row = r.slice(); while (row.length < maxCols) row.push(''); return row; });
    sh.getRange(lastRow + 1, 1, padded.length, maxCols).setValues(padded);

    for (let i = 0; i < padded.length; i++) {
      if (String(padded[i][0] || '').startsWith('##')) {
        sh.getRange(lastRow + 1 + i, 1, 1, maxCols)
          .setFontWeight('bold').setBackground('#2d5a7a').setFontColor('#ffffff');
      }
    }
    console.log('✅ ' + sheetName + ' sheet-д шинэ block-ууд нэмэгдлээ');
  }

  SpreadsheetApp.getUi().alert('✅ Дутуу block-ууд нэмэгдлээ!');
}

/**
 * Одоо байгаа block-ын header мөрийг шинэ column-уудаар сольно.
 * Дата мөрүүдийг устгахгүй. Блок нэр бүхэлдээ таарах ёстой.
 * ⚠️ Хуучин column нэртэй дата мөрүүд тохирохгүй болж болно.
 */
function updateBlockHeaders() {
  const ss = SpreadsheetApp.openById(SHEET_ID);

  const updates = {
    'Legal': {
      'Contracts': ['num', 'name', 'type', 'party', 'amount', 'currency', 'start', 'end', 'lawyer', 'status', 'notes'],
    },
    'Asset': {
      'Maintenance': ['ticketId', 'assetId', 'assetName', 'type', 'contractor', 'cost', 'startDate', 'duration', 'status', 'notes'],
      'Depreciation': ['category', 'originalValue', 'lifespan', 'depRate', 'accumulated', 'annualDep', 'bookValue', 'status'],
    },
    'Construction': {
      'Contracts': ['code', 'name', 'subcontractor', 'amount', 'start', 'end', 'paid', 'balance', 'status'],
      'Progress': ['name', 'planned', 'actual', 'risk', 'deadline', 'responsible', 'nextCheck', 'status', 'notes'],
    },
  };

  for (const sheetName in updates) {
    const sh = ss.getSheetByName(sheetName);
    if (!sh) { console.warn('Sheet олдсонгүй: ' + sheetName); continue; }
    const values = sh.getDataRange().getValues();

    for (const blockName in updates[sheetName]) {
      const newHeaders = updates[sheetName][blockName];
      let headerRowIdx = -1;
      for (let i = 0; i < values.length; i++) {
        const cell = String(values[i][0] || '').trim().replace(/^##+\s*/, '').trim();
        if (cell === blockName) { headerRowIdx = i + 1; break; }
      }
      if (headerRowIdx < 0) { console.warn(sheetName + '/' + blockName + ' block олдсонгүй'); continue; }
      const maxCols = Math.max(newHeaders.length, sh.getLastColumn());
      const paddedHeaders = newHeaders.slice();
      while (paddedHeaders.length < maxCols) paddedHeaders.push('');
      sh.getRange(headerRowIdx + 1, 1, 1, paddedHeaders.length).setValues([paddedHeaders]);
      console.log('✅ ' + sheetName + ' / ' + blockName + ' header шинэчлэгдлээ');
    }
  }
  SpreadsheetApp.getUi().alert('✅ Block header-ууд шинэчлэгдлээ!');
}

function testConnection() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    console.log('✅ Sheet олдлоо: ' + ss.getName());
    console.log('Sheets: ' + ss.getSheets().map(s => s.getName()).join(', '));
  } catch (err) {
    console.error('❌ Алдаа: ' + err);
  }
}
