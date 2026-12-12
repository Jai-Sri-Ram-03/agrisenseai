/* ============ AGRISENSE AI — App shell: sidebar, topbar, guard ============ */

const APP_NAV = [
  { href: 'dashboard.html',  id: 'overview',   label: 'Overview',             icon: 'layout-dashboard' },
  { href: 'farms.html',      id: 'farms',      label: 'My Farms',             icon: 'map-pin' },
  { href: 'monitoring.html', id: 'monitoring', label: 'Crop Monitoring',      icon: 'scan-line' },
  { href: 'analysis.html',   id: 'analysis',   label: 'AI Risk Analysis',     icon: 'brain-circuit' },
  { href: 'alerts.html',     id: 'alerts',     label: 'Disease Alerts',       icon: 'bug' },
  { href: 'alerts.html?tab=pest', id: 'pest',  label: 'Pest Alerts',          icon: 'alert-triangle' },
  { href: 'reports.html',    id: 'reports',    label: 'Crop Health Reports',  icon: 'file-bar-chart' },
  { href: 'settings.html',   id: 'settings',   label: 'Settings',             icon: 'settings' }
];

function renderAppShell(activeId) {
  const user = requireAuth();
  if (!user) return null;

  document.body.classList.add('page-fade');

  const shell = document.createElement('div');
  shell.className = 'app-layout';

  const navLinks = APP_NAV.map(function (n) {
    const isActive = n.id === activeId;
    return '<a href="' + n.href + '"' + (isActive ? ' class="active" aria-current="page"' : '') + '>' + icon(n.icon) + '<span>' + n.label + '</span></a>';
  }).join('');

  const settingsActive = activeId === 'settings' ? ' class="active"' : '';

  shell.innerHTML =
    '<aside class="sidebar" id="sidebar">' +
    '  <a class="brand" href="dashboard.html">' + icon('sprout', 'brand-ic') + '<span style="font-family:var(--font-display);font-weight:600;font-size:19px;">AGRISENSE <span style="color:var(--green);">AI</span></span></a>' +
    '  <nav aria-label="Main navigation">' + navLinks + '</nav>' +
    '  <div class="side-foot">' +
    '    <a href="settings.html"' + settingsActive + '>' + icon('settings') + '<span>Settings</span></a>' +
    '    <a href="#" data-logout>' + icon('log-out') + '<span>Sign out</span></a>' +
    '  </div>' +
    '</aside>' +
    '<div class="sidebar-backdrop" id="sidebarBackdrop"></div>' +
    '<div style="flex:1;min-width:0;display:flex;flex-direction:column;">' +
    '  <header class="topbar">' +
    '    <div class="topbar-left">' +
    '      <button class="menu-toggle" id="menuToggle" aria-label="Open menu">' + icon('menu') + '</button>' +
    '      <span class="page-title" style="font-family:var(--font-display);font-weight:600;">' + esc(currentPageTitle(activeId)) + '</span>' +
    '    </div>' +
    '    <div class="topbar-right">' +
    '      <a class="icon-btn" href="monitoring.html" aria-label="New assessment" title="New assessment" style="width:40px;height:40px;">' + icon('plus') + '</a>' +
    '      <span class="user-chip"><span class="avatar">' + esc(initials(user.name)) + '</span><span class="uc-name">' + esc(user.name.split(' ')[0]) + '</span></span>' +
    '    </div>' +
    '  </header>' +
    '  <main class="main" id="mainContent"><div class="main-wide" id="pageContent"></div></main>' +
    '</div>';

  document.body.prepend(shell);
  refreshIcons();

  document.querySelector('[data-logout]').addEventListener('click', function (e) {
    e.preventDefault();
    logout();
  });

  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  document.getElementById('menuToggle').addEventListener('click', function () {
    sidebar.classList.toggle('open');
    backdrop.classList.toggle('show', sidebar.classList.contains('open'));
  });
  backdrop.addEventListener('click', function () {
    sidebar.classList.remove('open');
    backdrop.classList.remove('show');
  });

  return user;
}

function currentPageTitle(id) {
  const map = {
    overview: 'Overview', farms: 'My Farms', monitoring: 'Crop Monitoring',
    analysis: 'AI Risk Analysis', alerts: 'Disease Alerts', pest: 'Pest Alerts',
    reports: 'Crop Health Reports', settings: 'Settings'
  };
  return map[id] || 'Dashboard';
}

function initials(name) {
  return name.trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase();
}

/* Set page head content into #pageContent */
function setPageHead(contentEl, html) {
  contentEl.innerHTML = html;
}
