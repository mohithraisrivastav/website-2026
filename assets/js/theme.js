/**
 * theme.js — Syncs --nav-height CSS variable to the rendered navbar height.
 * Loaded synchronously in <head> so the variable is available before first paint.
 */
(function () {
    function _syncNavHeight() {
        var nav = document.querySelector('.navbar');
        if (!nav || nav.classList.contains('is-small')) return;
        var h = nav.getBoundingClientRect().height;
        if (h > 0) {
            document.documentElement.style.setProperty('--nav-height', Math.ceil(h) + 'px');
        }
    }

    var _resizeTimer;
    function _onResize() {
        cancelAnimationFrame(_resizeTimer);
        _resizeTimer = requestAnimationFrame(function () {
            requestAnimationFrame(_syncNavHeight);
        });
    }

    function _bindNavHeightSync() {
        _syncNavHeight();
        window.addEventListener('resize', _onResize);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _bindNavHeightSync);
    } else {
        _bindNavHeightSync();
    }
})();

/* First visit: hold a plain cream page until the monogram opening is ready, so the page does not flash first.
 * Released as soon as the page is parsed, and never held longer than 1.2 seconds. */
(function () {
    try {
        if (sessionStorage.getItem('site-loaded') || sessionStorage.getItem('pt-navigating')) return;
        if (document.readyState !== 'loading' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var hold = document.createElement('style');
        hold.textContent = 'html::before{content:"";position:fixed;inset:0;background:#FCFAF6;z-index:999999}';
        document.head.appendChild(hold);
        var release = function () { hold.remove(); };
        document.addEventListener('DOMContentLoaded', release);
        setTimeout(release, 1200);
    } catch (e) {}
})();
