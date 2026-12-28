/**
 * preloader.js
 * First visit of a session: the monogram draws itself (0.9s), then the page is revealed.
 * The real logo file is uncovered along its own lines, so the finished mark is the logo itself.
 * Skipped on page-to-page moves and for reduced motion.
 */
(function () {
    if (sessionStorage.getItem('site-loaded') || sessionStorage.getItem('pt-navigating')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        sessionStorage.setItem('site-loaded', '1');
        return;
    }

    var src = (/\/work\//i.test(location.pathname) ? '../' : '') + 'images/LOGO black a.png';

    /* The five strokes of the mark, in drawing order: path, start (s), length (s) */
    var strokes = [
        ['M10.5 392V11.5H381V212',              0,    0.42],
        ['M161 22V392',                         0.22, 0.24],
        ['M251 118H392',                        0.42, 0.14],
        ['M262 157V254.5H381V380H262V290',      0.50, 0.40]
    ];

    var css = document.createElement('style');
    css.textContent =
        '#preloader{position:fixed;inset:0;background:#FCFAF6;z-index:1000000;display:flex;align-items:center;justify-content:center;clip-path:inset(0 0 0 0)}' +
        '#preloader svg{height:clamp(72px,9vw,112px);width:auto;overflow:visible}' +
        '#preloader path{fill:none;stroke:#fff;stroke-width:26;stroke-dasharray:1;stroke-dashoffset:1}' +
        '#preloader.pl-draw path{animation:pl-draw var(--d) cubic-bezier(.45,.05,.25,1) var(--s) forwards}' +
        '#preloader.pl-exit{clip-path:inset(0 0 100% 0);transition:clip-path .6s cubic-bezier(.76,0,.24,1)}' +
        '@keyframes pl-draw{to{stroke-dashoffset:0}}';
    document.head.appendChild(css);

    var el = document.createElement('div');
    el.id = 'preloader';
    el.innerHTML = '<svg viewBox="0 0 426 424" role="img" aria-label="Mohith Rai Srivastav"><defs><mask id="plMask" maskUnits="userSpaceOnUse" x="0" y="0" width="426" height="424"><g transform="translate(20 14)">' +
        strokes.map(function (s) { return '<path pathLength="1" d="' + s[0] + '" style="--s:' + s[1] + 's;--d:' + s[2] + 's"/>'; }).join('') +
        '</g></mask></defs><image href="' + src + '" width="426" height="424" mask="url(#plMask)"/></svg>';
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';

    var DRAW = 900, HOLD = 150, started = false;
    function start() {
        if (started) return;
        started = true;
        el.classList.add('pl-draw');
        setTimeout(exit, DRAW + HOLD);
    }
    var img = new Image();
    img.onload = img.onerror = start;
    img.src = src;
    setTimeout(start, 500);

    function exit() {
        document.body.style.overflow = '';
        sessionStorage.setItem('site-loaded', '1');
        el.classList.add('pl-exit');
        setTimeout(function () { el.remove(); css.remove(); }, 650);
    }
})();
