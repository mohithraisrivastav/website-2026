/**
 * film-clips.js (Films)
 * When a film's still reaches the middle of the screen it becomes a silent clip of that film.
 * One at a time. The still stays underneath, so nothing changes if the clip cannot play.
 */
(function () {
    'use strict';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (navigator.connection && navigator.connection.saveData) return;
    var stills = Array.prototype.slice.call(document.querySelectorAll('.film-still[data-clip]'));
    if (!stills.length) return;
    var LENGTH = 16, clips = [], current = null, wait = 0;

    function url(d) {
        var o = encodeURIComponent(location.origin);
        return d.platform === 'youtube'
            ? 'https://www.youtube.com/embed/' + d.id + '?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&playsinline=1&rel=0&iv_load_policy=3&enablejsapi=1&start=' + d.at + '&origin=' + o
            : 'https://player.vimeo.com/video/' + d.id + '?background=1&autoplay=1&muted=1&loop=1&autopause=0&dnt=1&quality=' + (window.innerWidth < 800 ? '540p' : '1080p') + '#t=' + d.at + 's';
    }
    function send(f, m) { try { f.contentWindow.postMessage(JSON.stringify(m), '*'); } catch (e) {} }

    /* A clip is loaded out of sight while its still approaches, so it is ready by mid-screen */
    function load(still) {
        var d = { platform: still.dataset.platform, id: still.dataset.clip, at: +still.dataset.clipAt || 0 };
        var f = document.createElement('iframe');
        f.className = 'film-clip'; f.tabIndex = -1; f.title = ''; f.setAttribute('aria-hidden', 'true');
        f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.src = url(d);
        still.insertBefore(f, still.querySelector('img').nextSibling);
        f.addEventListener('load', function () { if (d.platform === 'youtube') send(f, { event: 'listening', id: 1 }); });
        clips.push({ still: still, frame: f, d: d, ready: false });
    }
    function drop(c) {
        clips.splice(clips.indexOf(c), 1);
        c.frame.classList.remove('is-playing');
        setTimeout(function () { c.frame.remove(); }, 700);
    }
    /* Only the still at mid-screen ever shows its clip */
    function show() { clips.forEach(function (c) { c.frame.classList.toggle('is-playing', c.ready && c.still === current); }); }

    window.addEventListener('message', function (e) {
        var c = clips.filter(function (k) { return k.frame.contentWindow === e.source; })[0];
        if (!c) return;
        var m; try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
        var f = c.frame, d = c.d, t = null;
        if (d.platform === 'youtube') {
            if (m.info && typeof m.info.currentTime === 'number') t = m.info.currentTime;
        } else {
            if (m.event === 'ready') { send(f, { method: 'addEventListener', value: 'timeupdate' }); send(f, { method: 'setCurrentTime', value: d.at }); }
            if ((m.event === 'timeupdate' || m.event === 'playProgress') && m.data) t = m.data.seconds;
        }
        if (t === null) return;
        /* YouTube prints its title for the first moments; keep the still until it has gone */
        if (!c.ready && t > d.at + (d.platform === 'youtube' ? 3.4 : 0.25) && t < d.at + LENGTH + 4) { c.ready = true; show(); }
        if (c.ready && t > d.at + LENGTH) {
            if (d.platform === 'youtube') send(f, { event: 'command', func: 'seekTo', args: [d.at + 1, true] });
            else send(f, { method: 'setCurrentTime', value: d.at });
        }
    });

    function pick() {
        var vh = window.innerHeight, mid = vh / 2, near = [];
        current = null;
        if (!document.hidden && !document.querySelector('.player.active, .player.open')) {
            near = stills.map(function (s) {
                var r = s.getBoundingClientRect();
                return { s: s, gap: Math.max(0, r.top - mid, mid - r.bottom), off: Math.abs((r.top + r.bottom) / 2 - mid) };
            }).filter(function (n) { return n.gap < vh * 1.1; }).sort(function (a, b) { return a.gap - b.gap || a.off - b.off; }).slice(0, 2);
            if (near.length && near[0].gap === 0) current = near[0].s;
        }
        clips.slice().forEach(function (c) { if (!near.some(function (n) { return n.s === c.still; })) drop(c); });
        near.forEach(function (n) { if (!clips.some(function (c) { return c.still === n.s; })) load(n.s); });
        show();
    }
    function soon() { clearTimeout(wait); wait = setTimeout(pick, 160); }
    function begin() {
        window.addEventListener('scroll', soon, { passive: true });
        window.addEventListener('resize', soon);
        document.addEventListener('visibilitychange', soon);
        /* Clips stop while a film is open in the player */
        var player = document.getElementById('player');
        if (player && 'MutationObserver' in window) new MutationObserver(soon).observe(player, { attributes: true, attributeFilter: ['class'] });
        soon();
    }
    if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin);
})();
