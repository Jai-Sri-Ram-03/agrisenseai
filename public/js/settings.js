/* ============ AGRISENSE AI — Settings ============ */

document.addEventListener('DOMContentLoaded', function () {
  const user = renderAppShell('settings');
  if (!user) return;
  const content = document.getElementById('pageContent');

  const prefs = AS.get('prefs', {
    defaultIrrigation: 'Drip',
    showDemoWeather: true,
    notifyDisease: true,
    notifyPest: true,
    notifyCriticalOnly: false
  });
  const unit = tempUnit();

  content.innerHTML =
    '<div class="page-head"><h1>Settings</h1><p class="sub">Your profile and platform preferences. Everything is stored in this browser only.</p></div>' +

    '<div class="grid-2">' +
    /* Profile */
    '<div class="panel"><div class="panel-head"><h2>Farmer profile</h2><span class="badge badge-neutral">Demo account</span></div>' +
    '  <div class="panel-body"><form id="profileForm" class="auth-form" style="gap:16px;" novalidate>' +
    '    <div class="field" data-field><label for="sName">Full name</label><input id="sName" type="text" value="' + esc(user.name) + '" /><span class="error-msg">Please enter your name.</span></div>' +
    '    <div class="field"><label for="sEmail">Email address</label><input id="sEmail" type="email" value="' + esc(user.email) + '" disabled /><span class="hint">Email is fixed for this demonstration account.</span></div>' +
    '    <div class="field" data-field><label for="sPhone">Mobile number</label><input id="sPhone" type="tel" value="' + esc(user.phone || '') + '" /><span class="error-msg">Please enter a valid mobile number.</span></div>' +
    '    <div class="field" data-field><label for="sLocation">Farm location</label><input id="sLocation" type="text" value="' + esc(user.location || '') + '" /><span class="error-msg">Please enter a location.</span></div>' +
    '    <button class="btn btn-primary" type="submit" style="align-self:flex-start;">Save Profile</button>' +
    '  </form></div></div>' +

    '<div>' +
    /* Preferences */
    '<div class="panel mb"><div class="panel-head"><h2>Farm preferences</h2></div>' +
    '  <div class="panel-body">' +
    '    <div class="field"><label for="sIrrigation">Default irrigation method for new farms</label>' +
    '      <select id="sIrrigation">' + IRRIGATION_METHODS.map(function (m) {
        return '<option' + (prefs.defaultIrrigation === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
    '    <label style="display:flex;align-items:center;gap:10px;margin-top:16px;font-size:14px;font-weight:700;cursor:pointer;">' +
    '      <input type="checkbox" id="sDemoWeather" style="width:17px;height:17px;accent-color:var(--emerald);"' + (prefs.showDemoWeather ? ' checked' : '') + ' /> Show simulated weather information on monitoring pages</label>' +
    '  </div></div>' +

    '<div class="panel mb"><div class="panel-head"><h2>Units</h2></div>' +
    '  <div class="panel-body">' +
    '    <div class="field"><label for="sUnit">Temperature units</label>' +
    '      <select id="sUnit"><option value="C"' + (unit === 'C' ? ' selected' : '') + '>Celsius (°C)</option><option value="F"' + (unit === 'F' ? ' selected' : '') + '>Fahrenheit (°F)</option></select></div>' +
    '  </div></div>' +

    /* Notifications */
    '<div class="panel"><div class="panel-head"><h2>Notification preferences</h2><span class="badge badge-info">Simulated in demo</span></div>' +
    '  <div class="panel-body" style="display:flex;flex-direction:column;gap:14px;">' +
    '    <label style="display:flex;align-items:center;gap:10px;font-size:14px;font-weight:700;cursor:pointer;">' +
    '      <input type="checkbox" data-pref="notifyDisease" style="width:17px;height:17px;accent-color:var(--emerald);"' + (prefs.notifyDisease ? ' checked' : '') + ' /> Disease warnings</label>' +
    '    <label style="display:flex;align-items:center;gap:10px;font-size:14px;font-weight:700;cursor:pointer;">' +
    '      <input type="checkbox" data-pref="notifyPest" style="width:17px;height:17px;accent-color:var(--emerald);"' + (prefs.notifyPest ? ' checked' : '') + ' /> Pest warnings</label>' +
    '    <label style="display:flex;align-items:center;gap:10px;font-size:14px;font-weight:700;cursor:pointer;">' +
    '      <input type="checkbox" data-pref="notifyCriticalOnly" style="width:17px;height:17px;accent-color:var(--emerald);"' + (prefs.notifyCriticalOnly ? ' checked' : '') + ' /> Only critical and high risk alerts</label>' +
    '  </div></div>' +
    '</div>' +
    '</div>' +

    /* Data */
    '<div class="panel mt" style="border-color:rgba(192,57,43,0.35);"><div class="panel-head"><h2 style="color:var(--red);">Data reset</h2></div>' +
    '  <div class="panel-body">' +
    '    <p style="font-size:14px;color:var(--muted);margin-bottom:16px;max-width:560px;">This clears every demonstration record stored in this browser — your profile, farms, assessments and alerts — and restores the original sample data. This cannot be undone.</p>' +
    '    <button class="btn btn-danger" id="btnReset">' + icon('trash-2') + ' Reset All Demonstration Data</button>' +
    '  </div></div>';

  refreshIcons();

  /* Profile save */
  document.getElementById('profileForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const name = document.getElementById('sName');
    const phone = document.getElementById('sPhone');
    const location = document.getElementById('sLocation');
    let ok = setInvalid(name, name.value.trim().length < 2);
    ok = setInvalid(phone, !/^[+()\-\s\d]{7,18}$/.test(phone.value.trim())) && ok;
    ok = setInvalid(location, location.value.trim().length < 2) && ok;
    if (!ok) { toast('Please correct the highlighted fields', 'error'); return; }

    const users = AS.get('users', []);
    const u = users.find(function (x) { return x.id === user.id; });
    if (u) { u.name = name.value.trim(); u.phone = phone.value.trim(); u.location = location.value.trim(); AS.set('users', users); }
    AS.set('session', { id: user.id, name: name.value.trim(), email: user.email, phone: phone.value.trim(), location: location.value.trim() });
    toast('Profile saved');
    setTimeout(function () { window.location.reload(); }, 600);
  });

  /* Preferences */
  document.getElementById('sIrrigation').addEventListener('change', function () {
    prefs.defaultIrrigation = this.value; savePrefs(prefs);
  });
  document.getElementById('sDemoWeather').addEventListener('change', function () {
    prefs.showDemoWeather = this.checked; savePrefs(prefs);
  });
  document.getElementById('sUnit').addEventListener('change', function () {
    AS.set('tempUnit', this.value);
    toast('Temperature unit set to ' + (this.value === 'F' ? 'Fahrenheit' : 'Celsius'));
  });
  document.querySelectorAll('[data-pref]').forEach(function (cb) {
    cb.addEventListener('change', function () {
      prefs[cb.getAttribute('data-pref')] = cb.checked;
      savePrefs(prefs);
    });
  });

  /* Reset */
  document.getElementById('btnReset').addEventListener('click', async function () {
    const ok = await confirmDialog({
      title: 'Reset all demonstration data?',
      message: 'Profile, farms, assessments, alerts and preferences will be erased from this browser and sample data restored on next use.',
      confirmLabel: 'Reset Everything', danger: true
    });
    if (!ok) return;
    ['users', 'session', 'farms', 'alerts', 'assessments', 'prefs', 'tempUnit'].forEach(function (k) { AS.remove(k); });
    toast('All demonstration data cleared', 'info');
    setTimeout(function () { window.location.href = 'index.html'; }, 900);
  });
});

function savePrefs(p) { AS.set('prefs', p); toast('Preference saved'); }
