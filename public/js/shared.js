/* ============ AGRISENSE AI — Shared library (demo data, storage, helpers) ============ */

/* ---------- Lucide icon rendering ---------- */
function icon(name, cls) {
  const clsAttr = cls ? ' class="' + cls + '"' : '';
  return '<i data-lucide="' + name + '"' + clsAttr + '></i>';
}

function refreshIcons(root) {
  if (window.lucide && window.lucide.createIcons) {
    try {
      window.lucide.createIcons({ attrs: { 'stroke-width': 2 }, nameAttr: 'data-lucide' });
    } catch (e) { /* icon library unavailable — text still renders */ }
  }
}

/* ---------- Escape HTML ---------- */
function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- Toasts ---------- */
function toast(message, type) {
  type = type || 'success';
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const iconName = type === 'error' ? 'alert-circle' : type === 'info' ? 'info' : 'check-circle-2';
  el.innerHTML = icon(iconName) + '<span>' + esc(message) + '</span>';
  stack.appendChild(el);
  refreshIcons();
  setTimeout(function () {
    el.classList.add('leaving');
    setTimeout(function () { el.remove(); }, 320);
  }, 3400);
}

/* ---------- Confirmation modal ---------- */
function confirmDialog(opts) {
  return new Promise(function (resolve) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true">' +
      '  <div class="modal-head"><h3>' + esc(opts.title) + '</h3>' +
      '    <button class="icon-btn" data-x type="button" aria-label="Close">' + icon('x') + '</button></div>' +
      '  <div class="modal-body"><p style="color:var(--muted);font-size:15px;">' + esc(opts.message) + '</p></div>' +
      '  <div class="modal-foot">' +
      '    <button class="btn btn-ghost" data-cancel type="button">Cancel</button>' +
      '    <button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-ok type="button">' + esc(opts.confirmLabel || 'Confirm') + '</button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(overlay);
    requestAnimationFrame(function () { overlay.classList.add('open'); refreshIcons(); });
    function close(val) {
      overlay.classList.remove('open');
      setTimeout(function () { overlay.remove(); }, 260);
      resolve(val);
    }
    overlay.querySelector('[data-ok]').addEventListener('click', function () { close(true); });
    overlay.querySelector('[data-cancel]').addEventListener('click', function () { close(false); });
    overlay.querySelector('[data-x]').addEventListener('click', function () { close(false); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(false); });
  });
}

/* ---------- Crop catalogue ---------- */
const CROPS = [
  { id: 'tomato',    name: 'Tomato',    season: 'Kharif / Rabi' },
  { id: 'rice',      name: 'Rice',      season: 'Kharif' },
  { id: 'wheat',     name: 'Wheat',     season: 'Rabi' },
  { id: 'maize',     name: 'Maize',     season: 'Kharif / Rabi' },
  { id: 'cotton',    name: 'Cotton',    season: 'Kharif' },
  { id: 'potato',    name: 'Potato',    season: 'Rabi' },
  { id: 'sugarcane', name: 'Sugarcane', season: 'Annual' },
  { id: 'groundnut', name: 'Groundnut', season: 'Kharif' }
];

function cropName(id) {
  const c = CROPS.find(function (c) { return c.id === id; });
  return c ? c.name : id;
}

const SOIL_TYPES = ['Loamy', 'Clay', 'Clay Loam', 'Sandy Loam', 'Sandy', 'Silt Loam', 'Black Cotton'];
const IRRIGATION_METHODS = ['Drip', 'Sprinkler', 'Canal Flood', 'Rain-fed', 'Furrow'];

/* ---------- Demo weather (labelled as simulated) ---------- */
const DEMO_WEATHER = [
  { temp: 29, humidity: 74, rain: 6,  condition: 'Humid and cloudy', wind: 8 },
  { temp: 31, humidity: 68, rain: 0,  condition: 'Mostly sunny',     wind: 11 },
  { temp: 27, humidity: 85, rain: 18, condition: 'Light showers',    wind: 14 },
  { temp: 33, humidity: 55, rain: 0,  condition: 'Hot and dry',      wind: 9 },
  { temp: 25, humidity: 90, rain: 32, condition: 'Steady rain',      wind: 17 }
];

/* ---------- Demo alert templates (for first-run sample data) ---------- */
const SAMPLE_ALERTS = [
  {
    id: 'al-s1', kind: 'disease', farm: 'Green Valley Plot', crop: 'tomato',
    title: 'Potential fungal infection risk — early blight conditions',
    factors: 'Humidity 82% for 3 consecutive days with temperatures of 24–28 °C favours Alternaria spores.',
    risk: 'high', date: daysAgoISO(1), reviewed: false,
    action: 'Improve airflow by pruning lower foliage and avoid overhead irrigation in the evening.'
  },
  {
    id: 'al-s2', kind: 'pest', farm: 'Green Valley Plot', crop: 'tomato',
    title: 'Seasonal pest activity — whitefly pressure rising',
    factors: 'Warm, dry conditions (31 °C) with low rainfall accelerate whitefly populations on solanaceous crops.',
    risk: 'moderate', date: daysAgoISO(2), reviewed: false,
    action: 'Install yellow sticky traps at canopy height and inspect leaf undersides twice weekly.'
  },
  {
    id: 'al-s3', kind: 'disease', farm: 'Riverbend Paddy', crop: 'rice',
    title: 'Environmental conditions favourable to bacterial leaf blight',
    factors: 'Frequent irrigation with standing water combined with 88% humidity and 27 °C nights.',
    risk: 'moderate', date: daysAgoISO(3), reviewed: true,
    action: 'Ensure balanced nitrogen application and drain excess standing water where feasible.'
  },
  {
    id: 'al-s4', kind: 'pest', farm: 'North Ridge Wheat', crop: 'wheat',
    title: 'Possible aphid infestation risk',
    factors: 'Mild temperatures (22 °C) and dense canopy moisture create ideal aphid breeding conditions.',
    risk: 'low', date: daysAgoISO(5), reviewed: true,
    action: 'Continue routine scouting along field edges; natural predators are currently active.'
  },
  {
    id: 'al-s5', kind: 'disease', farm: 'Riverbend Paddy', crop: 'rice',
    title: 'Conditions favourable to fungal sheath blight',
    factors: 'Prolonged leaf wetness (rainfall 34 mm in 48 h) with high humidity above 85%.',
    risk: 'critical', date: daysAgoISO(0), reviewed: false,
    action: 'Scout lower sheaths immediately and improve spacing to shorten leaf wetness duration.'
  }
];

/* Sample historical assessments (30 days of trend data) */
const SAMPLE_TREND = (function () {
  const disease = [], pest = [];
  let d = 38, p = 26;
  for (let i = 29; i >= 0; i--) {
    d = Math.max(12, Math.min(78, d + (Math.random() * 14 - 6)));
    p = Math.max(10, Math.min(64, p + (Math.random() * 12 - 5)));
    disease.push(Math.round(d));
    pest.push(Math.round(p));
  }
  disease[29] = 58; pest[29] = 41;
  return { disease: disease, pest: pest, labels: lastNDays(30) };
})();

/* ---------- Persistence ---------- */
const AS = {
  get: function (key, fallback) {
    try {
      const raw = localStorage.getItem('as_' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set: function (key, val) {
    try { localStorage.setItem('as_' + key, JSON.stringify(val)); } catch (e) {}
  },
  remove: function (key) {
    try { localStorage.removeItem('as_' + key); } catch (e) {}
  }
};

function daysAgoISO(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function lastNDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
  }
  return out;
}

/* ---------- Auth (demo only) ---------- */
function getSessionUser() {
  return AS.get('session', null);
}
function requireAuth() {
  const u = getSessionUser();
  if (!u) {
    window.location.href = 'auth.html?next=' + encodeURIComponent(location.pathname.split('/').pop() || 'dashboard.html');
    return null;
  }
  return u;
}
function logout() {
  AS.remove('session');
  window.location.href = 'index.html';
}

/* ---------- Alerts store (disease + pest warnings) ---------- */
function getAlerts() { return AS.get('alerts', null) || SAMPLE_ALERTS.slice(); }
function saveAlerts(list) { AS.set('alerts', list); }

/* ---------- Assessments history ---------- */
function getAssessments() { return AS.get('assessments', null) || []; }
function saveAssessment(rec) {
  const list = getAssessments();
  rec.id = 'as-' + Date.now();
  rec.date = new Date().toISOString();
  list.unshift(rec);
  AS.set('assessments', list);
  return rec;
}

/* ---------- Farms ---------- */
const SAMPLE_FARMS = [
  {
    id: 'f-1', name: 'Green Valley Plot', location: 'Nashik District', area: 3.5, unit: 'acres',
    crop: 'tomato', plantingDate: daysAgoISO(74), soil: 'Loamy', irrigation: 'Drip', createdAt: daysAgoISO(90)
  },
  {
    id: 'f-2', name: 'Riverbend Paddy', location: 'Godavari Basin', area: 6.0, unit: 'acres',
    crop: 'rice', plantingDate: daysAgoISO(52), soil: 'Clay', irrigation: 'Canal Flood', createdAt: daysAgoISO(80)
  },
  {
    id: 'f-3', name: 'North Ridge Wheat', location: 'Solapur Highlands', area: 4.25, unit: 'acres',
    crop: 'wheat', plantingDate: daysAgoISO(38), soil: 'Black Cotton', irrigation: 'Sprinkler', createdAt: daysAgoISO(60)
  }
];
function getFarms() { return AS.get('farms', null) || SAMPLE_FARMS.slice(); }
function saveFarms(list) { AS.set('farms', list); }

/* ---------- Temperature unit ---------- */
function tempUnit() { return AS.get('tempUnit', 'C'); }
function toDisplayTemp(c) { return tempUnit() === 'F' ? Math.round(c * 9 / 5 + 32) : Math.round(c); }
function tempLabel() { return tempUnit() === 'F' ? '°F' : '°C'; }

/* ---------- Seed the advertised demo account once ---------- */
(function seedDemoUser() {
  const users = AS.get('users', []);
  if (!users.some(function (u) { return u.email === 'farmer@agrisense.ai'; })) {
    users.push({
      id: 'u-demo', name: 'Demo Farmer', email: 'farmer@agrisense.ai',
      phone: '+91 98765 43210', location: 'Nashik District',
      password: 'demo1234', createdAt: new Date().toISOString()
    });
    AS.set('users', users);
  }
})();

/* ---------- Shared helpers used across pages ---------- */
function fmtDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function emptyState(iconName, title, text, ctaHTML) {
  return '<div class="empty-state">' + icon(iconName) + '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (ctaHTML || '') + '</div>';
}

function setInvalid(input, invalid) {
  input.closest('[data-field]').classList.toggle('invalid', invalid);
  return !invalid;
}

function riskColor(badge) {
  return { low: '#2E7D4F', moderate: '#C98A1B', high: '#C05621', critical: '#C0392B' }[badge] || '#65A878';
}

function alertItemHTML(a) {
  const kindIcon = a.kind === 'pest' ? 'bug' : 'shield-alert';
  const kindLabel = a.kind === 'pest' ? 'Pest warning' : 'Disease warning';
  return '<div class="alert-item r-' + a.risk + (a.reviewed ? ' reviewed' : '') + '" data-alert-id="' + esc(a.id) + '">' +
    '<span class="ai-icon">' + icon(kindIcon) + '</span>' +
    '<div style="flex:1;min-width:0;">' +
    '  <h4>' + esc(a.title) + '</h4>' +
    '  <div class="ai-meta">' +
    '    <span>' + icon('map-pin') + esc(a.farm) + '</span>' +
    '    <span>' + icon('sprout') + esc(cropName(a.crop)) + '</span>' +
    '    <span>' + icon('calendar') + esc(fmtDate(a.date)) + '</span>' +
    '    <span class="badge badge-' + a.risk + '">' + a.risk.charAt(0).toUpperCase() + a.risk.slice(1) + ' risk</span>' +
    '    <span class="badge badge-neutral">' + kindLabel + '</span>' +
    (a.reviewed ? '<span class="badge badge-low">' + icon('check') + ' Reviewed</span>' : '') +
    '  </div>' +
    '  <p class="ai-factors">' + esc(a.factors) + '</p>' +
    '  <div class="ai-action">' + icon('lightbulb') + '<span>' + esc(a.action) + '</span></div>' +
    '</div></div>';
}

function scoreCardHTML(kind, iconName, r) {
  return '<div class="score-card s-' + r.badge + '">' +
    '<div class="sc-kind">' + icon(iconName) + ' ' + kind + '</div>' +
    '<div class="sc-score-row"><span class="sc-score">' + r.score + '</span><span class="sc-level">' + r.level + ' risk</span></div>' +
    '<div class="risk-bar rb-' + r.badge + '"><span style="width:' + r.score + '%;"></span></div>' +
    '<p class="sc-note">' + esc(r.note) + '</p>' +
    '<span class="badge badge-' + r.badge + '">' + r.level + ' — illustrative score out of 100</span>' +
    '</div>';
}

function factorBlock(title, r) {
  const rows = r.factors.map(function (f) {
    return '<div class="factor-row ' + f.dir + '">' + icon(f.dir === 'up' ? 'trending-up' : 'check-circle-2') +
      '<span>' + esc(f.label) + '</span>' +
      (f.impact > 0 ? '<span class="f-weight">+' + f.impact + '</span>' : '') + '</div>';
  }).join('');
  return '<div><h3 style="font-family:var(--font-body);font-size:15px;font-weight:800;margin-bottom:12px;color:var(--charcoal);">' + title + '</h3>' +
    '<div class="factors-list">' + rows + '</div></div>';
}

function preventBlock(title, iconName, items) {
  return '<div><h3 style="font-family:var(--font-body);font-size:15px;font-weight:800;margin-bottom:12px;color:var(--charcoal);display:flex;align-items:center;gap:8px;">' +
    icon(iconName) + ' ' + title + '</h3>' +
    '<ul class="prevent-list">' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
}
