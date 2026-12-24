/* Shared behaviour: header state, image zoom and quiet cursor effects. No libraries. */
(function () {
  'use strict';
  var root = document.documentElement, nav = document.querySelector('nav.site');
  var calm = !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* reading progress on project pages, current section on the home page */
  var bar = nav && nav.querySelector('.progress'), links = [].slice.call(document.querySelectorAll('.nav-links a[href^="#"]')), queued = false;
  function onScroll() {
    queued = false; var max = root.scrollHeight - innerHeight, y = window.pageYOffset;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (links.length) { var now = null; links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < innerHeight * 0.35) now = a; }); if (max - y < 4) now = links[links.length - 1]; links.forEach(function (a) { a.classList.toggle('on', a === now); if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true }); addEventListener('resize', onScroll); onScroll();

  /* click a figure to see it full size */
  if (window.HTMLDialogElement) [].forEach.call(document.querySelectorAll('img.hero-img'), function (img) {
    if (img.closest('noscript')) return; var b = document.createElement('button'); b.type = 'button'; b.className = 'zoom'; b.setAttribute('aria-label', 'Enlarge image: ' + img.alt); img.parentNode.insertBefore(b, img); b.appendChild(img);
    b.addEventListener('click', function () { var d = document.createElement('dialog'), i = document.createElement('img'), c = document.createElement('button'); d.className = 'shot'; i.src = img.src; i.alt = img.alt; c.type = 'button'; c.textContent = 'Close'; d.appendChild(i); d.appendChild(c); document.body.appendChild(d); d.addEventListener('click', function () { d.close(); }); d.addEventListener('close', function () { d.remove(); b.focus(); }); d.showModal(); });
  });

  if (!mouse || calm) return;

  /* graph paper under the cursor, with a point plotted at the nearest crossing */
  var paper = document.createElement('div'), dot = document.createElement('div'), G = 28, tx = 0, ty = 0, x = null, y = 0, raf = 0, idle; paper.className = 'paper'; dot.className = 'paper-dot'; paper.setAttribute('aria-hidden', 'true'); dot.setAttribute('aria-hidden', 'true'); document.body.appendChild(paper); document.body.appendChild(dot);
  function step() { raf = 0; x += (tx - x) * 0.18; y += (ty - y) * 0.18; paper.style.setProperty('--mx', x.toFixed(1) + 'px'); paper.style.setProperty('--my', y.toFixed(1) + 'px'); if (Math.abs(tx - x) + Math.abs(ty - y) > 0.4) raf = requestAnimationFrame(step); }
  var CARD = '.proj-card, .edu-item, .svc-card, .detail-card, .next-card, .tl-item', live = null;
  function release() { if (live) { live.classList.remove('live'); live.style.setProperty('--tx', '0px'); live.style.setProperty('--ty', '0px'); live = null; } }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return; tx = e.clientX; ty = e.clientY; if (x === null) { x = tx; y = ty; } if (!raf) raf = requestAnimationFrame(step);
    dot.style.transform = 'translate(' + Math.round(tx / G) * G + 'px,' + Math.round(ty / G) * G + 'px)'; root.classList.add('moving'); root.classList.toggle('plot', !(e.target.closest && e.target.closest('p, li, h1, h2, h3, dd, dt, a, button, img, .tl-company, .tl-role, .tl-context, .stat, .tag, .viz'))); clearTimeout(idle); idle = setTimeout(function () { root.classList.remove('moving'); }, 1400);
    var c = e.target.closest ? e.target.closest(CARD) : null; if (c !== live) release(); if (!c) return; live = c; c.classList.add('live'); var r = c.getBoundingClientRect(), u = (tx - r.left) / r.width, v = (ty - r.top) / r.height;
    c.style.setProperty('--cx', (tx - r.left).toFixed(0) + 'px'); c.style.setProperty('--cy', (ty - r.top).toFixed(0) + 'px'); c.style.setProperty('--p', Math.max(0, Math.min(1, v)).toFixed(3)); c.style.setProperty('--tx', ((0.5 - u) * 8).toFixed(1) + 'px'); c.style.setProperty('--ty', ((0.5 - v) * 6).toFixed(1) + 'px');
  }, { passive: true });
  document.addEventListener('pointerleave', function () { root.classList.remove('moving'); release(); });
})();
