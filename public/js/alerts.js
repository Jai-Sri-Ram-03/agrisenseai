/* ============ AGRISENSE AI — Early Warning Centre ============ */

let alertFilters = { tab: 'disease', crop: 'all', risk: 'all', showReviewed: true };
let historyOpen = false;

document.addEventListener('DOMContentLoaded', function () {
  const params = new URLSearchParams(window.location.search);
  if (params.get('tab') === 'pest') alertFilters.tab = 'pest';

  const activeId = alertFilters.tab === 'pest' ? 'pest' : 'alerts';
  const user = renderAppShell(activeId);
  if (!user) return;
  const content = document.getElementById('pageContent');

  content.innerHTML =
    '<div class="page-head">' +
    '  <h1>Early Warning Centre</h1>' +
    '  <p class="sub">Disease and pest warnings generated from demonstration risk logic and your monitoring activity.</p>' +
    '</div>' +

    '<div class="warn-tabs mb">' +
    '  <button type="button" class="warn-tab" data-tab="disease">' + icon('shield-alert') + ' Disease Warnings <span class="wt-count" id="countDisease"></span></button>' +
    '  <button type="button" class="warn-tab" data-tab="pest">' + icon('bug') + ' Pest Warnings <span class="wt-count" id="countPest"></span></button>' +
    '</div>' +

    '<div class="filter-bar">' +
    '  <label for="fCrop">Crop</label>' +
    '  <select id="fCrop"><option value="all">All crops</option></select>' +
    '  <label for="fRisk">Risk level</label>' +
    '  <select id="fRisk">' +
    '    <option value="all">All levels</option>' +
    '    <option value="critical">Critical</option><option value="high">High</option>' +
    '    <option value="moderate">Moderate</option><option value="low">Low</option></select>' +
    '  <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:var(--muted);cursor:pointer;">' +
    '    <input type="checkbox" id="fReviewed" checked style="width:16px;height:16px;accent-color:var(--emerald);" /> Show reviewed</label>' +
    '  <span class="spacer"></span>' +
    '  <span class="result-count" id="resultCount"></span>' +
    '  <button class="btn btn-ghost btn-sm" id="btnHistory">' + icon('history') + ' History</button>' +
    '</div>' +

    '<div id="historyPanel" class="panel mb" style="display:none;">' +
    '  <div class="panel-head"><h2>Alert History</h2><span class="badge badge-neutral">Reviewed &amp; past warnings</span></div>' +
    '  <div class="panel-body"><div class="table-wrap"><table class="data" id="historyTable"><thead><tr>' +
    '    <th>Date</th><th>Warning</th><th>Farm</th><th>Crop</th><th>Kind</th><th>Risk</th>' +
    '  </tr></thead><tbody></tbody></table></div></div>' +
    '</div>' +

    '<div class="alert-list" id="alertList"></div>';

  refreshIcons();

  // Populate crop filter
  const cropSel = document.getElementById('fCrop');
  CROPS.forEach(function (c) {
    const opt = document.createElement('option');
    opt.value = c.id; opt.textContent = c.name;
    cropSel.appendChild(opt);
  });

  document.querySelectorAll('.warn-tab').forEach(function (b) {
    b.addEventListener('click', function () {
      alertFilters.tab = b.getAttribute('data-tab');
      renderAlerts();
    });
  });
  cropSel.addEventListener('change', function () { alertFilters.crop = this.value; renderAlerts(); });
  document.getElementById('fRisk').addEventListener('change', function () { alertFilters.risk = this.value; renderAlerts(); });
  document.getElementById('fReviewed').addEventListener('change', function () { alertFilters.showReviewed = this.checked; renderAlerts(); });
  document.getElementById('btnHistory').addEventListener('click', function () {
    historyOpen = !historyOpen;
    document.getElementById('historyPanel').style.display = historyOpen ? 'block' : 'none';
    if (historyOpen) renderHistory();
  });

  renderAlerts();
});

function filteredAlerts() {
  return getAlerts().filter(function (a) {
    if (a.kind !== alertFilters.tab) return false;
    if (alertFilters.crop !== 'all' && a.crop !== alertFilters.crop) return false;
    if (alertFilters.risk !== 'all' && a.risk !== alertFilters.risk) return false;
    if (!alertFilters.showReviewed && a.reviewed) return false;
    return true;
  });
}

function renderAlerts() {
  // Tabs active state
  document.querySelectorAll('.warn-tab').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-tab') === alertFilters.tab);
  });

  const all = getAlerts();
  document.getElementById('countDisease').textContent = all.filter(function (a) { return a.kind === 'disease' && !a.reviewed; }).length;
  document.getElementById('countPest').textContent = all.filter(function (a) { return a.kind === 'pest' && !a.reviewed; }).length;

  const list = filteredAlerts();
  const el = document.getElementById('alertList');
  document.getElementById('resultCount').textContent = list.length + ' warning' + (list.length === 1 ? '' : 's');

  if (!list.length) {
    el.innerHTML = emptyState('bell-off', 'No warnings match', 'Nothing matches the current filters — that is good news for your fields.');
    refreshIcons();
    return;
  }

  el.innerHTML = list.map(function (a) {
    return alertItemHTML(a) +
      '<div class="ai-btns">' +
      (a.reviewed
        ? '<button class="btn btn-ghost btn-sm" data-unreview="' + esc(a.id) + '">' + icon('rotate-ccw') + ' Mark unreviewed</button>'
        : '<button class="btn btn-primary btn-sm" data-review="' + esc(a.id) + '">' + icon('check') + ' Mark as reviewed</button>') +
      '<button class="btn btn-ghost btn-sm" data-dismiss="' + esc(a.id) + '">' + icon('trash-2') + ' Dismiss</button>' +
      '</div></div>';
  }).join('');
  refreshIcons();

  el.querySelectorAll('[data-review]').forEach(function (b) {
    b.addEventListener('click', function () { setReviewed(b.getAttribute('data-review'), true); });
  });
  el.querySelectorAll('[data-unreview]').forEach(function (b) {
    b.addEventListener('click', function () { setReviewed(b.getAttribute('data-unreview'), false); });
  });
  el.querySelectorAll('[data-dismiss]').forEach(function (b) {
    b.addEventListener('click', function () { dismissAlert(b.getAttribute('data-dismiss')); });
  });
}

function setReviewed(id, reviewed) {
  const alerts = getAlerts();
  const a = alerts.find(function (x) { return x.id === id; });
  if (!a) return;
  a.reviewed = reviewed;
  saveAlerts(alerts);
  renderAlerts();
  renderHistory();
  toast(reviewed ? 'Marked as reviewed' : 'Moved back to active', 'info');
}

async function dismissAlert(id) {
  const alerts = getAlerts();
  const a = alerts.find(function (x) { return x.id === id; });
  if (!a) return;
  const ok = await confirmDialog({
    title: 'Dismiss this warning?',
    message: '"' + a.title + '" will be permanently removed from the warning centre.',
    confirmLabel: 'Dismiss Warning', danger: true
  });
  if (!ok) return;
  saveAlerts(alerts.filter(function (x) { return x.id !== id; }));
  toast('Warning dismissed', 'info');
  renderAlerts();
  renderHistory();
}

function renderHistory() {
  const tbody = document.querySelector('#historyTable tbody');
  const all = getAlerts().slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  if (!all.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:26px;">No alerts recorded yet.</td></tr>';
    return;
  }
  tbody.innerHTML = all.map(function (a) {
    return '<tr>' +
      '<td>' + esc(fmtDate(a.date)) + '</td>' +
      '<td style="max-width:340px;">' + esc(a.title) + '</td>' +
      '<td>' + esc(a.farm) + '</td>' +
      '<td>' + esc(cropName(a.crop)) + '</td>' +
      '<td>' + (a.kind === 'pest' ? 'Pest' : 'Disease') + '</td>' +
      '<td><span class="badge badge-' + a.risk + '">' + a.risk.charAt(0).toUpperCase() + a.risk.slice(1) + '</span></td>' +
      '</tr>';
  }).join('');
}
