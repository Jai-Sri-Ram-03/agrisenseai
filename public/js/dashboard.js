/* ============ AGRISENSE AI — Farmer dashboard (overview) ============ */

document.addEventListener('DOMContentLoaded', function () {
  const user = renderAppShell('overview');
  if (!user) return;
  const content = document.getElementById('pageContent');
  content.innerHTML = dashboardHTML(user);
  refreshIcons();

  renderStats(content);
  renderRecentAlerts(content);
  renderActivity(content);
  renderCropHealth(content);
  renderCharts(content);
});

function greeting(name) {
  const h = new Date().getHours();
  const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return g + ', ' + name.split(' ')[0] + '.';
}

function dashboardHTML(user) {
  return '' +
  '<div class="page-head">' +
  '  <h1>' + esc(greeting(user.name)) + '</h1>' +
  '  <p class="sub">Here is the current risk picture across your fields. Data shown is demonstration or user-entered.</p>' +
  '</div>' +

  '<div class="stat-grid">' +
  '  <div class="stat-card"><div class="sc-top"><span class="sc-label">Total Farms</span><span class="sc-icon g1">' + icon('map-pin') + '</span></div><span class="sc-value" id="statFarms">–</span><span class="sc-foot" id="statFarmsFoot"></span></div>' +
  '  <div class="stat-card"><div class="sc-top"><span class="sc-label">Crops Monitored</span><span class="sc-icon g1">' + icon('sprout') + '</span></div><span class="sc-value" id="statCrops">–</span><span class="sc-foot" id="statCropsFoot"></span></div>' +
  '  <div class="stat-card"><div class="sc-top"><span class="sc-label">Active Warnings</span><span class="sc-icon g2">' + icon('bell-ring') + '</span></div><span class="sc-value" id="statWarnings">–</span><span class="sc-foot">Unreviewed alerts</span></div>' +
  '  <div class="stat-card"><div class="sc-top"><span class="sc-label">Fields Needing Attention</span><span class="sc-icon g3">' + icon('alert-triangle') + '</span></div><span class="sc-value" id="statAttention">–</span><span class="sc-foot">High or critical risk</span></div>' +
  '</div>' +

  '<div class="grid-2-1">' +
  '  <div class="panel">' +
  '    <div class="panel-head"><h2>Disease Risk Trend <span style="color:var(--muted);font-weight:600;font-size:13px;">· demonstration data, 30 days</span></h2>' +
  '      <a class="panel-link" href="reports.html">Reports ' + icon('arrow-right') + '</a></div>' +
  '    <div class="panel-body"><div style="height:260px;"><canvas id="chartDisease" aria-label="Disease risk trend chart" role="img"></canvas></div></div>' +
  '  </div>' +
  '  <div class="panel">' +
  '    <div class="panel-head"><h2>Environmental Conditions</h2><span class="badge badge-info">Simulated</span></div>' +
  '    <div class="panel-body" id="envConditions"></div>' +
  '  </div>' +
  '</div>' +

  '<div class="grid-2-1 mt">' +
  '  <div class="panel">' +
  '    <div class="panel-head"><h2>Pest Risk Trend <span style="color:var(--muted);font-weight:600;font-size:13px;">· demonstration data, 30 days</span></h2>' +
  '      <a class="panel-link" href="alerts.html?tab=pest">Pest alerts ' + icon('arrow-right') + '</a></div>' +
  '    <div class="panel-body"><div style="height:260px;"><canvas id="chartPest" aria-label="Pest risk trend chart" role="img"></canvas></div></div>' +
  '  </div>' +
  '  <div class="panel">' +
  '    <div class="panel-head"><h2>Monitoring Activity</h2></div>' +
  '    <div class="panel-body" id="activityList"></div>' +
  '  </div>' +
  '</div>' +

  '<div class="grid-2-1 mt">' +
  '  <div class="panel">' +
  '    <div class="panel-head"><h2>Recent Alerts</h2><a class="panel-link" href="alerts.html">Warning centre ' + icon('arrow-right') + '</a></div>' +
  '    <div class="panel-body"><div class="alert-list" id="recentAlerts"></div></div>' +
  '  </div>' +
  '  <div class="panel">' +
  '    <div class="panel-head"><h2>Crop Health Status</h2><a class="panel-link" href="farms.html">My farms ' + icon('arrow-right') + '</a></div>' +
  '    <div class="panel-body" id="cropHealth"></div>' +
  '  </div>' +
  '</div>';
}

/* ---------- Stats ---------- */
function renderStats(root) {
  const farms = getFarms();
  const alerts = getAlerts();
  const unreviewed = alerts.filter(function (a) { return !a.reviewed; });
  const serious = alerts.filter(function (a) { return !a.reviewed && (a.risk === 'high' || a.risk === 'critical'); });

  root.querySelector('#statFarms').textContent = farms.length;
  root.querySelector('#statFarmsFoot').textContent = totalArea(farms) + ' acres under monitoring';
  const uniqueCrops = [];
  farms.forEach(function (f) { if (uniqueCrops.indexOf(f.crop) === -1) uniqueCrops.push(f.crop); });
  root.querySelector('#statCrops').textContent = uniqueCrops.length;
  root.querySelector('#statCropsFoot').textContent = uniqueCrops.map(cropName).join(', ') || '—';
  root.querySelector('#statWarnings').textContent = unreviewed.length;
  root.querySelector('#statAttention').textContent = serious.length;
}

function totalArea(farms) {
  return farms.reduce(function (sum, f) { return sum + Number(f.area || 0); }, 0).toFixed(1);
}

/* ---------- Environmental conditions (simulated) ---------- */
function renderEnv(root) {
  const w = DEMO_WEATHER[Math.floor(Date.now() / 3600000) % DEMO_WEATHER.length];
  const rows = [
    { icon: 'thermometer', label: 'Temperature', value: toDisplayTemp(w.temp) + ' ' + tempLabel(), note: w.condition },
    { icon: 'droplets', label: 'Humidity', value: w.humidity + '%', note: w.humidity > 80 ? 'Disease-favourable' : 'Typical for season' },
    { icon: 'cloud-rain', label: 'Rainfall (7 days)', value: w.rain + ' mm', note: w.rain > 20 ? 'Elevated — watch leaf wetness' : 'Low to moderate' },
    { icon: 'wind', label: 'Wind', value: w.wind + ' km/h', note: 'Spraying conditions ' + (w.wind < 12 ? 'good' : 'marginal') }
  ];
  root.querySelector('#envConditions').innerHTML =
    '<div class="demo-note" style="margin-bottom:16px;">' + icon('info') + '<span>Simulated demonstration weather. Connect a weather API key to show live conditions.</span></div>' +
    rows.map(function (r) {
      return '<div style="display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid var(--line);">' +
        '<span style="width:38px;height:38px;border-radius:11px;background:var(--sage);color:var(--emerald);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' + icon(r.icon) + '</span>' +
        '<div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:700;color:var(--muted);">' + r.label + '</div>' +
        '<div style="font-size:12.5px;color:var(--muted);">' + r.note + '</div></div>' +
        '<strong style="font-family:var(--font-display);font-size:21px;color:var(--forest);white-space:nowrap;">' + r.value + '</strong></div>';
    }).join('');
  refreshIcons();
}

/* ---------- Recent alerts ---------- */
function renderRecentAlerts(root) {
  const el = root.querySelector('#recentAlerts');
  const alerts = getAlerts().filter(function (a) { return !a.reviewed; }).slice(0, 3);
  if (!alerts.length) {
    el.innerHTML = emptyState('bell-off', 'No active warnings', 'All alerts have been reviewed. New risk assessments will appear here.');
    return;
  }
  el.innerHTML = alerts.map(alertItemHTML).join('');
  refreshIcons();
}

/* ---------- Activity ---------- */
function renderActivity(root) {
  const assessments = getAssessments();
  const el = root.querySelector('#activityList');
  const items = assessments.slice(0, 6).map(function (a) {
    return '<div style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);align-items:center;">' +
      '<span style="width:34px;height:34px;border-radius:10px;background:var(--sage);color:var(--emerald);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' + icon('scan-line') + '</span>' +
      '<div style="flex:1;min-width:0;"><div style="font-size:13.5px;font-weight:700;color:var(--charcoal);">' + esc(a.farmName) + '</div>' +
      '<div style="font-size:12.5px;color:var(--muted);">' + esc(cropName(a.crop)) + ' · ' + esc(fmtDate(a.date)) + '</div></div>' +
      '<span class="badge badge-' + a.worseBadge + '">' + esc(a.worseLevel) + '</span></div>';
  }).join('');
  el.innerHTML = items || emptyState('scan-line', 'No assessments yet', 'Run your first early risk assessment from the Crop Monitoring workspace.');
  refreshIcons();
}

/* ---------- Crop health per farm ---------- */
function renderCropHealth(root) {
  const el = root.querySelector('#cropHealth');
  const farms = getFarms();
  if (!farms.length) {
    el.innerHTML = emptyState('map-pin', 'No farms yet', 'Add your first farm to start monitoring crop health.');
    return;
  }
  // Deterministic demonstration health score per farm
  el.innerHTML = farms.map(function (f, i) {
    const alerts = getAlerts().filter(function (a) { return a.farm === f.name; });
    const worst = alerts.reduce(function (m, a) {
      const rank = { low: 1, moderate: 2, high: 3, critical: 4 };
      return Math.max(m, rank[a.risk] || 0);
    }, 0);
    const score = clampNum(92 - worst * 18 - (i % 3) * 4, 30, 96);
    const band = score >= 80 ? 'low' : score >= 60 ? 'moderate' : score >= 40 ? 'high' : 'critical';
    const label = { low: 'Good', moderate: 'Watch', high: 'At risk', critical: 'Severe' }[band];
    return '<div style="padding:13px 0;border-bottom:1px solid var(--line);">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
      '<div style="font-size:14px;font-weight:800;color:var(--charcoal);">' + esc(f.name) + ' <span style="font-weight:600;color:var(--muted);font-size:12.5px;">· ' + esc(cropName(f.crop)) + '</span></div>' +
      '<span class="badge badge-' + band + '">' + label + '</span></div>' +
      '<div class="risk-bar rb-' + band + '"><span style="width:' + score + '%;"></span></div>' +
      '<div style="font-size:12px;color:var(--muted);margin-top:6px;">Health score ' + score + '/100 · demonstration estimate</div></div>';
  }).join('');
}

function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v))); }

/* ---------- Charts ---------- */
function renderCharts(root) {
  renderEnv(root);
  if (typeof Chart === 'undefined') return;

  const labels = SAMPLE_TREND.labels;
  const gridColor = 'rgba(28, 41, 35, 0.07)';
  const fontFace = "'Manrope', sans-serif";

  Chart.defaults.font.family = fontFace;
  Chart.defaults.font.size = 11.5;
  Chart.defaults.color = '#5C6B60';

  const diseaseCtx = root.querySelector('#chartDisease').getContext('2d');
  new Chart(diseaseCtx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Disease risk index',
        data: SAMPLE_TREND.disease,
        borderColor: '#C05621',
        backgroundColor: 'rgba(192, 86, 33, 0.09)',
        fill: true, tension: 0.38, borderWidth: 2.5,
        pointRadius: 0, pointHoverRadius: 5, pointHoverBackgroundColor: '#C05621'
      }]
    },
    options: lineOpts(gridColor)
  });

  const pestCtx = root.querySelector('#chartPest').getContext('2d');
  new Chart(pestCtx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Pest risk index',
        data: SAMPLE_TREND.pest,
        borderColor: '#B47512',
        backgroundColor: 'rgba(217, 142, 43, 0.1)',
        fill: true, tension: 0.38, borderWidth: 2.5,
        pointRadius: 0, pointHoverRadius: 5, pointHoverBackgroundColor: '#B47512'
      }]
    },
    options: lineOpts(gridColor)
  });
}

function lineOpts(gridColor) {
  return {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1D2923', padding: 12, cornerRadius: 10,
        titleFont: { weight: 700 }, bodyFont: { weight: 600 }
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } },
      y: {
        min: 0, max: 100,
        grid: { color: gridColor },
        ticks: { stepSize: 25 }
      }
    }
  };
}

