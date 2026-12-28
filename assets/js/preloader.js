/**
 * preloader.js
 * First visit of a session: the monogram draws itself (0.9s), then the cream sheet lifts
 * while the mark travels to the logo's place in the header.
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
        '#preloader{position:fixed;inset:0;z-index:1000000;display:flex;align-items:center;justify-content:center;overflow:hidden}' +
        '#preloader i{position:absolute;inset:0;background:#FCFAF6;will-change:transform}' +
        '#preloader svg{position:relative;height:clamp(72px,9vw,112px);width:auto;overflow:visible;transform-origin:0 0;will-change:transform}' +
        '#preloader path{fill:none;stroke:#fff;stroke-width:26;stroke-dasharray:1;stroke-dashoffset:1}' +
        '#preloader.pl-draw path{animation:pl-draw var(--d) cubic-bezier(.45,.05,.25,1) var(--s) forwards}' +
        '#preloader.pl-exit{pointer-events:none}' +
        'html.pl-dock .navbar .logo{visibility:hidden}' +
        '@keyframes pl-draw{to{stroke-dashoffset:0}}';
    document.head.appendChild(css);

    var el = document.createElement('div');
    el.id = 'preloader';
    el.innerHTML = '<i></i><svg viewBox="0 0 426 424" role="img" aria-label="Mohith Rai Srivastav"><defs><mask id="plMask" maskUnits="userSpaceOnUse" x="0" y="0" width="426" height="424"><g transform="translate(20 14)">' +
        strokes.map(function (s) { return '<path pathLength="1" d="' + s[0] + '" style="--s:' + s[1] + 's;--d:' + s[2] + 's"/>'; }).join('') +
        '</g></mask></defs><image href="' + src + '" width="426" height="424" mask="url(#plMask)"/></svg>';
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';

    var DRAW = 900, HOLD = 150, TRAVEL = 760, LEAD = 80, EASE = 'cubic-bezier(.76,0,.24,1)', started = false;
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

        var root = document.documentElement, sheet = el.firstChild, mark = el.lastChild;
        var logo = document.querySelector('.navbar .logo');
        var from = mark.getBoundingClientRect(), at = 'none', ended = false;

        function done() {
            if (ended) return;
            ended = true;
            root.classList.remove('pl-dock');
            el.remove();
            css.remove();
        }
        setTimeout(done, 1800);
        if (!el.animate) return done();

        function place() {
            var r = logo && logo.getBoundingClientRect();
            return r && r.width && r.bottom > 0 && r.top < innerHeight ? r : null;
        }
        function near(a, b) {
            return Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1;
        }
        /* Move the mark onto the logo. If the header changed size on the way, follow it once. */
        function dock(ms, again) {
            var to = place();
            if (!to) return done();
            var next = 'translate(' + (to.left - from.left) + 'px,' + (to.top - from.top) + 'px) scale(' + to.width / from.width + ')';
            mark.animate([{ transform: at }, { transform: next }], { duration: ms, easing: EASE, fill: 'forwards' }).onfinish = function () {
                at = next;
                var now = place();
                if (again && now && !near(now, to)) dock(180, false);
                else settle();
            };
        }

        /* Show the real logo under the mark, then fade the mark off it, so the change is not seen. */
        function settle() {
            root.classList.remove('pl-dock');
            mark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = done;
        }

        /* The sheet starts a moment after the mark, so the mark stays clear of the page below it. */
        var lift = [{ transform: 'none' }, { transform: 'translateY(-100%)' }];
        sheet.animate(lift, { duration: TRAVEL, delay: LEAD, easing: EASE, fill: 'forwards' });
        if (place()) {
            root.classList.add('pl-dock');
            dock(TRAVEL, true);
        } else {
            /* No header logo in view: the mark leaves with the sheet, as before. */
            var out = [{ transform: 'none' }, { transform: 'translateY(-100vh)' }];
            mark.animate(out, { duration: TRAVEL, delay: LEAD, easing: EASE, fill: 'forwards' }).onfinish = done;
        }
    }
})();
