/* ============ AGRISENSE AI — Crop health reports ============ */

let reportFilters = { farm: 'all', days: '30' };

document.addEventListener('DOMContentLoaded', function () {
  const user = renderAppShell('reports');
  if (!user) return;
  const content = document.getElementById('pageContent');

  content.innerHTML =
    '<div class="page-head" style="display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:flex-start;">' +
    '  <div><h1>Crop Health Reports</h1><p class="sub">Consolidated risk and monitoring history across your farms. Demonstration data.</p></div>' +
    '  <div style="display:flex;gap:10px;" class="no-print">' +
    '    <button class="btn btn-ghost" id="btnPrint">' + icon('printer') + ' Print Report</button>' +
    '    <button class="btn btn-primary" id="btnCsv">' + icon('download') + ' Export CSV</button>' +
    '  </div>' +
    '</div>' +

    '<div class="filter-bar no-print">' +
    '  <label for="rFarm">Farm</label><select id="rFarm"><option value="all">All farms</option></select>' +
    '  <label for="rDays">Period</label>' +
    '  <select id="rDays"><option value="7">Last 7 days</option><option value="30" selected>Last 30 days</option><option value="90">Last 90 days</option></select>' +
    '  <span class="spacer"></span>' +
    '  <span class="result-count" id="rCount"></span>' +
    '</div>' +

    '<div id="reportBody"></div>';

  refreshIcons();

  const farmSel = document.getElementById('rFarm');
  getFarms().forEach(function (f) {
    const opt = document.createElement('option');
    opt.value = f.name; opt.textContent = f.name;
    farmSel.appendChild(opt);
  });
  farmSel.addEventListener('change', function () { reportFilters.farm = this.value; renderReport(); });
  document.getElementById('rDays').addEventListener('change', function () { reportFilters.days = this.value; renderReport(); });
  document.getElementById('btnPrint').addEventListener('click', function () { window.print(); });
  document.getElementById('btnCsv').addEventListener('click', exportCsv);

  renderReport();
});

function reportData() {
  const days = Number(reportFilters.days);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const assessments = getAssessments().filter(function (a) {
    if (reportFilters.farm !== 'all' && a.farmName !== reportFilters.farm) return false;
    return new Date(a.date) >= cutoff;
  });
  const alerts = getAlerts().filter(function (a) {
    if (reportFilters.farm !== 'all' && a.farm !== reportFilters.farm) return false;
    return new Date(a.date) >= cutoff;
  });
  return { assessments: assessments, alerts: alerts };
}

function renderReport() {
  const data = reportData();
  const el = document.getElementById('reportBody');
  document.getElementById('rCount').textContent =
    data.assessments.length + ' assessments · ' + data.alerts.length + ' warnings in period';

  if (!data.assessments.length && !data.alerts.length) {
    el.innerHTML = emptyState('file-bar-chart', 'No report data in this period',
      'Run a few risk assessments in the Crop Monitoring workspace, or widen the date filter.',
      '<a class="btn btn-primary" href="monitoring.html">Go to Crop Monitoring</a>');
    refreshIcons();
    return;
  }

  el.innerHTML =
    /* Summary */
    '<div class="panel mb"><div class="panel-head"><h2>Farm health summary</h2></div><div class="panel-body" id="repSummary"></div></div>' +

    /* Risk distribution */
    '<div class="grid-2 mb">' +
    '  <div class="panel"><div class="panel-head"><h2>Risk distribution</h2></div>' +
    '    <div class="panel-body"><div class="donut-wrap"><canvas id="repDonut" aria-label="Risk distribution chart" role="img"></canvas></div></div></div>' +
    '  <div class="panel"><div class="panel-head"><h2>Risk score history</h2></div>' +
    '    <div class="panel-body"><div style="height:230px;"><canvas id="repLine" aria-label="Risk history chart" role="img"></canvas></div></div></div>' +
    '</div>' +

    /* Environmental history */
    '<div class="panel mb"><div class="panel-head"><h2>Environmental history <span class="badge badge-info" style="margin-left:8px;">Simulated</span></h2></div>' +
    '  <div class="panel-body"><div style="height:220px;"><canvas id="repEnv" aria-label="Environmental history chart" role="img"></canvas></div></div></div>' +

    /* Monitoring timeline */
    '<div class="panel mb"><div class="panel-head"><h2>Crop monitoring timeline</h2></div>' +
    '  <div class="panel-body"><div class="table-wrap"><table class="data" id="repTable"><thead><tr>' +
    '    <th>Date</th><th>Farm</th><th>Crop</th><th>Disease</th><th>Pest</th><th>Worst</th>' +
    '  </tr></thead><tbody></tbody></table></div></div></div>' +

    '<p style="font-size:12.5px;color:var(--muted);">Demonstration report compiled from user-entered assessments and simulated trend data. Not a validated agronomic record.</p>';

  renderSummary(data, el);
  renderCharts(data, el);
  renderTimeline(data, el);
  refreshIcons();
}

function renderSummary(data, root) {
  const as = data.assessments;
  const avg = function (arr) { return arr.length ? Math.round(arr.reduce(function (s, v) { return s + v; }, 0) / arr.length) : 0; };
  const dAvg = avg(as.map(function (a) { return a.diseaseScore; }));
  const pAvg = as.length ? avg(as.map(function (a) { return a.pestScore; })) : 0;
  const criticals = data.alerts.filter(function (a) { return a.risk === 'critical' || a.risk === 'high'; }).length;
  const reviewedPct = data.alerts.length
    ? Math.round(data.alerts.filter(function (a) { return a.reviewed; }).length / data.alerts.length * 100)
    : 100;

  root.querySelector('#repSummary').innerHTML =
    '<div class="stat-grid" style="margin-bottom:0;">' +
    '  <div class="stat-card"><div class="sc-top"><span class="sc-label">Assessments run</span><span class="sc-icon g1">' + icon('scan-line') + '</span></div><span class="sc-value">' + as.length + '</span><span class="sc-foot">In selected period</span></div>' +
    '  <div class="stat-card"><div class="sc-top"><span class="sc-label">Avg disease risk</span><span class="sc-icon g2">' + icon('shield-alert') + '</span></div><span class="sc-value">' + dAvg + '</span><span class="sc-foot">Illustrative index / 100</span></div>' +
    '  <div class="stat-card"><div class="sc-top"><span class="sc-label">Avg pest risk</span><span class="sc-icon g2">' + icon('bug') + '</span></div><span class="sc-value">' + pAvg + '</span><span class="sc-foot">Illustrative index / 100</span></div>' +
    '  <div class="stat-card"><div class="sc-top"><span class="sc-label">High/critical warnings</span><span class="sc-icon g3">' + icon('alert-triangle') + '</span></div><span class="sc-value">' + criticals + '</span><span class="sc-foot">' + reviewedPct + '% of warnings reviewed</span></div>' +
    '</div>';
  refreshIcons();
}

function renderCharts(data, root) {
  if (typeof Chart === 'undefined') return;
  const as = data.assessments.slice(0, 14).reverse(); // chronological
  const labels = as.map(function (a) { return fmtDate(a.date); });

  new Chart(root.querySelector('#repDonut').getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: ['Low', 'Moderate', 'High', 'Critical'],
      datasets: [{
        data: [
          data.alerts.filter(function (a) { return a.risk === 'low'; }).length,
          data.alerts.filter(function (a) { return a.risk === 'moderate'; }).length,
          data.alerts.filter(function (a) { return a.risk === 'high'; }).length,
          data.alerts.filter(function (a) { return a.risk === 'critical'; }).length
        ],
        backgroundColor: ['#2E7D4F', '#C98A1B', '#C05621', '#C0392B'],
        borderWidth: 0
      }]
    },
    options: donutOpts()
  });

  new Chart(root.querySelector('#repLine').getContext('2d'), {
    type: 'line',
    data: {
      labels: labels.length ? labels : ['No data'],
      datasets: [
        { label: 'Disease', data: as.map(function (a) { return a.diseaseScore; }), borderColor: '#C05621', tension: 0.35, borderWidth: 2.5, pointRadius: 3 },
        { label: 'Pest', data: as.map(function (a) { return a.pestScore; }), borderColor: '#B47512', tension: 0.35, borderWidth: 2.5, pointRadius: 3 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { weight: 600 } } } },
      scales: {
        x: { grid: { display: false } },
        y: { min: 0, max: 100, grid: { color: 'rgba(28,41,35,0.07)' } }
      }
    }
  });

  new Chart(root.querySelector('#repEnv').getContext('2d'), {
    type: 'bar',
    data: {
      labels: SAMPLE_TREND.labels,
      datasets: [
        {
          label: 'Temperature (°C)', data: SAMPLE_TREND.disease.map(function (v, i) { return 22 + (i % 9); }),
          backgroundColor: 'rgba(101, 168, 120, 0.55)', borderRadius: 4, yAxisID: 'y'
        },
        {
          label: 'Humidity (%)', data: SAMPLE_TREND.pest.map(function (v, i) { return 60 + (i % 30); }),
          type: 'line', borderColor: '#2C6E8A', backgroundColor: 'rgba(44,110,138,0.1)', fill: true,
          tension: 0.35, borderWidth: 2.5, pointRadius: 0, yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { weight: 600 } } } },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
        y: { position: 'left', min: 0, max: 50, grid: { color: 'rgba(28,41,35,0.07)' }, title: { display: true, text: '°C' } },
        y1: { position: 'right', min: 0, max: 100, grid: { display: false }, title: { display: true, text: '%' } }
      }
    }
  });
}

function donutOpts() {
  return {
    responsive: true, maintainAspectRatio: false, cutout: '62%',
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: 600 } } } }
  };
}

function renderTimeline(data, root) {
  const tbody = root.querySelector('#repTable tbody');
  const rows = data.assessments.map(function (a) {
    return '<tr>' +
      '<td>' + esc(fmtDate(a.date)) + '</td>' +
      '<td>' + esc(a.farmName) + '</td>' +
      '<td>' + esc(cropName(a.crop)) + '</td>' +
      '<td><span class="badge badge-' + a.diseaseBadge + '">' + a.diseaseScore + ' · ' + esc(a.diseaseLevel) + '</span></td>' +
      '<td><span class="badge badge-' + a.pestBadge + '">' + a.pestScore + ' · ' + esc(a.pestLevel) + '</span></td>' +
      '<td>' + esc(a.worseLevel) + '</td>' +
      '</tr>';
  }).join('');
  tbody.innerHTML = rows || '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:26px;">No assessments in this period.</td></tr>';
}

/* ---------- CSV export ---------- */
function exportCsv() {
  const data = reportData();
  if (!data.assessments.length && !data.alerts.length) {
    toast('No data in the selected period to export', 'error');
    return;
  }
  const rows = [['Date', 'Type', 'Farm', 'Crop', 'Detail', 'Disease score', 'Pest score', 'Risk level', 'Reviewed']];

  data.assessments.forEach(function (a) {
    rows.push([new Date(a.date).toISOString().slice(0, 10), 'Assessment', a.farmName, cropName(a.crop),
      'Risk assessment run', a.diseaseScore, a.pestScore, a.worseLevel, '—']);
  });
  data.alerts.forEach(function (a) {
    rows.push([a.date, a.kind === 'pest' ? 'Pest warning' : 'Disease warning', a.farm, cropName(a.crop),
      a.title, '', '', a.risk.charAt(0).toUpperCase() + a.risk.slice(1), a.reviewed ? 'Yes' : 'No']);
  });

  const csv = rows.map(function (r) {
    return r.map(function (cell) { return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\r\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'agrisense-report-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast('Report exported as CSV');
}
