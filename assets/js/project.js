/** project.js: behaviour shared by every project page. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var frames = Array.prototype.slice.call(document.querySelectorAll('.gallery .p')).sort(function (a, b) { return a.dataset.num - b.dataset.num; });
  var pad = function (n) { return String(n).padStart(2, '0'); };

  window.toggleMenu = function () {
    var menu = $('mobileMenu'), btn = $('hamburgerBtn');
    menu.classList.toggle('active'); btn.classList.toggle('active');
    btn.setAttribute('aria-expanded', String(menu.classList.contains('active')));
    document.body.style.overflow = menu.classList.contains('active') ? 'hidden' : '';
  };
  if (!window.toggleMobileDropdown) window.toggleMobileDropdown = function (btn) {
    btn.classList.toggle('open'); var c = btn.nextElementSibling; if (c) c.classList.toggle('open');
  };

  /* Opening */
  if (!reduced && window.gsap) {
    gsap.from('#tl1', { y: '110%', duration: 1, ease: 'power4.out', delay: 0.35 });
    gsap.from('#metaRow', { autoAlpha: 0, y: 12, duration: 0.6, ease: 'power3.out', delay: 0.7 });
  }

  /* Coming back with the Back button: the browser restores the page as it was left, with the curtain closed. Open it again. */
  window.addEventListener('pageshow', function (e) {
    var curtain = $('page-curtain');
    if (!e.persisted || !curtain) return;
    if (window.gsap) { gsap.killTweensOf(curtain); gsap.set(curtain, { y: '100%' }); } else curtain.style.transform = 'translateY(100%)';
    curtain.style.pointerEvents = 'none';
    document.body.style.overflow = '';
  });

  /* Photographs clear as they come into view; the counter follows what is on screen */
  var num = $('fcNum'), counter = $('frame-counter');
  $('fcTotal').textContent = pad(frames.length);
  if (frames.length > 1) counter.classList.add('on');
  if (reduced || !('IntersectionObserver' in window)) {
    frames.forEach(function (f) { f.classList.add('developed'); });
  } else {
    var see = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('developed'); see.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    frames.forEach(function (f) { see.observe(f); });
  }
  if ('IntersectionObserver' in window) {
    var on = {}, mid = new IntersectionObserver(function (es) {
      es.forEach(function (e) { on[e.target.dataset.num] = e.isIntersecting; });
      var now = Object.keys(on).filter(function (k) { return on[k]; }).map(Number); /* side by side: the lowest number counts */
      if (now.length) num.textContent = pad(Math.min.apply(null, now));
    }, { rootMargin: '-48% 0px -48% 0px' });
    frames.forEach(function (f) { mid.observe(f); });
    /* The counter belongs to the photographs: it leaves with the last one */
    if (frames.length > 1) new IntersectionObserver(function (es) {
      counter.classList.toggle('on', es[es.length - 1].isIntersecting);
    }, { rootMargin: '-30% 0px -50% 0px' }).observe(frames[0].closest('.gallery') || document.querySelector('.gallery'));
  }

  /* Full-screen view uses the original file */
  var lb = $('lb'), img = $('lbImg'), ctr = $('lbCounter'), idx = 0, last = null;
  function show(i) {
    idx = (i + frames.length) % frames.length;
    var im = frames[idx].querySelector('img');
    img.src = im.dataset.full || im.src; img.alt = im.alt;
    ctr.textContent = pad(idx + 1) + '  /  ' + pad(frames.length);
  }
  function open(i) { last = document.activeElement; show(i); lb.classList.add('active'); document.body.style.overflow = 'hidden'; $('lbClose').focus(); }
  function close() { lb.classList.remove('active'); document.body.style.overflow = ''; if (last) last.focus(); }
  function shift(d) {
    if (reduced || !window.gsap) return show(idx + d);
    gsap.to(img, { opacity: 0, x: d * -40, duration: 0.16, onComplete: function () { show(idx + d); gsap.fromTo(img, { opacity: 0, x: d * 40 }, { opacity: 1, x: 0, duration: 0.2 }); } });
  }
  frames.forEach(function (f, i) {
    f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Open photograph ' + (i + 1) + ' full screen');
    f.addEventListener('click', function () { open(i); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
  });
  $('lbClose').addEventListener('click', close);
  $('lbPrev').addEventListener('click', function () { shift(-1); });
  $('lbNext').addEventListener('click', function () { shift(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('active')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') shift(-1);
    if (e.key === 'ArrowRight') shift(1);
  });
  var tx = 0;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) shift(dx < 0 ? 1 : -1); });

  var bar = $('progress');
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
  }, { passive: true });
})();
