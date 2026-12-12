/* ============ AGRISENSE AI — AI Risk Analysis (interactive simulator) ============ */

const SIM_DEFAULTS = { temperature: 28, humidity: 72, rainfall: 20, soilMoisture: 55, irrigationFreq: 4, plantAge: 45 };

document.addEventListener('DOMContentLoaded', function () {
  const user = renderAppShell('analysis');
  if (!user) return;
  const content = document.getElementById('pageContent');

  content.innerHTML =
    '<div class="page-head">' +
    '  <h1>AI Risk Analysis</h1>' +
    '  <p class="sub">Explore how the demonstration risk engine responds to changing field conditions — before you run a full assessment.</p>' +
    '</div>' +

    '<div class="demo-note mb" style="width:100%;">' + icon('info') +
    '  <span>This explorer runs the same transparent rule engine as the monitoring workspace. It is an educational simulation, not a validated prediction. No sensor data is used.</span></div>' +

    '<div class="grid-2-1">' +
    '  <div class="panel">' +
    '    <div class="panel-head"><h2>Live scenario explorer</h2><select id="aCrop" style="font-family:var(--font-body);font-size:14px;font-weight:700;color:var(--ink);border:1.5px solid var(--line);border-radius:8px;padding:8px 12px;background:#fff;">' +
             CROPS.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('') + '</select></div>' +
    '    <div class="panel-body" id="sliders"></div>' +
    '  </div>' +
    '  <div class="panel">' +
    '    <div class="panel-head"><h2>Current risk picture</h2></div>' +
    '    <div class="panel-body">' +
    '      <div class="donut-wrap" style="height:190px;"><canvas id="aDonut" aria-label="Risk distribution" role="img"></canvas></div>' +
    '      <div id="aScores" style="margin-top:16px;display:flex;flex-direction:column;gap:12px;"></div>' +
    '    </div>' +
    '  </div>' +
    '</div>' +

    '<div class="panel mt"><div class="panel-head"><h2>Top contributing factors</h2><span class="badge badge-neutral">Updates live</span></div>' +
    '  <div class="panel-body" id="aFactors" style="display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));"></div>' +
    '</div>' +

    '<div class="panel mt"><div class="panel-head"><h2>Crop risk condition reference</h2><span class="badge badge-neutral">Agronomic profiles used by the engine</span></div>' +
    '  <div class="table-wrap"><table class="data"><thead><tr>' +
    '    <th>Crop</th><th>Ideal temperature</th><th>Ideal humidity</th><th>Primary disease pressures</th><th>Key pests</th>' +
    '  </tr></thead><tbody>' +
    CROPS.map(function (c) {
      const p = CROP_PROFILE[c.id];
      return '<tr><td><strong>' + c.name + '</strong></td>' +
        '<td>' + p.optimalTemp[0] + '–' + p.optimalTemp[1] + ' °C</td>' +
        '<td>' + p.optimalHumidity[0] + '–' + p.optimalHumidity[1] + '%</td>' +
        '<td style="max-width:320px;">' + esc(p.diseaseNote) + '</td>' +
        '<td>' + p.pests.map(esc).join(', ') + '</td></tr>';
    }).join('') +
    '  </tbody></table></div>' +
    '</div>';

  refreshIcons();
  buildSliders();
  document.getElementById('aCrop').addEventListener('change', updateSim);

  if (typeof Chart === 'undefined') {
    document.getElementById('aDonut').closest('.donut-wrap').innerHTML =
      '<p style="color:var(--muted);font-size:13.5px;padding:20px 0;text-align:center;">Risk chart could not load (chart library unavailable). The scores and factors below still update live.</p>';
  }
  let donut = null;
  if (typeof Chart !== 'undefined') {
    donut = new Chart(document.getElementById('aDonut').getContext('2d'), {
      type: 'doughnut',
      data: { labels: ['Disease', 'Pest', 'Headroom'], datasets: [{ data: [30, 25, 145], backgroundColor: ['#C05621', '#B47512', '#E8EDE6'], borderWidth: 0 }] },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '62%',
        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { weight: 600 } } } }
      }
    });
  }

  const simState = Object.assign({}, SIM_DEFAULTS);
  window.__simState = simState;

  function buildSliders() {
    const defs = [
      { key: 'temperature', label: 'Temperature', min: 5, max: 50, step: 1, unit: '°C' },
      { key: 'humidity', label: 'Humidity', min: 10, max: 100, step: 1, unit: '%' },
      { key: 'rainfall', label: 'Rainfall (7 days)', min: 0, max: 150, step: 5, unit: ' mm' },
      { key: 'soilMoisture', label: 'Soil moisture', min: 5, max: 100, step: 1, unit: '%' },
      { key: 'irrigationFreq', label: 'Irrigation frequency', min: 0, max: 14, step: 1, unit: '×/week' },
      { key: 'plantAge', label: 'Plant age', min: 5, max: 180, step: 5, unit: ' days' }
    ];
    document.getElementById('sliders').innerHTML = defs.map(function (d) {
      return '<div style="margin-bottom:20px;">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:8px;">' +
        '<label style="font-size:13.5px;font-weight:800;color:var(--charcoal);">' + d.label + '</label>' +
        '<strong style="font-size:13.5px;color:var(--emerald);" id="val-' + d.key + '"></strong></div>' +
        '<input type="range" data-key="' + d.key + '" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + SIM_DEFAULTS[d.key] + '" style="width:100%;accent-color:var(--emerald);cursor:pointer;" aria-label="' + d.label + '" />' +
        '</div>';
    }).join('');

    document.querySelectorAll('#sliders input[type=range]').forEach(function (r) {
      r.addEventListener('input', function () {
        simState[r.getAttribute('data-key')] = Number(r.value);
        updateSim();
      });
    });
    updateSim();
  }

  function updateSim() {
    const crop = document.getElementById('aCrop').value;
    const result = evaluateCropRisk({
      crop: crop,
      temperature: simState.temperature,
      humidity: simState.humidity,
      rainfall: simState.rainfall,
      soilMoisture: simState.soilMoisture,
      irrigationFreq: simState.irrigationFreq,
      plantAge: simState.plantAge,
      observation: 'none',
      imageAttached: false
    });

    // Slider value labels
    document.getElementById('val-temperature').textContent = simState.temperature + ' °C';
    document.getElementById('val-humidity').textContent = simState.humidity + '%';
    document.getElementById('val-rainfall').textContent = simState.rainfall + ' mm';
    document.getElementById('val-soilMoisture').textContent = simState.soilMoisture + '%';
    document.getElementById('val-irrigationFreq').textContent = simState.irrigationFreq + '×/week';
    document.getElementById('val-plantAge').textContent = simState.plantAge + ' days';

    // Donut
    if (typeof donut !== 'undefined' && donut) {
      donut.data.datasets[0].data = [result.disease.score, result.pest.score, Math.max(0, 200 - result.disease.score - result.pest.score)];
      donut.data.datasets[0].backgroundColor = [riskColor(result.disease.badge), riskColor(result.pest.badge), '#E8EDE6'];
      donut.update();
    }

    // Score rows
    document.getElementById('aScores').innerHTML = [
      scoreRow('Disease', result.disease), scoreRow('Pest', result.pest)
    ].join('');

    // Factors
    document.getElementById('aFactors').innerHTML =
      factorBlock('Disease factors', result.disease) + factorBlock('Pest factors', result.pest);
    refreshIcons();
  }

  function scoreRow(label, r) {
    return '<div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
      '<span style="font-size:13.5px;font-weight:800;color:var(--charcoal);">' + label + '</span>' +
      '<span style="font-size:13px;font-weight:800;color:var(--muted);">' + r.score + ' · ' + r.level + '</span></div>' +
      '<div class="risk-bar rb-' + r.badge + '"><span style="width:' + r.score + '%;"></span></div></div>';
  }
});
