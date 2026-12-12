/* ============ AGRISENSE AI — Farm management (CRUD) ============ */

let editingFarmId = null;

document.addEventListener('DOMContentLoaded', function () {
  const user = renderAppShell('farms');
  if (!user) return;
  const content = document.getElementById('pageContent');

  content.innerHTML =
    '<div class="page-head" style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;justify-content:space-between;">' +
    '  <div><h1>My Farms</h1><p class="sub">Manage the fields you monitor. Crop profiles and alerts are built on these records.</p></div>' +
    '  <button class="btn btn-primary" id="btnAddFarm">' + icon('plus') + ' Add Farm</button>' +
    '</div>' +
    '<div id="farmGrid" class="grid-3" style="margin-bottom:26px;"></div>' +
    '<div class="panel"><div class="panel-head"><h2>Farm Records</h2><span class="badge badge-neutral">Stored in this browser (demonstration)</span></div>' +
    '  <div class="table-wrap"><table class="data" id="farmTable"><thead><tr>' +
    '    <th>Farm</th><th>Crop</th><th>Area</th><th>Soil</th><th>Irrigation</th><th>Planted</th><th style="text-align:right;">Actions</th>' +
    '  </tr></thead><tbody></tbody></table></div>' +
    '</div>';

  refreshIcons();
  document.getElementById('btnAddFarm').addEventListener('click', function () { openFarmModal(null); });
  renderFarms();
});

function renderFarms() {
  const farms = getFarms();
  const grid = document.getElementById('farmGrid');
  const tbody = document.querySelector('#farmTable tbody');

  if (!farms.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;">' +
      emptyState('map-pin', 'No farms yet', 'Add your first farm to unlock crop monitoring, risk analysis and alerts.',
        '<button class="btn btn-primary" id="emptyAddFarm">' + icon('plus') + ' Add Your First Farm</button>') + '</div>';
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:30px;">No records yet.</td></tr>';
    refreshIcons();
    document.getElementById('emptyAddFarm').addEventListener('click', function () { openFarmModal(null); });
    return;
  }

  grid.innerHTML = farms.map(function (f) {
    return '<div class="card card-pad farm-card" data-id="' + esc(f.id) + '" style="display:flex;flex-direction:column;gap:14px;transition:transform .25s ease, box-shadow .25s ease;">' +
      '  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">' +
      '    <div>' +
      '      <h3 style="font-family:var(--font-body);font-size:17px;font-weight:800;color:var(--charcoal);">' + esc(f.name) + '</h3>' +
      '      <div style="font-size:13px;color:var(--muted);display:flex;align-items:center;gap:6px;margin-top:4px;">' + icon('map-pin') + esc(f.location) + '</div>' +
      '    </div>' +
      '    <span style="width:44px;height:44px;border-radius:13px;background:var(--sage);color:var(--emerald);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' + icon('sprout') + '</span>' +
      '  </div>' +
      '  <div style="display:flex;flex-wrap:wrap;gap:7px;">' +
      '    <span class="badge badge-low">' + esc(cropName(f.crop)) + '</span>' +
      '    <span class="badge badge-neutral">' + esc(f.area) + ' ' + esc(f.unit) + '</span>' +
      '    <span class="badge badge-neutral">' + esc(f.soil) + '</span>' +
      '  </div>' +
      '  <div style="font-size:12.5px;color:var(--muted);">Planted ' + esc(fmtDate(f.plantingDate)) + ' · ' + esc(f.irrigation) + ' irrigation</div>' +
      '  <div style="display:flex;gap:8px;margin-top:auto;padding-top:6px;">' +
      '    <button class="btn btn-ghost btn-sm" data-monitor="' + esc(f.id) + '">' + icon('scan-line') + ' Monitor</button>' +
      '    <button class="icon-btn" data-edit="' + esc(f.id) + '" aria-label="Edit farm" title="Edit">' + icon('pencil') + '</button>' +
      '    <button class="icon-btn danger" data-delete="' + esc(f.id) + '" aria-label="Delete farm" title="Delete">' + icon('trash-2') + '</button>' +
      '  </div>' +
      '</div>';
  }).join('');

  tbody.innerHTML = farms.map(function (f) {
    return '<tr>' +
      '<td><strong>' + esc(f.name) + '</strong><div style="font-size:12.5px;color:var(--muted);">' + esc(f.location) + '</div></td>' +
      '<td>' + esc(cropName(f.crop)) + '</td>' +
      '<td>' + esc(f.area) + ' ' + esc(f.unit) + '</td>' +
      '<td>' + esc(f.soil) + '</td>' +
      '<td>' + esc(f.irrigation) + '</td>' +
      '<td>' + esc(fmtDate(f.plantingDate)) + '</td>' +
      '<td style="text-align:right;white-space:nowrap;">' +
      '  <button class="icon-btn" data-edit="' + esc(f.id) + '" aria-label="Edit">' + icon('pencil') + '</button> ' +
      '  <button class="icon-btn danger" data-delete="' + esc(f.id) + '" aria-label="Delete">' + icon('trash-2') + '</button></td>' +
      '</tr>';
  }).join('');

  refreshIcons();

  grid.querySelectorAll('[data-monitor]').forEach(function (b) {
    b.addEventListener('click', function () { window.location.href = 'monitoring.html?farm=' + encodeURIComponent(b.getAttribute('data-monitor')); });
  });
  grid.querySelectorAll('[data-edit], #farmTable [data-edit]').forEach(function (b) {
    b.addEventListener('click', function () {
      const farm = getFarms().find(function (f) { return f.id === b.getAttribute('data-edit'); });
      if (farm) openFarmModal(farm);
    });
  });
  grid.querySelectorAll('[data-delete], #farmTable [data-delete]').forEach(function (b) {
    b.addEventListener('click', function () { deleteFarm(b.getAttribute('data-delete')); });
  });
}

/* ---------- Modal ---------- */
function openFarmModal(farm) {
  editingFarmId = farm ? farm.id : null;
  const isEdit = !!farm;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML =
    '<div class="modal" role="dialog" aria-modal="true" style="max-width:560px;">' +
    '  <div class="modal-head"><h3>' + (isEdit ? 'Edit Farm' : 'Add New Farm') + '</h3>' +
    '    <button class="icon-btn" data-x type="button" aria-label="Close">' + icon('x') + '</button></div>' +
    '  <div class="modal-body"><form id="farmForm" class="auth-form" style="gap:16px;" novalidate>' +
    '    <div class="field" data-field><label for="fName">Farm name</label><input id="fName" type="text" placeholder="e.g. Green Valley Plot" /><span class="error-msg">Please enter a farm name.</span></div>' +
    '    <div class="field" data-field><label for="fLocation">Location</label><input id="fLocation" type="text" placeholder="Village / District / Region" /><span class="error-msg">Please enter a location.</span></div>' +
    '    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">' +
    '      <div class="field" data-field><label for="fArea">Farm area</label><input id="fArea" type="number" min="0.1" step="0.1" placeholder="e.g. 3.5" /><span class="error-msg">Area must be greater than zero.</span></div>' +
    '      <div class="field"><label for="fUnit">Unit</label><select id="fUnit"><option value="acres">Acres</option><option value="hectares">Hectares</option></select></div>' +
    '    </div>' +
    '    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">' +
    '      <div class="field" data-field><label for="fCrop">Crop type</label><select id="fCrop">' +
             CROPS.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('') + '</select></div>' +
    '      <div class="field" data-field><label for="fPlanting">Planting date</label><input id="fPlanting" type="date" /><span class="error-msg">Please choose the planting date.</span></div>' +
    '    </div>' +
    '    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">' +
    '      <div class="field"><label for="fSoil">Soil type</label><select id="fSoil">' +
             SOIL_TYPES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></div>' +
    '      <div class="field"><label for="fIrrigation">Irrigation method</label><select id="fIrrigation">' +
             IRRIGATION_METHODS.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></div>' +
    '    </div>' +
    '  </form></div>' +
    '  <div class="modal-foot">' +
    '    <button class="btn btn-ghost" data-cancel type="button">Cancel</button>' +
    '    <button class="btn btn-primary" data-save type="button">' + (isEdit ? 'Save Changes' : 'Add Farm') + '</button>' +
    '  </div>' +
    '</div>';

  document.body.appendChild(overlay);
  requestAnimationFrame(function () { overlay.classList.add('open'); refreshIcons(); });

  if (isEdit) {
    overlay.querySelector('#fName').value = farm.name;
    overlay.querySelector('#fLocation').value = farm.location;
    overlay.querySelector('#fArea').value = farm.area;
    overlay.querySelector('#fUnit').value = farm.unit || 'acres';
    overlay.querySelector('#fCrop').value = farm.crop;
    overlay.querySelector('#fPlanting').value = farm.plantingDate;
    overlay.querySelector('#fSoil').value = farm.soil;
    overlay.querySelector('#fIrrigation').value = farm.irrigation;
  }

  function close() {
    overlay.classList.remove('open');
    setTimeout(function () { overlay.remove(); }, 260);
  }
  overlay.querySelector('[data-x]').addEventListener('click', close);
  overlay.querySelector('[data-cancel]').addEventListener('click', close);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

  overlay.querySelector('[data-save]').addEventListener('click', function () {
    saveFarm(overlay, close);
  });
  overlay.querySelector('#farmForm').addEventListener('submit', function (e) {
    e.preventDefault();
    saveFarm(overlay, close);
  });
  overlay.querySelectorAll('input').forEach(function (i) {
    i.addEventListener('input', function () { i.closest('[data-field]').classList.remove('invalid'); });
  });
}

function saveFarm(overlay, close) {
  const g = function (id) { return overlay.querySelector('#' + id); };
  const name = g('fName'), loc = g('fLocation'), area = g('fArea'),
        crop = g('fCrop'), planting = g('fPlanting'), soil = g('fSoil'),
        irrigation = g('fIrrigation'), unit = g('fUnit');

  let ok = setInvalid(name, name.value.trim().length < 2);
  ok = setInvalid(loc, loc.value.trim().length < 2) && ok;
  ok = setInvalid(area, !(Number(area.value) > 0)) && ok;
  ok = setInvalid(planting, !planting.value) && ok;
  if (!ok) { toast('Please correct the highlighted fields', 'error'); return; }

  const farms = getFarms();
  if (editingFarmId) {
    const farm = farms.find(function (f) { return f.id === editingFarmId; });
    Object.assign(farm, {
      name: name.value.trim(), location: loc.value.trim(), area: Number(area.value),
      unit: unit.value, crop: crop.value, plantingDate: planting.value,
      soil: soil.value, irrigation: irrigation.value
    });
    toast('Farm "' + farm.name + '" updated');
  } else {
    farms.push({
      id: 'f-' + Date.now(),
      name: name.value.trim(), location: loc.value.trim(), area: Number(area.value),
      unit: unit.value, crop: crop.value, plantingDate: planting.value,
      soil: soil.value, irrigation: irrigation.value,
      createdAt: new Date().toISOString()
    });
    toast('Farm "' + name.value.trim() + '" added');
  }
  saveFarms(farms);
  close();
  renderFarms();
}

async function deleteFarm(id) {
  const farm = getFarms().find(function (f) { return f.id === id; });
  if (!farm) return;
  const ok = await confirmDialog({
    title: 'Delete "' + farm.name + '"?',
    message: 'This removes the farm record from this browser. Alerts that reference it will keep their saved farm name. This cannot be undone.',
    confirmLabel: 'Delete Farm',
    danger: true
  });
  if (!ok) return;
  saveFarms(getFarms().filter(function (f) { return f.id !== id; }));
  toast('Farm deleted', 'info');
  renderFarms();
}
