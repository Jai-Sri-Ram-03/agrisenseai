/* ============ AGRISENSE AI — Landing page logic ============ */

document.addEventListener('DOMContentLoaded', function () {
  refreshIcons();

  /* Topbar solid on scroll */
  const topbar = document.getElementById('mkTopbar');
  function onScroll() {
    topbar.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Animate hero panel counters */
  const panel = document.getElementById('heroPanel');
  const counters = [
    { el: document.getElementById('statFields'), to: 12400, suffix: '', label: 'Fields monitored' },
    { el: document.getElementById('statRisk'), to: 34, suffix: '%', label: 'Environmental risk', warn: true },
    { el: document.getElementById('statDisease'), to: 128, suffix: '', label: 'Disease alerts' },
    { el: document.getElementById('statPest'), to: 96, suffix: '', label: 'Pest alerts' }
  ];
  let played = false;
  const io = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting && !played) {
      played = true;
      counters.forEach(function (c) { animateCount(c.el, c.to, c.suffix); });
      io.disconnect();
    }
  }, { threshold: 0.3 });
  io.observe(panel);

  /* Reveal on scroll */
  const revealEls = document.querySelectorAll('.reveal');
  const ro = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('visible'); ro.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  revealEls.forEach(function (el) { ro.observe(el); });

  /* Smooth anchor scroll for nav links */
  document.querySelectorAll('a[data-anchor]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(a.getAttribute('href'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
});

function animateCount(el, to, suffix) {
  const dur = 1600, start = performance.now();
  function tick(now) {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(to * eased).toLocaleString() + (suffix || '');
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
