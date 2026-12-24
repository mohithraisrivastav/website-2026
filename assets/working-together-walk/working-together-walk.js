/**
 * Working Together, option 2: one continuous walk through a house.
 * Scroll moves the visitor. Three.js r128 is fetched only when the section is near.
 * No WebGL: the seven steps stay on the page as a plain list.
 * Reduced motion: each step shows one still view, with no camera travel.
 */
(function () {
    'use strict';
    var root = document.getElementById('working-together-walk'); if (!root) return;
    var THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    try { var probe = document.createElement('canvas'); if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return; } catch (e) { return; }

    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canvas = root.querySelector('canvas'), track = root.querySelector('.ww-track'), pin = root.querySelector('.ww-pin');
    var steps = [].slice.call(root.querySelectorAll('.ww-step')), nav = [].slice.call(root.querySelectorAll('.ww-nav button'));
    root.classList.add('is-live');

    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
    var mix = function (a, b, t) { return a + (b - a) * t; };
    var smooth = function (v, a, b) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

    /* ---------- Where the visitor is: 0 at the start of step 1, 7 at the end of step 7 ---------- */
    var goal = -.45, now = -.45, at = -1, STILLS = [.95, 1.45, 2.88, 3.24, 4.85, 5.95, 6.98];
    function read() {
        var r = track.getBoundingClientRect(), h = pin.offsetHeight, top = parseFloat(getComputedStyle(pin).top) || 0;
        var one = (r.height - h) / 7.15;
        goal = clamp((top - r.top) / one, -.45, 7);
        var i = clamp(Math.floor(goal), 0, 6);
        if (i !== at) {
            at = i;
            steps.forEach(function (s, n) { s.classList.toggle('is-on', n === i); });
            nav.forEach(function (b, n) { if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
        }
        if (calm) goal = STILLS[i];
    }
    nav.forEach(function (b, n) {
        b.addEventListener('click', function () {
            var r = track.getBoundingClientRect(), top = parseFloat(getComputedStyle(pin).top) || 0, one = (r.height - pin.offsetHeight) / 7.15;
            var y = scrollY + r.top - top + one * (n + [.55, .3, .3, .2, .5, .45, .6][n]);
            if (window.__lenis && !calm) window.__lenis.scrollTo(y, { duration: 1.8 }); else scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
        });
    });
    read(); addEventListener('scroll', read, { passive: true }); addEventListener('resize', read);

    var asked = false;
    function fetchThree() {
        if (asked) return; asked = true;
        if (window.THREE) return build(window.THREE);
        var s = document.createElement('script'); s.src = THREE_URL; s.onload = function () { build(window.THREE); };
        s.onerror = function () { root.classList.remove('is-live'); }; document.head.appendChild(s);
    }
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); fetchThree(); } }, { rootMargin: '1400px 0px' }).observe(root);

    function build(T) {
        var small = innerWidth < 800, IMG = root.dataset.img;
        var gl; try { gl = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { root.classList.remove('is-live'); return; }
        gl.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); gl.outputEncoding = T.sRGBEncoding;
        gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
        var C = function (h) { return new T.Color(h).convertSRGBToLinear(); };
        var scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 2, .08, 160), dirty = true;
        scene.background = new T.Color('#EFE8DB'); scene.fog = new T.Fog(C('#EFE8DB'), 38, 96);

        /* ---------- Building blocks ---------- */
        var mats = {}, inkLine = new T.LineBasicMaterial({ color: C('#1A1612'), transparent: true, opacity: .55 });
        function M(hex) { return mats[hex] || (mats[hex] = new T.MeshLambertMaterial({ color: C(hex) })); }
        // a box from corner to corner, with ink edges like a drawing
        function box(x0, y0, z0, x1, y1, z1, mat, parent, edges) {
            var g = new T.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), m = new T.Mesh(g, typeof mat === 'string' ? M(mat) : mat);
            m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true;
            if (edges !== false) m.add(new T.LineSegments(new T.EdgesGeometry(g), inkLine));
            (parent || scene).add(m); return m;
        }
        function group(x, y, z, parent) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); (parent || scene).add(g); return g; }

        /* Soft things: woven cloth, filled cushions and upholstered pads */
        function cloth(hex) {
            var c = document.createElement('canvas'), q = c.getContext('2d'), n = 128; c.width = c.height = n; q.fillStyle = hex; q.fillRect(0, 0, n, n);
            for (var y = 0; y < n; y += 2) for (var x = 0; x < n; x += 2) { var v = ((x + y) / 2 % 2 ? 1 : -1) * 5 + (Math.random() - .5) * 20 + ((y / 2) % 7 === 0 ? -5 : 0); q.fillStyle = v > 0 ? 'rgba(255,248,232,' + v / 100 + ')' : 'rgba(40,24,10,' + -v / 100 + ')'; q.fillRect(x, y, 2, 2); }
            var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 4; return new T.MeshLambertMaterial({ map: t });
        }
        // a square cushion: full in the middle, thin at the seam, sides drawn in between the corners
        function pillow(size, thick, mat, seed) {
            var g = new T.Group(), n = 26, half = size / 2, rim = [];
            function edge(u, v) { return [u * half * (1 - .1 * (1 - v * v)), v * half * (1 - .1 * (1 - u * u))]; }
            [1, -1].forEach(function (side) {
                var geo = new T.PlaneGeometry(2, 2, n, n), a = geo.attributes.position, tint = [];
                for (var i = 0; i < a.count; i++) {
                    var u = a.getX(i), v = a.getY(i), e = edge(u, v), fill = Math.pow((1 - Math.pow(Math.abs(u), 2.6)) * (1 - Math.pow(Math.abs(v), 2.6)), .52);
                    var d = Math.max(Math.abs(u), Math.abs(v)), ang = Math.atan2(v, u);
                    var fold = Math.sin(ang * 13 + seed) * .085 * Math.pow(d, 5) * (1 - d) * 6 + Math.sin(ang * 5 + seed * 2) * .03 * d * (1 - d) * 3;      // gathers near the seam
                    var chop = -.17 * Math.exp(-(u * u * 9 + Math.pow(v - .75, 2) * 5));      // the dent of a hand at the top
                    a.setXYZ(i, side * e[0], e[1], side * thick / 2 * Math.max(0, fill * (1 + chop) + fold));
                    var sh = clamp(.5 + .5 * Math.pow(fill, 1.3) + fold * 2.6 + chop * .55 + v * .07, .4, 1.06); tint.push(sh, sh * (.97 + .03 * sh), sh * (.93 + .07 * sh));      // darker where cloth gathers and turns
                }
                geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); geo.computeVertexNormals(); var m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
            });
            for (var s = 0; s < 4; s++) for (var k2 = 0; k2 < 12; k2++) { var t = -1 + k2 / 6, q = [[t, -1], [1, t], [-t, 1], [-1, -t]][s], e = edge(q[0], q[1]); rim.push(new T.Vector3(e[0], e[1], 0)); }
            var cordMat = mat.clone(); cordMat.vertexColors = false; cordMat.color.setScalar(.72); var cord = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rim, true, 'catmullrom', .3), 96, .0065, 6, true), cordMat); cord.castShadow = true; g.add(cord);
            return g;
        }
        // an upholstered pad: rounded edges, slightly crowned faces
        function pad(x0, y0, z0, x1, y1, z1, rad, puff, mat, parent) {
            var w = x1 - x0, h = y1 - y0, d = z1 - z0, geo = new T.BoxGeometry(w, h, d, 14, 8, 18), a = geo.attributes.position, nn = geo.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
            for (var i = 0; i < a.count; i++) {
                v.fromBufferAttribute(a, i); var u = [v.x / w * 2, v.y / h * 2, v.z / d * 2];
                c.set(clamp(v.x, -w / 2 + rad, w / 2 - rad), clamp(v.y, -h / 2 + rad, h / 2 - rad), clamp(v.z, -d / 2 + rad, d / 2 - rad));
                v.sub(c).normalize(); nn.setXYZ(i, v.x, v.y, v.z);
                var b = puff * (1 - Math.pow(u[0], 4)) * (1 - Math.pow(u[2], 4)) * (Math.abs(v.y) > .5 ? 1 : 0), s = puff * .6 * (1 - Math.pow(u[1], 4)) * (1 - Math.pow(u[2], 4)) * (Math.abs(v.x) > .5 ? 1 : 0);
                a.setXYZ(i, c.x + v.x * (rad + s), c.y + v.y * (rad + b), c.z + v.z * rad);
            }
            var m = new T.Mesh(geo, mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
        }

        /* ---------- The house. The walk runs from z = 0 to z = -32 ---------- */
        var WALL = M('#F8F2E7'), INK = M('#1A1612'), POCHE = [WALL, WALL, INK, WALL, WALL, WALL];
        var walls = group(), W = .125, plan = [];
        function wall(x0, z0, x1, z1, y0, y1) {
            var h = x0 === x1 ? [x0 - W, z0, x1 + W, z1] : [x0, z0 + W, x1, z1 - W];
            box(h[0], y0, h[1], h[2], y1, h[3], POCHE, walls);
            if (!y0) plan.push([h[0], h[1], h[2], h[1]], [h[2], h[1], h[2], h[3]], [h[2], h[3], h[0], h[3]], [h[0], h[3], h[0], h[1]]);
        }
        var H = 3.4, G = 4.3;
        wall(-4.125, 0, -.8, 0, 0, H); wall(.8, 0, 4.125, 0, 0, H); wall(-.8, 0, .8, 0, 2.5, H);
        wall(-4, 0, -4, -2, 0, H); wall(-4, -7, -4, -9, 0, H); wall(-4, -2, -4, -7, 2.9, H); wall(4, 0, 4, -9, 0, H);
        [-9, -20].forEach(function (z) { var h = z < -10 ? G : H; wall(-4.125, z, -1.1, z, 0, h); wall(1.1, z, 4.125, z, 0, h); wall(-1.1, z, 1.1, z, 2.6, h); });
        wall(-4, -9, -4, -20, 0, H); wall(4, -9, 4, -20, 3.1, H);
        wall(-4, -20, -4, -32, 0, G); wall(4, -20, 4, -32, 0, G); wall(-4.125, -32, 4.125, -32, 0, G);
        // courtyard walls and the garden wall
        wall(12, -7, 12, -22, 0, 2.2); wall(4, -7, 12, -7, 0, 2.2); wall(4, -22, 12, -22, 0, 2.2);

        box(-4, -.12, 0, 4, 0, -9, '#D8C6A6', null, false); box(-4, -.12, -9, 4, 0, -20, '#C9A97C', null, false); box(-4, -.12, -20, 4, 0, -32, '#D9CDB8', null, false);
        box(4, -.12, -7, 12, -.02, -22, '#D9C6A3', null, false);
        var boards = []; for (var b = 0; b < 26; b++) boards.push(-4 + b * .31, .004, -9.1, -4 + b * .31, .004, -19.9);
        var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(boards, 3)); scene.add(new T.LineSegments(bg, new T.LineBasicMaterial({ color: C('#1A1612'), transparent: true, opacity: .18 })));
        var ground = new T.Mesh(new T.CircleGeometry(150, 48), M('#EDE6D8')); ground.rotation.x = -Math.PI / 2; ground.position.y = -.14; ground.receiveShadow = true; scene.add(ground);
        var water = new T.MeshLambertMaterial({ color: C('#5E9C9A'), emissive: C('#1C5A60'), emissiveIntensity: 0 });
        box(5.8, -.1, -10, 10.4, .02, -19.4, water, null, true).castShadow = false;
        box(5.5, -.1, -9.7, 10.7, 0, -19.7, '#F4ECDD', null, false).castShadow = false;

        // slats that comb the afternoon light
        var tall = group();
        for (var k = 0; k < 24; k++) box(3.92, 0, -9.5 - k * .25, 4.08, 3.1, -9.56 - k * .25, '#8A6238', tall, false);
        box(3.86, 0, -15.5, 4.14, 3.1, -15.78, INK, tall); box(3.86, 0, -19.6, 4.14, 3.1, -19.88, INK, tall);
        // window in the first room
        [-2, -3.67, -5.33, -7].forEach(function (z) { box(-4.04, 0, z - .035, -3.96, 2.9, z + .035, INK, tall, false); }); box(-4.04, 2.0, -2, -3.96, 2.06, -7, INK, tall, false);

        var roof = group();
        box(-4.6, H, .7, 4.6, H + .22, -9.2, '#EFE5D3', roof); box(-4.6, H, -9.2, 4.9, H + .22, -19.85, '#EFE5D3', roof);
        box(-4.4, G, -19.7, 4.4, G + .22, -30.2, '#EFE5D3', roof); box(-4.4, G, -31, 4.4, G + .22, -32.4, '#EFE5D3', roof); box(-4.4, G, -30.2, -3.2, G + .22, -31, '#EFE5D3', roof); box(3.2, G, -30.2, 4.4, G + .22, -31, '#EFE5D3', roof);

        var trees = [];
        [[7.2, -8.4, 1.15, 3.2], [11, -20.9, 1.0, 2.9], [-7.4, -4, 1.7, 3.6], [-8.6, -15, 2, 4.2], [-7, -27, 1.5, 3.4], [15.5, -13, 2.1, 4.4], [15, -3, 1.6, 3.8], [8.8, -27, 1.8, 3.8], [-6.4, 5.5, 1.3, 3]].forEach(function (t) {
            var g = group(t[0], 0, t[1]), tr = new T.Mesh(new T.CylinderGeometry(.07, .11, t[3], 7), M('#6E5B45')); tr.position.y = t[3] / 2; tr.castShadow = true; g.add(tr);
            [[0, 0, 0, 1], [.55, -.25, .3, .68], [-.5, -.1, -.4, .72]].forEach(function (c) { var m = new T.Mesh(new T.IcosahedronGeometry(t[2] * c[3], 2), M('#8E9F7C')); m.position.set(c[0] * t[2], t[3] + c[1] * t[2], c[2] * t[2]); m.castShadow = true; m.receiveShadow = true; g.add(m); });
            trees.push(g);
        });

        /* the plan, drawn on the ground before anything stands */
        var pts = []; plan.forEach(function (l) { for (var n = 0; n < 6; n++) pts.push(mix(l[0], l[2], n / 6), .02, mix(l[1], l[3], n / 6), mix(l[0], l[2], (n + 1) / 6), .02, mix(l[1], l[3], (n + 1) / 6)); });
        var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); var planLines = new T.LineSegments(pg, new T.LineBasicMaterial({ color: C('#1A1612') })); scene.add(planLines);
        var gp = []; [0, -9, -20, -32].forEach(function (z) { gp.push(-8, .01, z, 15, .01, z); }); [-4, 4, 12].forEach(function (x) { gp.push(x, .01, 3.5, x, .01, -35.5); });
        var gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); var gridMat = new T.LineDashedMaterial({ color: C('#B98A2E'), dashSize: .8, gapSize: .3, transparent: true }), grid = new T.LineSegments(gg, gridMat); grid.computeLineDistances(); scene.add(grid);

        /* Fine art prints from the Resurface series, each in a thin black frame */
        function canvasPrint(parent, name, w, h) {
            var t = new T.TextureLoader().load(IMG + name + '.webp', function () { dirty = true; }); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
            box(-w / 2, -h / 2, -.012, w / 2, h / 2, .018, '#F4ECDD', parent, false); var f = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 })); f.position.z = .021; f.receiveShadow = true; parent.add(f);
            var e = .02, o = .004, X = w / 2 + o, Y = h / 2 + o;      // slim black frame, standing a little proud of the print
            [[-X - e, -Y - e, X + e, -Y], [-X - e, Y, X + e, Y + e], [-X - e, -Y, -X, Y], [X, -Y, X + e, Y]].forEach(function (q) { box(q[0], q[1], -.012, q[2], q[3], .038, INK, parent, false); });
        }
        var hall = group();
        [['art-2', -12.1], ['art-3', -14.6], ['art-4', -17.1]].forEach(function (q) { var g = group(-3.86, 1.72, q[1], hall); g.rotation.y = Math.PI / 2; canvasPrint(g, q[0], 1.32, 1.76); });

        /* ---------- Room one, and what is out of place in it ---------- */
        var room = group();
        var sofa = group(-2.75, 0, -5.4, room);
        var linen = cloth('#8E9A86'), linenDark = cloth('#828E7A');
        pad(-.6, .14, -1.42, .46, .36, 1.42, .05, 0, linenDark, sofa); pad(-.64, .14, -1.46, -.4, .84, 1.46, .09, .01, linenDark, sofa);
        pad(-.6, .14, -1.62, .48, .62, -1.38, .09, .012, linenDark, sofa); pad(-.6, .14, 1.38, .48, .62, 1.62, .09, .012, linenDark, sofa);
        pad(-.4, .34, -1.37, .5, .53, -.005, .07, .03, linen, sofa); pad(-.4, .34, .005, .5, .53, 1.37, .07, .03, linen, sofa);
        pad(-.45, .5, -1.36, -.2, .93, -.01, .09, .035, linen, sofa).rotation.z = .1; pad(-.45, .5, .01, -.2, .93, 1.36, .09, .035, linen, sofa).rotation.z = .1;
        [[-.5, -1.5], [.38, -1.5], [-.5, 1.5], [.38, 1.5]].forEach(function (q) { box(q[0] - .025, 0, q[1] - .025, q[0] + .025, .16, q[1] + .025, INK, sofa, false); });
        // thickness runs along x, so the cushion leans against the back of the sofa
        function cushion(x, y, z, size, hex, seed) { var g = group(x, y, z, sofa), mt = cloth(hex), c; mt.vertexColors = true; c = pillow(size, .25, mt, seed); c.rotation.y = Math.PI / 2; g.add(c); return g; }
        var cu = [cushion(-.03, .785, -.98, .53, '#D3A548', 1), cushion(.1, .75, -.6, .46, '#BF6242', 2.4), cushion(-.03, .785, .92, .53, '#F2EADB', 4)];
        var table = group(-1.35, 0, -5.4, room); box(-.38, .34, -.7, .38, .4, .7, '#6E4A2C', table); [[-.3, -.6], [.3, -.6], [-.3, .6], [.3, .6]].forEach(function (q) { box(q[0] - .025, 0, q[1] - .025, q[0] + .025, .34, q[1] + .025, '#6E4A2C', table, false); });
        var vase = new T.Mesh(new T.CylinderGeometry(.07, .1, .26, 14), M('#F7F0E2')); vase.position.set(0, .53, .2); vase.castShadow = true; table.add(vase);
        function chair(z) { var g = group(2.5, 0, z, room); box(-.36, .3, -.36, .36, .42, .36, '#C98E4E', g); box(.28, .42, -.36, .36, .95, .36, '#C98E4E', g); [[-.32, -.32], [.32, -.32], [-.32, .32], [.32, .32]].forEach(function (q) { box(q[0] - .025, 0, q[1] - .025, q[0] + .025, .3, q[1] + .025, INK, g, false); }); return g; }
        var chairs = [chair(-5.0), chair(-6.6)];
        box(-3.3, .005, -7.1, -.4, .025, -3.7, '#E9DFCB', room, false);
        var art = group(-1.95, 1.72, -8.86, room); canvasPrint(art, 'art-1', 1.36, 1.02);
        var bulb = new T.MeshBasicMaterial({ color: C('#3A3128') });
        function lamp(z) { var g = group(-1.35, H, z, room); box(-.008, -1.3, -.008, .008, 0, .008, INK, g, false); var s = new T.Mesh(new T.CylinderGeometry(.05, .24, .22, 24, 1, true), new T.MeshLambertMaterial({ color: C('#1A1612'), side: T.DoubleSide })); s.position.y = -1.38; s.castShadow = true; g.add(s); var u = new T.Mesh(new T.SphereGeometry(.075, 14, 10), bulb); u.position.y = -1.45; g.add(u); return g; }
        var lamps = [lamp(-4.8), lamp(-6)];
        var curtain = group(-3.78, 0, -7, room); for (k = 0; k < 14; k++) box(-.05 + (k % 2) * .05, .04, k * .36, .02 + (k % 2) * .05, 3.0, k * .36 + .37, '#F7F0E2', curtain, false);
        var mess = group(0, 0, 0, room);
        box(.1, 0, -5.9, .95, .55, -5.2, '#C39A66', mess); box(.2, .55, -5.8, .8, .98, -5.25, '#B38A57', mess); box(-.2, 0, -4.7, .35, .4, -4.2, '#C39A66', mess);
        var ladder = group(1.5, 0, -7.2, mess); [-.28, .28].forEach(function (x) { var r = box(x - .03, 0, -.03, x + .03, 2.5, .03, '#8C6B3F', ladder, false); r.rotation.x = -.16; var q = box(x - .03, 0, -.03, x + .03, 2.5, .03, '#8C6B3F', ladder, false); q.rotation.x = .16; q.position.z = -.8; r.position.z = 0; }); for (k = 0; k < 6; k++) box(-.28, .3 + k * .36, -.03 - (.3 + k * .36) * .0 - .02 - (k * .058) + .15, .28, .34 + k * .36, .03 - (k * .058) + .15, '#8C6B3F', ladder, false);

        // courtyard loungers
        [-12.2, -14].forEach(function (z) { var g = group(11.3, 0, z); box(-.8, .22, -.32, .5, .3, .32, '#6E4A2C', g); box(-.78, .3, -.3, .5, .38, .3, '#F7F0E2', g, false); });

        /* ---------- The last room and the photographs ---------- */
        var Z = -31.87, loader = new T.TextureLoader();
        function tex(n) { var t = loader.load(IMG + n + '.webp', function () { dirty = true; }); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
        function photo(t, w, extra) { var o = { map: t }; for (var q in extra) o[q] = extra[q]; return new T.Mesh(new T.PlaneGeometry(w, w / 1.5), new T.MeshBasicMaterial(o)); }
        // a faint shadow under each print; the prints themselves have no frame
        var sc0 = document.createElement('canvas'), sq = sc0.getContext('2d'), px = sq.createImageData(128, 96); sc0.width = 128; sc0.height = 96;
        for (var yy = 0; yy < 96; yy++) for (var xx = 0; xx < 128; xx++) { var o4 = (yy * 128 + xx) * 4, v4 = 255 * smooth(Math.min(xx, 127 - xx), 0, 10) * smooth(Math.min(yy, 95 - yy), 0, 10); px.data[o4] = px.data[o4 + 1] = px.data[o4 + 2] = v4; px.data[o4 + 3] = 255; }
        sq.putImageData(px, 0, 0); var shadeMap = new T.CanvasTexture(sc0);
        function shade(w, parent) { var m = new T.Mesh(new T.PlaneGeometry(w * 1.05, w / 1.5 * 1.06), new T.MeshBasicMaterial({ color: C('#4A3826'), alphaMap: shadeMap, transparent: true, opacity: .3, depthWrite: false })); m.position.set(0, -.03, .004); parent.add(m); return m; }
        var PICK = [1, 5, 6, 10, 3], shots = [];
        for (k = 0; k < 12; k++) {
            var fx = (k % 4 - 1.5) * 1.6, fy = 2.98 - Math.floor(k / 4) * 1.06, sg = group(fx, fy, Z);
            var sh = shade(1.3, sg), ph = photo(tex('frame-' + (k < 9 ? '0' : '') + (k + 1)), 1.3); ph.position.z = .03; sg.add(ph);
            shots.push({ g: sg, m: ph.material, s: sh, x: fx, y: fy, pick: PICK.indexOf(k) });
        }
        var hero = group(shots[5].x, shots[5].y, Z), done = tex('finished');
        var back = shade(1.2, hero);
        var ex = {}; [['dark', 'exposure-dark', .046], ['light', 'exposure-light', .052], ['mid', 'exposure-mid', .058], ['hi', 'pass-highlights', .061], ['lo', 'pass-shadows', .064], ['done', null, .067]].forEach(function (e, i) {
            var p = photo(e[1] ? tex(e[1]) : done, 1.2, { transparent: true, depthWrite: false }); p.position.z = e[2]; p.renderOrder = i + 1; hero.add(p); ex[e[0]] = p;
        });

        // where the finished image goes
        function label(text, x, y, z, parent) {
            var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 512; c.height = 96; q.font = '500 54px ' + getComputedStyle(root).fontFamily; q.fillStyle = '#1A1612'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 256, 50);
            var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; var m = new T.Mesh(new T.PlaneGeometry(1.5, .281), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(x, y, z); parent.add(m); labels.push(m); return m;
        }
        var ends = [], labels = [], photoShade = [];
        function end(x, y, z, w, rx, make, name, ly) { var g = group(x, y, z); make(g); label(name, 0, ly, .06, g); ends.push({ g: g, w: w, rx: rx || 0, y: y }); return g; }
        end(-2.95, 1.42, -30.4, 1.1, 0, function (g) { box(-.63, -.47, -.02, .63, .47, .03, '#D9D2C6', g, false); box(-.62, -.46, .0, .62, .46, .034, '#FAF6EE', g, false); box(-.62, .36, .01, .62, .366, .037, INK, g, false); [-.56, -.5, -.44].forEach(function (x) { box(x - .012, .4, .01, x + .012, .424, .038, INK, g, false); }); box(-.06, -.62, -.05, .06, -.5, .0, INK, g, false); box(-.85, -.66, -.35, .85, -.62, .45, '#8A6238', g); box(-.8, -1.42, -.3, -.74, -.66, .4, '#8A6238', g, false); box(.74, -1.42, -.3, .8, -.66, .4, '#8A6238', g, false); }, 'Website', .68);
        end(-.98, 1.12, -30.2, .56, -.62, function (g) { var l = group(0, 0, 0, g); l.rotation.x = -.62; box(-.72, -.46, -.05, .72, .46, 0, '#D9CDB8', l); box(-.67, -.42, 0, -.005, .42, .025, '#FAF6EE', l); box(.005, -.42, 0, .67, .42, .025, '#FAF6EE', l); box(-.58, .27, .01, -.2, .31, .028, INK, l, false); for (var n = 0; n < 8; n++) box(-.58, .16 - n * .065, .01, -.1 - (n === 7 ? .2 : 0), .172 - n * .065, .028, '#B9AB95', l, false); for (n = 0; n < 4; n++) box(.09, -.1 - n * .065, .01, .58 - (n === 3 ? .2 : 0), -.088 - n * .065, .028, '#B9AB95', l, false); box(-.3, -1.12, -.25, .3, -.28, .15, '#EFE5D3', g); }, 'Publication', .6);
        end(1.0, 1.32, -30.5, .92, 0, function (g) { box(-.56, -.98, -.03, .56, .72, 0, '#FAF6EE', g); box(-.46, -.18, 0, .1, -.14, .006, INK, g, false); box(-.46, -.27, 0, -.1, -.23, .006, INK, g, false); [-.46, -.1].forEach(function (x) { box(x, -.68, 0, x + .28, -.4, .006, '#D9CDB8', g, false); }); for (var n = 0; n < 4; n++) box(.26, -.42 - n * .08, 0, .46, -.405 - n * .08, .006, '#B9AB95', g, false); box(-.5, -1.32, -.25, -.44, -.9, .1, INK, g, false); box(.44, -1.32, -.25, .5, -.9, .1, INK, g, false); }, 'Portfolio', .88);
        var ds = [], dw = .62, dh = .42; [[-dw, -dh, dw, -dh], [dw, -dh, dw, dh], [dw, dh, -dw, dh], [-dw, dh, -dw, -dh]].forEach(function (l) { ds.push(l[0], l[1], .02, l[2], l[3], .02); });
        var dash = new T.BufferGeometry(); dash.setAttribute('position', new T.Float32BufferAttribute(ds, 3)); var dashed = new T.LineSegments(dash, new T.LineDashedMaterial({ color: C('#1A1612'), dashSize: .08, gapSize: .06 })); dashed.computeLineDistances();
        end(2.85, 1.42, -30.4, 1.2, 0, function (g) { g.add(dashed); }, 'A new use', .6);
        var ROW = [-2.36, -1.18, 1.18, 2.36], copies = ends.map(function (e, i) { var g = group(); photoShade.push(shade(1, g)); var p = photo(tex('use-' + (i + 1)), 1); g.add(p); return g; });
        var letter = group(); box(-.17, -.115, 0, .17, .115, .012, '#FAF6EE', letter); var lf = new T.BufferGeometry(); lf.setAttribute('position', new T.Float32BufferAttribute([-.17, .115, .014, 0, -.02, .014, 0, -.02, .014, .17, .115, .014], 3)); letter.add(new T.LineSegments(lf, new T.LineBasicMaterial({ color: C('#B85C38') })));

        /* ---------- Light ---------- */
        var sky = new T.HemisphereLight(C('#FFFCF5'), C('#E4D3BA'), .8), sun = new T.DirectionalLight(0xffffff, 1); scene.add(sky, sun, sun.target);
        sun.castShadow = true; sun.shadow.mapSize.set(small ? 1536 : 2048, small ? 1536 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
        function bulbLight(x, y, z, r) { var l = new T.PointLight(C('#FFC979'), 0, r, 1.6); l.position.set(x, y, z); scene.add(l); return l; }
        var glowRoom = [bulbLight(-1.35, 1.7, -4.8, 7), bulbLight(-1.35, 1.7, -6, 7)], glowHall = [bulbLight(-2.6, 2.6, -14.5, 7), bulbLight(3.2, 2.6, -17.6, 6)], glowGal = [bulbLight(-2.2, 3.7, -28, 11), bulbLight(2.2, 3.7, -28, 11)];
        glowGal.forEach(function (l) { l.color = C('#FFE7C2'); });

        /* ---------- Tracks over the walk ---------- */
        // smooth curve through [position, values...] keys
        function curve(keys) {
            return function (p) {
                var n = keys.length, i = 0; while (i < n - 2 && p > keys[i + 1][0]) i++;
                var a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(n - 1, i + 2)], h = c[0] - b[0], t = clamp((p - b[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
                return b.slice(1).map(function (v, j) {
                    j++; var s0 = (b[j] - a[j]) / ((b[0] - a[0]) || 1), s1 = (c[j] - b[j]) / h, s2 = (d[j] - c[j]) / ((d[0] - c[0]) || 1);
                    var m0 = s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1), m1 = s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2);      // never overshoots a wall
                    return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * h * m1;
                });
            };
        }
        var walk = curve([
            [-.45, 4.4, 42, -16, 4, 0, -16], [.3, 4.8, 40, -16, 4, 0, -16], [.95, 27, 21, -6, 2, 0, -16], [1.5, 26, 15, 4, 2.4, 0, -14.6], [1.8, 11, 6, 15, .5, 1.2, -4], [2.0, .2, 1.75, 6.5, 0, 1.7, -4],
            [2.13, .1, 1.65, .2, -.6, 1.55, -7], [2.26, 1.9, 1.62, -1.1, -1.35, 1.35, -7], [2.88, 1.75, 1.62, -1.3, -1.3, 1.35, -7], [3.04, .2, 1.65, -6.6, -.6, 1.55, -14],
            [3.12, .5, 1.65, -9.0, -2.0, 1.55, -15], [3.26, 1.3, 1.65, -10.6, -3.4, 1.55, -16.4], [3.42, .2, 1.65, -11.4, 3.2, 1.2, -17.4], [3.7, -1.2, 1.65, -12.4, 3.4, 1.25, -17.4], [3.86, -.5, 1.65, -17.4, 0, 1.7, -26], [4.02, 0, 1.75, -20.6, 0, 1.92, -32], [4.3, 0, 1.92, -27, 0, 1.92, -32], [4.88, 0, 1.92, -27.2, 0, 1.92, -32],
            [5.2, -.8, 1.92, -29.4, -.8, 1.92, -32], [5.9, -.8, 1.92, -29.7, -.8, 1.92, -32], [6.22, 0, 1.9, -25.9, 0, 1.78, -32], [7, 0, 1.86, -25.7, 0, 1.76, -32]
        ]);
        var day = curve([[-.45, .95, 1], [.9, .95, 1], [1.02, .32, 1], [1.8, 2.78, 1], [1.88, 2.9, .05], [1.94, .6, .05], [2.05, .62, 1.1], [2.9, .78, 1.1], [3.1, 2.3, 1.1], [3.32, 2.62, 1.15], [3.54, 2.9, .8], [3.65, 3.0, 0], [7, 2.98, 0]]);
        var DAY = C('#EFE8DB'), GOLD = C('#F0D3A0'), DUSK = C('#39486A'), WHITE = C('#FFF4E0'), AMBER = C('#FFB35C'), tmp = new T.Color(), look = new T.Vector3();

        function pose(p) {
            // 1. plan, then walls
            var drawn = smooth(p, -.4, .32), rise = smooth(p, .36, .84);
            pg.setDrawRange(0, Math.floor(pts.length / 6 * drawn) * 2); planLines.visible = rise < 1; gridMat.opacity = .9 * smooth(p, -.45, -.1) * (1 - smooth(p, .5, .8)); grid.visible = gridMat.opacity > .01;
            walls.scale.y = Math.max(.004, rise); walls.visible = p > .3; tall.scale.y = Math.max(.004, rise); tall.visible = p > .3; hall.visible = p > .8;
            room.visible = p > .62 && p < 4.2; if (room.visible) room.scale.y = Math.max(.01, smooth(p, .62, .86));
            trees.forEach(function (t, i) { var s = smooth(p, .5 + i * .03, .78 + i * .03); t.visible = s > 0; t.scale.setScalar(Math.max(.001, s)); });
            // roof arrives before we walk in
            var on = smooth(p, 1.46, 1.8); roof.visible = p > 1.42; roof.position.y = (1 - on) * 11; roof.scale.setScalar(1);

            // light
            var d = day(p), th = d[0], low = 1 - clamp(Math.sin(th) * 1.35, 0, 1), dusk = smooth(p, 3.46, 3.68), night = p < 2 ? 1 - Math.min(1, d[1]) : 0, indoor = p > 2.08;
            var cx = indoor ? 0 : 2, cz = indoor ? clamp(-Math.floor(((-walk(p)[2]) + 4) / 4) * 4 - 2, -28, -4) : -14, half = indoor ? 12 : 26;
            sun.target.position.set(cx, 0, cz); sun.position.set(cx - Math.cos(th) * 38, Math.sin(th) * 38 + 3, cz + 9);
            if (sun.shadow.camera.right !== half) { var sc = sun.shadow.camera; sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix(); }
            sun.intensity = d[1] * mix(.62, .85, smooth(p, 1.95, 2.1)); sun.color.copy(WHITE).lerp(AMBER, low * .75); sun.castShadow = d[1] > .06;
            var inside = smooth(p, 3.74, 4.0); sky.intensity = mix(mix(mix(indoor ? .74 : .58, indoor ? .6 : .46, low), .3, Math.max(dusk, night * .8)), .72, inside);
            sky.color.copy(C('#FFFCF5')).lerp(C('#8FA3D0'), Math.max(dusk, night) * (1 - inside) * .8);
            tmp.copy(DAY).lerp(GOLD, low * .7).lerp(DUSK, Math.max(dusk, night * .85)); scene.background.copy(tmp).convertLinearToSRGB(); scene.fog.color.copy(scene.background);      // r128 shows sky and fog as they are
            water.emissiveIntensity = dusk * 1.3;
            var l1 = smooth(p, 2.72, 2.76), l2 = smooth(p, 2.79, 2.83); glowRoom[0].intensity = Math.max(l1 * .7, night * 1.3); glowRoom[1].intensity = Math.max(l2 * .7, night * 1.3); bulb.color.copy(C('#3A3128')).lerp(C('#FFE2A0'), l1);
            glowHall.forEach(function (l, i) { l.intensity = 1.6 * smooth(p, 3.5 + i * .06, 3.58 + i * .06) * (1 - smooth(p, 3.84, 4.05)); });
            glowGal.forEach(function (l) { l.intensity = mix(1, .5, inside) * smooth(p, 3.5, 3.66); });

            // 3. the room is put in order
            var o = function (a, b) { return 1 - smooth(p, a, b); }, m1 = 1 - o(2.36, 2.56);
            mess.position.set(m1 * 1.6, 0, m1 * 11); mess.visible = m1 < 1; curtain.scale.z = mix(1, .16, smooth(p, 2.44, 2.62));
            art.rotation.z = -.2 * o(2.56, 2.66); lamps[0].rotation.x = .16 * o(2.58, 2.68); lamps[1].rotation.x = -.13 * o(2.6, 2.7); lamps[0].position.y = H + .3 * o(2.58, 2.68); lamps[1].position.y = H - .28 * o(2.6, 2.7);
            var c0 = o(2.62, 2.7), c1 = o(2.64, 2.72), c2 = o(2.66, 2.74); cu[0].rotation.set(.62 * c0 + .05, .3 * c0, .24); cu[1].rotation.set(-.5 * c1 - .04, -.45 * c1, .3 + .75 * c1); cu[1].position.set(.1 + .06 * c1, .75 - .08 * c1, -.6 + .62 * c1); cu[2].rotation.set(.7 * c2 - .04, .15 * c2, .24 + .2 * c2);
            chairs[0].rotation.y = .75 * o(2.6, 2.7); chairs[0].position.x = 2.5 - .5 * o(2.6, 2.7); chairs[1].rotation.y = -.6 * o(2.63, 2.73); table.rotation.y = .42 * o(2.58, 2.68); table.position.x = -1.35 + .15 * o(2.58, 2.68);

            // 5. chosen frames come off the wall
            var gone = smooth(p, 5.0, 5.22), gal = p > 3.4;
            shots.forEach(function (s, i) {
                var a = s.pick < 0 ? 0 : smooth(p, 4.38 + s.pick * .075, 4.48 + s.pick * .075), f = s.pick < 0 ? 1 - .72 * smooth(p, 4.38, 4.75) : mix(1 - .35 * smooth(p, 4.36, 4.42), 1, a);
                s.g.visible = gal && gone < 1 && !(i === 5 && p > 4.98); s.g.position.set(s.x, s.y - gone * .1, Z + a * .32 * (1 - gone) - gone * .1); s.g.scale.setScalar(1 + a * .06 * (1 - gone)); s.m.color.setScalar(f * (1 - gone * .9)); s.s.position.set(0, -.03 - a * .06, .004 - a * .3 * (1 - gone)); s.s.material.opacity = .3 * (1 - gone);
            });
            // 6. three exposures, one photograph
            hero.visible = p > 4.98; if (hero.visible) {
                var apart = smooth(p, 5.02, 5.24) * (1 - smooth(p, 5.36, 5.6)), up = smooth(p, 6.02, 6.22);
                hero.position.set(mix(shots[5].x, 0, up), mix(1.92, 2.98, up), Z + .5 * (1 - up)); hero.scale.setScalar(mix(1.1, .8, up));
                ex.dark.position.set(-.72 * apart, .26 * apart, .046); ex.light.position.set(.72 * apart, -.26 * apart, .052); [ex.dark, ex.light, ex.mid].forEach(function (e) { e.scale.setScalar(1 - .22 * apart); });
                back.material.opacity = .3 * (1 - Math.min(1, apart * 5));
                ex.hi.material.opacity = smooth(p, 5.6, 5.7); ex.lo.material.opacity = smooth(p, 5.68, 5.79); ex.done.material.opacity = smooth(p, 5.77, 5.87); ex.dark.visible = ex.light.visible = apart > .001;
            }
            // 7. the agreed uses, then a new one after a letter
            ends.forEach(function (e, i) {
                var s = smooth(p, 6.05 + i * .03, 6.24 + i * .03); e.g.visible = s > 0; e.g.position.y = e.y - (1 - s) * 2.4;
                // the five chosen photographs hang in a row; each one leaves for its own use
                var a0 = i < 3 ? 6.32 + i * .1 : 6.82, f = smooth(p, a0, a0 + .13), c = copies[i], up2 = smooth(p, 6.08 + i * .03, 6.24 + i * .03); c.visible = up2 > 0;
                if (c.visible) {
                    var tx = e.g.position.x, ty = e.y, tz = e.g.position.z + .045; if (i === 0) ty -= .05; if (i === 1) { tx += .335; ty += .12; tz += .13; } if (i === 2) ty += .3;
                    c.position.set(mix(ROW[i], tx, f), mix(2.98 + (1 - up2) * 1.6, ty, f), mix(Z + .03, tz, f) + Math.sin(f * Math.PI) * .7); c.scale.setScalar(mix(.96, e.w, f)); c.rotation.x = e.rx * f; photoShade[i].material.opacity = .3 * (1 - f);
                }
            });
            dashed.visible = p < 6.93; var lt = smooth(p, 6.64, 6.8); letter.visible = p > 6.6 && lt < 1; letter.position.set(mix(2.85, 2.4, lt), mix(1.42, 2.75, lt), mix(-30.3, Z + .3, lt) + Math.sin(lt * Math.PI) * .7); letter.rotation.z = Math.sin(lt * 9) * .12; letter.scale.setScalar(Math.min(1, smooth(p, 6.6, 6.64)) * 1.2 + .001);
            inkLine.opacity = mix(.7, .3, smooth(p, 1.6, 2.2));

            // the visitor
            var v = walk(p), narrow = clamp(1.7 - cam.aspect, 0, 1); cam.position.set(v[0], v[1], v[2]);
            if (narrow && p < 2) { var pull = 1 + narrow * .06 * (1 - smooth(p, 1.6, 1.9)); cam.position.set(v[3] + (v[0] - v[3]) * pull, v[4] + (v[1] - v[4]) * pull, v[5] + (v[2] - v[5]) * pull); }
            // a phone stands a little further back where the view is wide
            cam.position.z += narrow * (.7 * smooth(p, 4.05, 4.3) * (1 - smooth(p, 4.95, 5.2)) + .15 * smooth(p, 5, 5.2) * (1 - smooth(p, 5.9, 6.2)) + 2.2 * smooth(p, 5.9, 6.22));
            look.set(v[3], v[4], v[5]); cam.lookAt(look);
            var reach = p < 1.7 ? .25 : 1; cam.rotateOnWorldAxis(UP, -yaw * reach); cam.rotateX(-tiltv * reach * .5);
        }
        var UP = new T.Vector3(0, 1, 0), yaw = 0, tiltv = 0, wantYaw = 0, wantTilt = 0;

        /* ---------- Look around: move the mouse, or drag sideways on a phone ---------- */
        if (!calm) {
            var sx = null;
            canvas.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') sx = e.clientX + wantYaw * -innerWidth; });
            canvas.addEventListener('pointermove', function (e) {
                var r = canvas.getBoundingClientRect();
                if (e.pointerType === 'mouse') { wantYaw = ((e.clientX - r.left) / r.width - .5) * .22; wantTilt = ((e.clientY - r.top) / r.height - .5) * .12; }
                else if (sx !== null) wantYaw = clamp((sx - e.clientX) / innerWidth, -.7, .7);
            });
            var rest = function () { sx = null; wantYaw = wantTilt = 0; };
            ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { canvas.addEventListener(n, rest); });
        }

        function size() {
            var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
            gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = clamp(2 * Math.atan(Math.tan(.68) / cam.aspect) * 57.2958, 43, 66); cam.updateProjectionMatrix(); labels.forEach(function (l) { l.scale.setScalar(cam.aspect < 1.3 ? 1.45 : 1); }); dirty = true;
        }
        new ResizeObserver(size).observe(canvas); size();
        var seen = true, live = true; new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen && live) requestAnimationFrame(frame); }, { rootMargin: '100px' }).observe(canvas);
        var last = 0, queued = false;
        function frame(t) {
            if (queued) return; if (!seen) return; queued = true; requestAnimationFrame(function (t2) { queued = false; frame(t2); });
            var dt = Math.min(.05, (t - last) / 1000 || .016); last = t; var ease = 1 - Math.exp(-dt * 7);
            var step = calm ? goal - now : (goal - now) * ease; yaw += (wantYaw - yaw) * ease * .6; tiltv += (wantTilt - tiltv) * ease * .6;
            if (Math.abs(goal - now) > .0004 || Math.abs(wantYaw - yaw) > .0004 || Math.abs(wantTilt - tiltv) > .0004 || dirty) { now += step; dirty = false; pose(now); gl.render(scene, cam); }
        }
        requestAnimationFrame(frame);
        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); live = false; root.classList.remove('is-live'); });
        root.wwShow = function (p) { live = false; seen = false; now = goal = p; pose(p); gl.render(scene, cam); return gl.info.render; };      // for checking single moments
    }
})();
