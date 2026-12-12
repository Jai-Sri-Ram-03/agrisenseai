/* ============ AGRISENSE AI — Monitoring logic ============ */

let selectedFarmId = null;
let attachedImage = null; // data URL

document.addEventListener('DOMContentLoaded', function () {
  const user = renderAppShell('monitoring');
  if (!user) return;
  const content = document.getElementById('pageContent');

  content.innerHTML = monitorHTML();
  refreshIcons();
  initFarmSelect();
  initImageUpload();
  preselectFromURL();

  document.getElementById('riskForm').addEventListener('submit', function (e) {
    e.preventDefault();
    runAssessment();
  });

  // Sync crop when farm changes (only if crop field untouched by user? keep simple: autofill)
  document.getElementById('mFarm').addEventListener('change', function () {
    selectedFarmId = this.value || null;
    const farm = getFarms().find(function (f) { return f.id === selectedFarmId; });
    if (farm) {
      document.getElementById('mCrop').value = farm.crop;
      document.getElementById('mPlanting').value = farm.plantingDate;
      updatePlantAge();
    }
  });
  document.getElementById('mPlanting').addEventListener('change', updatePlantAge);
  updatePlantAge();
});

function monitorHTML() {
  return '' +
  '<div class="page-head">' +
  '  <h1>AI Crop Monitoring</h1>' +
  '  <p class="sub">Enter your field conditions and run an early risk assessment. Transparent demonstration logic — not a confirmed diagnosis.</p>' +
  '</div>' +

  '<div class="monitor-grid">' +
  '  <form id="riskForm" novalidate>' +

  '    <div class="panel card-pad form-section">' +
  '      <div class="fs-title">' + icon('sprout') + ' Crop Information</div>' +
  '      <div class="fs-grid">' +
  '        <div class="field" data-field><label for="mFarm">Farm</label><select id="mFarm"></select><span class="error-msg">Please select a farm.</span></div>' +
  '        <div class="field" data-field><label for="mCrop">Crop type</label><select id="mCrop">' +
             CROPS.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('') + '</select></div>' +
  '        <div class="field" data-field><label for="mAge">Plant age (days)</label><input id="mAge" type="number" min="1" max="365" placeholder="e.g. 45" /><span class="error-msg">Enter plant age between 1 and 365 days.</span></div>' +
  '        <div class="field" data-field><label for="mPlanting">Planting date</label><input id="mPlanting" type="date" /><span class="error-msg">Please choose the planting date.</span></div>' +
  '      </div>' +
  '    </div>' +

  '    <div class="panel card-pad form-section">' +
  '      <div class="fs-title">' + icon('cloud-sun') + ' Environmental Information</div>' +
  '      <div class="fs-grid">' +
  '        <div class="field" data-field><label for="mTemp">Temperature (°C)</label><input id="mTemp" type="number" min="-5" max="60" step="0.5" placeholder="e.g. 28" /><span class="error-msg">Enter a temperature between -5 and 60 °C.</span></div>' +
  '        <div class="field" data-field><label for="mHumidity">Humidity (%)</label><input id="mHumidity" type="number" min="0" max="100" placeholder="e.g. 72" /><span class="error-msg">Enter humidity between 0 and 100%.</span></div>' +
  '        <div class="field" data-field><label for="mRain">Rainfall, last 7 days (mm)</label><input id="mRain" type="number" min="0" max="500" placeholder="e.g. 22" /><span class="error-msg">Enter rainfall between 0 and 500 mm.</span></div>' +
  '        <div class="field" data-field><label for="mSoil">Soil moisture (%)</label><input id="mSoil" type="number" min="0" max="100" placeholder="e.g. 55" /><span class="error-msg">Enter soil moisture between 0 and 100%.</span></div>' +
  '        <div class="field" data-field><label for="mIrr">Irrigation frequency (times/week)</label><input id="mIrr" type="number" min="0" max="21" placeholder="e.g. 3" /><span class="error-msg">Enter 0–21 irrigation sessions per week.</span></div>' +
  '      </div>' +
  '      <div style="margin-top:14px;" class="field">' +
  '        <label for="mObs">Farmer-reported observations</label>' +
  '        <select id="mObs">' + OBSERVATIONS.map(function (o) { return '<option value="' + o.id + '">' + o.label + '</option>'; }).join('') + '</select>' +
  '        <span class="hint">Anything unusual you noticed while scouting. This directly influences the risk result.</span>' +
  '      </div>' +
  '    </div>' +

  '    <div class="panel card-pad form-section">' +
  '      <div class="fs-title">' + icon('camera') + ' Crop Image <span class="badge badge-neutral" style="margin-left:6px;">Optional</span></div>' +
  '      <div id="uploadZone" class="upload-zone" role="button" tabindex="0" aria-label="Upload a crop or leaf photograph">' +
  '        ' + icon('image-plus') +
  '        <span class="uz-title">Upload a crop or leaf photograph</span>' +
  '        <span class="uz-sub">Drag &amp; drop or click to browse · JPG or PNG, up to 5 MB</span>' +
  '      </div>' +
  '      <input type="file" id="imgInput" accept="image/png,image/jpeg" class="visually-hidden" />' +
  '      <div class="img-preview-wrap" id="imgPreviewWrap">' +
  '        <img id="imgPreview" alt="Uploaded crop photograph preview" />' +
  '        <button type="button" class="img-remove" id="imgRemove">' + icon('trash-2') + ' Remove</button>' +
  '      </div>' +
  '      <div class="img-status" id="imgStatus" style="display:none;"></div>' +
  '      <p class="hint" style="margin-top:12px;font-size:12.5px;color:var(--muted);line-height:1.5;">Note: in this demonstration the photo is reviewed for visible-symptom context only. An ordinary image cannot detect disease before symptoms appear, and this tool cannot diagnose from a photo.</p>' +
  '    </div>' +

  '    <div class="panel card-pad form-section">' +
  '      <div class="fs-title">' + icon('cloud-lightning') + ' Weather Information</div>' +
  '      <div class="weather-box" id="weatherBox"></div>' +
  '    </div>' +

  '    <button type="submit" class="run-btn" id="runBtn">' + icon('radar') + ' Run Early Risk Assessment</button>' +
  '  </form>' +

  '  <div id="resultsCol">' +
  '    <div id="resultsPlaceholder">' +
  '      <div class="empty-state">' + icon('radar') +
  '        <h3>Results appear here</h3>' +
  '        <p>Fill in the field conditions on the left and run the assessment. You will get separate disease and pest risk scores, the factors behind them, and preventive recommendations.</p>' +
  '      </div>' +
  '      <div class="panel mt"><div class="panel-head"><h2>Assessment History</h2></div><div class="panel-body" id="historyMini"></div></div>' +
  '    </div>' +
  '    <div id="resultsWrap"></div>' +
  '  </div>' +
  '</div>';
}

/* ---------- Setup ---------- */
function initFarmSelect() {
  const sel = document.getElementById('mFarm');
  const farms = getFarms();
  if (!farms.length) {
    sel.innerHTML = '<option value="">No farms — add one first</option>';
  } else {
    sel.innerHTML = '<option value="">Select a farm…</option>' +
      farms.map(function (f) { return '<option value="' + f.id + '">' + esc(f.name) + '</option>'; }).join('');
  }
  renderWeatherBox();
  renderHistoryMini();
}

function preselectFromURL() {
  const params = new URLSearchParams(window.location.search);
  const fid = params.get('farm');
  if (fid) {
    const sel = document.getElementById('mFarm');
    sel.value = fid;
    sel.dispatchEvent(new Event('change'));
  }
}

function updatePlantAge() {
  const planting = document.getElementById('mPlanting').value;
  if (!planting) return;
  const days = Math.max(1, Math.round((Date.now() - new Date(planting).getTime()) / 86400000));
  document.getElementById('mAge').value = Math.min(days, 365);
}

function renderWeatherBox() {
  const w = DEMO_WEATHER[Math.floor(Date.now() / 3600000) % DEMO_WEATHER.length];
  const box = document.getElementById('weatherBox');
  box.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' +
    '  <div class="wb-row">' + icon(w.rain > 15 ? 'cloud-rain' : 'sun') + ' ' + esc(w.condition) + '</div>' +
    '  <span class="badge badge-info">Demonstration weather data</span>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;">' +
    '  <div style="background:#fff;border-radius:10px;padding:10px 12px;"><div style="font-size:11.5px;color:var(--muted);font-weight:700;">TEMP</div><strong style="font-size:17px;">' + toDisplayTemp(w.temp) + tempLabel() + '</strong></div>' +
    '  <div style="background:#fff;border-radius:10px;padding:10px 12px;"><div style="font-size:11.5px;color:var(--muted);font-weight:700;">HUMIDITY</div><strong style="font-size:17px;">' + w.humidity + '%</strong></div>' +
    '  <div style="background:#fff;border-radius:10px;padding:10px 12px;"><div style="font-size:11.5px;color:var(--muted);font-weight:700;">RAIN 7D</div><strong style="font-size:17px;">' + w.rain + ' mm</strong></div>' +
    '  <div style="background:#fff;border-radius:10px;padding:10px 12px;"><div style="font-size:11.5px;color:var(--muted);font-weight:700;">WIND</div><strong style="font-size:17px;">' + w.wind + ' km/h</strong></div>' +
    '</div>' +
    '<p class="wb-note" style="margin-top:10px;">Add a weather API key in a future integration to display live conditions for your farm location. You can override these values in the environmental form above.</p>';
  refreshIcons();
}

/* ---------- Image upload ---------- */
function initImageUpload() {
  const zone = document.getElementById('uploadZone');
  const input = document.getElementById('imgInput');
  const wrap = document.getElementById('imgPreviewWrap');
  const preview = document.getElementById('imgPreview');
  const status = document.getElementById('imgStatus');

  zone.addEventListener('click', function () { input.click(); });
  zone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });
  ['dragover', 'dragleave', 'drop'].forEach(function (evt) {
    zone.addEventListener(evt, function (e) {
      e.preventDefault();
      zone.classList.toggle('dragover', evt === 'dragover');
      if (evt === 'drop' && e.dataTransfer.files && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
    });
  });
  input.addEventListener('change', function () {
    if (input.files && input.files[0]) loadFile(input.files[0]);
  });
  document.getElementById('imgRemove').addEventListener('click', function () {
    attachedImage = null;
    input.value = '';
    wrap.classList.remove('show');
    status.style.display = 'none';
    toast('Image removed', 'info');
  });

  function loadFile(file) {
    if (!/^image\/(png|jpe?g)$/.test(file.type)) { toast('Please upload a JPG or PNG image', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { toast('Image must be under 5 MB', 'error'); return; }
    const reader = new FileReader();
    reader.onload = function () {
      attachedImage = reader.result;
      preview.src = attachedImage;
      wrap.classList.add('show');
      status.style.display = 'flex';
      status.innerHTML = icon('scan-search') + ' Image received — visible-symptom screening will be included in the assessment (simulated inspection).';
      refreshIcons();
      toast('Photo attached to assessment');
    };
    reader.onerror = function () { toast('Could not read that image file', 'error'); };
    reader.readAsDataURL(file);
  }
}

/* ---------- Run assessment ---------- */
function runAssessment() {
  const g = function (id) { return document.getElementById(id); };
  const farmId = g('mFarm').value;
  const vals = {
    crop: g('mCrop').value,
    age: Number(g('mAge').value),
    planting: g('mPlanting').value,
    temperature: Number(g('mTemp').value),
    humidity: Number(g('mHumidity').value),
    rainfall: Number(g('mRain').value),
    soilMoisture: Number(g('mSoil').value),
    irrigationFreq: Number(g('mIrr').value),
    observation: g('mObs').value
  };

  // Validation
  let ok = setInvalid(g('mFarm'), !farmId);
  ok = setInvalid(g('mAge'), !(vals.age >= 1 && vals.age <= 365)) && ok;
  ok = setInvalid(g('mPlanting'), !vals.planting) && ok;
  ok = setInvalid(g('mTemp'), !(vals.temperature >= -5 && vals.temperature <= 60)) && ok;
  ok = setInvalid(g('mHumidity'), !(vals.humidity >= 0 && vals.humidity <= 100)) && ok;
  ok = setInvalid(g('mRain'), !(vals.rainfall >= 0 && vals.rainfall <= 500)) && ok;
  ok = setInvalid(g('mSoil'), !(vals.soilMoisture >= 0 && vals.soilMoisture <= 100)) && ok;
  ok = setInvalid(g('mIrr'), !(vals.irrigationFreq >= 0 && vals.irrigationFreq <= 21)) && ok;
  if (!ok) { toast('Please correct the highlighted fields', 'error'); return; }

  const farm = getFarms().find(function (f) { return f.id === farmId; });
  const farmName = farm ? farm.name : 'Unnamed farm';

  // Analysis animation
  const overlay = document.createElement('div');
  overlay.className = 'analysis-overlay';
  overlay.innerHTML =
    '<div class="radar-wrap"><span class="ring"></span><span class="ring"></span><span class="ring"></span><span class="core"></span></div>' +
    '<div class="analysis-status" id="anStatus">Collecting field signals…</div>' +
    '<div class="analysis-sub">Running transparent demonstration risk logic — no data leaves your browser.</div>';
  document.body.appendChild(overlay);
  requestAnimationFrame(function () { overlay.classList.add('show'); });

  const steps = [
    'Collecting field signals…',
    'Comparing conditions with ' + cropName(vals.crop) + ' agronomic profile…',
    'Scoring disease pressure factors…',
    'Scoring pest pressure factors…',
    'Compiling recommendations…'
  ];
  let i = 0;
  const stepTimer = setInterval(function () {
    i = (i + 1) % steps.length;
    const st = overlay.querySelector('#anStatus');
    if (st) st.textContent = steps[i];
  }, 650);

  setTimeout(function () {
    clearInterval(stepTimer);
    overlay.classList.remove('show');
    setTimeout(function () { overlay.remove(); }, 350);

    const result = evaluateCropRisk({
      crop: vals.crop,
      temperature: vals.temperature,
      humidity: vals.humidity,
      rainfall: vals.rainfall,
      soilMoisture: vals.soilMoisture,
      irrigationFreq: vals.irrigationFreq,
      plantAge: vals.age,
      observation: vals.observation,
      imageAttached: !!attachedImage
    });

    const worse = result.disease.score >= result.pest.score ? result.disease : result.pest;
    const rec = saveAssessment({
      farmId: farmId, farmName: farmName, crop: vals.crop,
      diseaseScore: result.disease.score, diseaseLevel: result.disease.level, diseaseBadge: result.disease.badge,
      pestScore: result.pest.score, pestLevel: result.pest.level, pestBadge: result.pest.badge,
      worseLevel: worse.level, worseBadge: worse.badge,
      inputs: vals
    });

    // Raise an alert for moderate+ results
    [result.disease, result.pest].forEach(function (r, idx) {
      if (r.badge !== 'low') {
        const alerts = getAlerts();
        alerts.unshift({
          id: 'al-' + rec.id + '-' + idx,
          kind: idx === 0 ? 'disease' : 'pest',
          farm: farmName, crop: vals.crop,
          title: (idx === 0 ? 'Disease' : 'Pest') + ' risk ' + r.level.toLowerCase() + ' — ' + cropName(vals.crop) + ' at ' + farmName,
          factors: r.factors.filter(function (f) { return f.dir === 'up'; }).slice(0, 2).map(function (f) { return f.label; }).join(' ') || 'Environmental conditions trending towards risk thresholds.',
          risk: r.badge,
          date: daysAgoISO(0),
          reviewed: false,
          action: r.prevention[0]
        });
        saveAlerts(alerts);
      }
    });

    renderResults(result, vals, farmName);
    renderHistoryMini();
    toast('Assessment complete — ' + worse.level + ' ' + (result.disease.score >= result.pest.score ? 'disease' : 'pest') + ' risk');
  }, 2800);
}

/* ---------- Results rendering ---------- */
function renderResults(result, vals, farmName) {
  document.getElementById('resultsPlaceholder').style.display = 'none';
  const wrap = document.getElementById('resultsWrap');
  wrap.classList.add('show');

  wrap.innerHTML =
    '<div class="panel mb" style="border-top:4px solid var(--green);">' +
    '  <div class="panel-body">' +
    '    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px;">' +
    '      <h2 style="font-size:20px;">Assessment Result</h2>' +
    '      <span class="badge badge-info">' + icon('calendar') + ' ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '</span>' +
    '    </div>' +
    '    <p style="font-size:14px;color:var(--muted);margin-bottom:18px;">' + esc(cropName(vals.crop)) + ' · ' + esc(farmName) + ' · Day ' + vals.age + ' of the crop cycle</p>' +
    '    <div class="score-cards">' + scoreCardHTML('Disease Risk', 'shield-alert', result.disease) + scoreCardHTML('Pest Risk', 'bug', result.pest) + '</div>' +
    '    <div class="demo-note mt" style="width:100%;">' + icon('info') +
    '      <span>Demonstration risk assessment. This result is not a confirmed diagnosis or a validated prediction of future infection. Actual risk depends on crop variety, local conditions and verified agricultural data.</span></div>' +
    '  </div>' +
    '</div>' +

    '<div class="panel mb"><div class="panel-head"><h2>Which factors influenced this result</h2><span class="badge badge-neutral">Transparent rule engine</span></div>' +
    '  <div class="panel-body" style="display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));">' +
    factorBlock('Disease factors', result.disease) + factorBlock('Pest factors', result.pest) +
    '  </div>' +
    '</div>' +

    '<div class="panel mb"><div class="panel-head"><h2>Preventive recommendations</h2></div>' +
    '  <div class="panel-body" style="display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));">' +
    preventBlock('Disease prevention', 'shield-check', result.disease.prevention) +
    preventBlock('Pest prevention', 'bug', result.pest.prevention) +
    '  </div>' +
    '</div>' +

    '<div class="grid-2">' +
    '  <div class="panel"><div class="panel-head"><h2>Risk comparison</h2></div>' +
    '    <div class="panel-body"><div class="donut-wrap"><canvas id="donutChart" aria-label="Risk comparison chart" role="img"></canvas></div></div></div>' +
    '  <div class="panel"><div class="panel-head"><h2>What happens next</h2></div>' +
    '    <div class="panel-body">' +
    '      <div class="mini-timeline">' +
    '        <div class="mini-item"><span class="mi-dot b-' + result.disease.badge + '"></span><div><div style="font-weight:800;font-size:14px;">Disease warning ' + (result.disease.badge === 'low' ? 'not raised' : 'raised') + '</div><div style="font-size:12.5px;color:var(--muted);">' + (result.disease.badge === 'low' ? 'No alert needed at this risk level.' : 'Added to the Disease Alerts page for follow-up.') + '</div></div></div>' +
    '        <div class="mini-item"><span class="mi-dot b-' + result.pest.badge + '"></span><div><div style="font-weight:800;font-size:14px;">Pest warning ' + (result.pest.badge === 'low' ? 'not raised' : 'raised') + '</div><div style="font-size:12.5px;color:var(--muted);">' + (result.pest.badge === 'low' ? 'No alert needed at this risk level.' : 'Added to the Pest Alerts page for follow-up.') + '</div></div></div>' +
    '        <div class="mini-item"><span class="mi-dot" style="background:var(--green);"></span><div><div style="font-weight:800;font-size:14px;">Saved to Crop Health Reports</div><div style="font-size:12.5px;color:var(--muted);">This assessment now appears in your reports timeline and CSV export.</div></div></div>' +
    '      </div>' +
    '      <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap;">' +
    '        <a class="btn btn-primary btn-sm" href="alerts.html">' + icon('bell-ring') + ' Open Warning Centre</a>' +
    '        <a class="btn btn-ghost btn-sm" href="reports.html">' + icon('file-bar-chart') + ' View Reports</a>' +
    '        <button class="btn btn-ghost btn-sm" id="printResultBtn">' + icon('printer') + ' Print</button>' +
    '      </div>' +
    '    </div></div>' +
    '</div>' +

    (result.disease.imageNote ?
      '<div class="demo-note mt" style="width:100%;">' + icon('image') + '<span>' + esc(result.disease.imageNote) + '</span></div>' : '');

  refreshIcons();
  wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.getElementById('printResultBtn').addEventListener('click', function () { window.print(); });

  // Donut chart
  if (typeof Chart === 'undefined') return;
  const ctx = document.getElementById('donutChart').getContext('2d');
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Disease risk', 'Pest risk', 'Headroom'],
      datasets: [{
        data: [result.disease.score, result.pest.score, Math.max(0, 200 - result.disease.score - result.pest.score)],
        backgroundColor: [
          riskColor(result.disease.badge), riskColor(result.pest.badge), '#E8EDE6'
        ],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '62%',
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16, font: { weight: 600 } } }
      }
    }
  });
}

/* ---------- History mini list ---------- */
function renderHistoryMini() {
  const el = document.getElementById('historyMini');
  if (!el) return;
  const list = getAssessments().slice(0, 6);
  if (!list.length) {
    el.innerHTML = '<p style="font-size:13.5px;color:var(--muted);">No assessments yet. Your run history will build a monitoring timeline for reports.</p>';
    return;
  }
  el.innerHTML = '<div class="mini-timeline">' + list.map(function (a) {
    return '<div class="mini-item"><span class="mi-dot b-' + a.worseBadge + '"></span>' +
      '<div style="flex:1;min-width:0;"><div style="font-weight:800;font-size:13.5px;color:var(--charcoal);">' + esc(a.farmName) + '</div>' +
      '<div style="font-size:12px;color:var(--muted);">' + esc(cropName(a.crop)) + ' · Disease ' + a.diseaseScore + ' · Pest ' + a.pestScore + '</div></div>' +
      '<span style="font-size:12px;color:var(--muted);white-space:nowrap;">' + esc(fmtDate(a.date)) + '</span></div>';
  }).join('') + '</div>';
}
