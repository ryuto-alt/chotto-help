(function () {
  'use strict';
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var SHOT = params.has('shot');
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (SHOT) root.classList.add('shot');
  if (REDUCE) root.classList.add('reduce');
  var STATIC = SHOT || REDUCE;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- reveal ---------- */
  var rvs = $$('.rv');
  if (STATIC || !hasIO) {
    rvs.forEach(function (e) { e.classList.add('in'); });
  } else {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    rvs.forEach(function (e) { rio.observe(e); });
  }

  /* ---------- header ---------- */
  var hd = $('.hd');
  function onScrollHd() { hd.classList.toggle('is-s', window.scrollY > 24); }
  onScrollHd();
  window.addEventListener('scroll', onScrollHd, { passive: true });

  /* ---------- figure: near (animation only while visible) ---------- */
  var nearSvg = $('.near__svg');
  if (nearSvg && hasIO) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { nearSvg.classList.toggle('go', e.isIntersecting); });
    }, { threshold: 0.25 }).observe(nearSvg);
  }

  /* ---------- SMIL dots ---------- */
  $$('svg').forEach(function (s) {
    if (typeof s.pauseAnimations === 'function' && s.querySelector('animateMotion')) {
      if (STATIC) { s.pauseAnimations(); try { s.setCurrentTime(2.6); } catch (e) {} }
    }
  });

  /* ---------- timeline (scroll linked) ---------- */
  var tl = $('#figTl');
  var tlItems = $$('li', tl);
  var ticking = false;
  function updateTl() {
    ticking = false;
    var r = tl.getBoundingClientRect(), vh = window.innerHeight;
    var p = STATIC ? 1 : Math.min(1, Math.max(0, (vh * 0.78 - r.top) / (r.height * 0.85)));
    tl.style.setProperty('--p', p.toFixed(3));
    tlItems.forEach(function (li, i) { li.classList.toggle('on', p >= i / 3 - 0.02); });
  }
  function reqTl() { if (!ticking) { ticking = true; requestAnimationFrame(updateTl); } }
  window.addEventListener('scroll', reqTl, { passive: true });
  window.addEventListener('resize', reqTl);
  updateTl();

  /* ---------- steps: phone screens ---------- */
  var phone = $('#stepPhone');
  var scrs = $$('.scr[data-scr]', phone);
  scrs[0].classList.add('is-on');
  $$('.step__fig').forEach(function (f) {
    var n = f.getAttribute('data-fig');
    var src = $('.scr[data-scr="' + n + '"]', phone);
    f.innerHTML = '<div class="phone"><div class="phone__screen"></div></div>';
    var c = src.cloneNode(true);
    c.classList.add('is-on');
    c.removeAttribute('data-scr');
    $('.phone__screen', f).appendChild(c);
  });
  var steps = $$('.step');
  function setStep(n) {
    scrs.forEach(function (s, i) { s.classList.toggle('is-on', i === n - 1); });
    steps.forEach(function (s) { s.classList.toggle('on', +s.getAttribute('data-step') === n); });
  }
  setStep(1);
  if (hasIO && !SHOT) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && window.innerWidth >= 900) setStep(+e.target.getAttribute('data-step'));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { sio.observe(s); });
  } else if (SHOT) {
    steps.forEach(function (s) { s.classList.add('on'); });
  }

  /* ---------- mobile bar ---------- */
  var bar = $('#bar'), hero = $('#hero'), reg = $('#register');
  var heroOut = false, regIn = false;
  function updBar() {
    var show = heroOut && !regIn;
    bar.classList.toggle('on', show);
    bar.setAttribute('aria-hidden', show ? 'false' : 'true');
    $('a', bar).tabIndex = show ? 0 : -1;
  }
  if (hasIO) {
    new IntersectionObserver(function (es) { heroOut = !es[0].isIntersecting && es[0].boundingClientRect.top < 0; updBar(); }).observe(hero);
    new IntersectionObserver(function (es) { regIn = es[0].isIntersecting; updBar(); }, { threshold: 0.12 }).observe(reg);
  }

  /* ---------- hero canvas : 街の灯り ---------- */
  (function () {
    var cv = $('#heroCv'), ctx = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, parts = [], links = [], sky = null, raf = 0, vis = true, last = 0, nextLink = 0;
    var glow = document.createElement('canvas'); glow.width = glow.height = 64;
    (function () {
      var g = glow.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,225,160,1)'); gr.addColorStop(.18, 'rgba(255,181,71,.8)');
      gr.addColorStop(.5, 'rgba(255,160,60,.18)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    })();
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function buildSky() {
      sky = document.createElement('canvas'); sky.width = W * dpr; sky.height = H * dpr;
      var g = sky.getContext('2d'); g.scale(dpr, dpr);
      var layers = [{ c: '#1a1b3d', h: [0.10, 0.2], a: .9 }, { c: '#0d1128', h: [0.06, 0.15], a: 1 }];
      layers.forEach(function (L, li) {
        var x = -10;
        while (x < W) {
          var bw = rnd(26, 70), bh = rnd(L.h[0], L.h[1]) * H * (W > 700 ? 1 : 0.9);
          g.fillStyle = L.c; g.fillRect(x, H - bh, bw, bh + 2);
          if (li === 1) {
            for (var wy = H - bh + 8; wy < H - 6; wy += 11) {
              for (var wx = x + 6; wx < x + bw - 6; wx += 9) {
                if (Math.random() < 0.16) {
                  g.fillStyle = Math.random() < .75 ? 'rgba(255,200,110,.85)' : 'rgba(255,150,90,.7)';
                  g.fillRect(wx, wy, 3, 4);
                }
              }
            }
          }
          x += bw + rnd(2, 8);
        }
      });
    }
    function resize() {
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildSky();
      var n = W < 600 ? 16 : 30;
      parts = [];
      for (var i = 0; i < n; i++) {
        parts.push({ x: rnd(0, W), y: rnd(H * 0.08, H * 0.82), vx: rnd(-6, 6), vy: rnd(-4, 3), r: rnd(9, 20), ph: rnd(0, 6.28), lit: 0 });
      }
      if (STATIC) draw(0);
    }
    function addLink() {
      if (parts.length < 2) return;
      var a = parts[(Math.random() * parts.length) | 0], best = null, bd = 1e9, maxD = Math.min(260, W * 0.55);
      parts.forEach(function (b) {
        if (b === a) return;
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 50 && d < maxD && d < bd) { bd = d; best = b; }
      });
      if (best) links.push({ a: a, b: best, t: 0 });
    }
    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      var i, p;
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        if (dt) {
          p.x += p.vx * dt; p.y += p.vy * dt; p.ph += dt * 1.2;
          if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
          if (p.y < H * 0.05 || p.y > H * 0.85) p.vy *= -1;
        }
        p.lit *= 0.97;
        var tw = 0.55 + 0.25 * Math.sin(p.ph) + p.lit;
        ctx.globalAlpha = Math.min(1, tw);
        var s = p.r * (1 + p.lit * 0.6) * 2;
        ctx.drawImage(glow, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      for (i = links.length - 1; i >= 0; i--) {
        var l = links[i];
        l.t += dt / 2.8;
        if (STATIC) l.t = 0.6;
        if (l.t >= 1) { links.splice(i, 1); continue; }
        var k = Math.sin(Math.PI * l.t), g = Math.min(1, l.t * 2.2);
        var ex = l.a.x + (l.b.x - l.a.x) * g, ey = l.a.y + (l.b.y - l.a.y) * g;
        var gr = ctx.createLinearGradient(l.a.x, l.a.y, l.b.x, l.b.y);
        gr.addColorStop(0, 'rgba(255,200,110,' + (0.7 * k) + ')'); gr.addColorStop(1, 'rgba(255,200,110,' + (0.7 * k) + ')');
        ctx.strokeStyle = gr; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(ex, ey); ctx.stroke();
        l.a.lit = Math.max(l.a.lit, 0.6 * k);
        if (g >= 1) l.b.lit = Math.max(l.b.lit, 0.7 * k);
      }
      if (sky) ctx.drawImage(sky, 0, 0, W, H);
    }
    function loop(ts) {
      raf = 0;
      if (!vis) return;
      var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
      nextLink -= dt;
      if (nextLink <= 0) { addLink(); nextLink = rnd(0.7, 1.6); }
      draw(dt);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && vis && !STATIC) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    resize();
    if (STATIC) { addLink(); addLink(); addLink(); addLink(); draw(0); }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { resize(); if (STATIC) { links = []; addLink(); addLink(); addLink(); draw(0); } }, 150); });
    if (hasIO) {
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting && !document.hidden; vis ? start() : (raf && cancelAnimationFrame(raf), raf = 0); }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { vis = !document.hidden; vis ? start() : (raf && cancelAnimationFrame(raf), raf = 0); });
    start();
  })();

  /* ---------- register form ---------- */
  var form = $('#regForm'), done = $('#regDone');
  var emailEl = $('#email'), agreeEl = $('#agree');
  var emailErr = $('#emailErr'), devErr = $('#deviceErr'), agreeErr = $('#agreeErr');
  function setErr(el, msg, input) {
    el.textContent = msg || '';
    if (input) { input.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var ok = true, first = null;
    var em = emailEl.value.trim();
    if (!em) { setErr(emailErr, 'メールアドレスを入力してください。', emailEl); ok = false; first = first || emailEl; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setErr(emailErr, 'メールアドレスの形式をご確認ください。', emailEl); ok = false; first = first || emailEl; }
    else setErr(emailErr, '', emailEl);
    var dev = form.querySelector('input[name=device]:checked');
    if (!dev) { setErr(devErr, '使っている端末を選んでください。'); ok = false; first = first || form.querySelector('input[name=device]'); }
    else setErr(devErr, '');
    if (!agreeEl.checked) { setErr(agreeErr, '同意いただくと登録できます。', agreeEl); ok = false; first = first || agreeEl; }
    else setErr(agreeErr, '', agreeEl);
    if (!ok) { first.focus(); return; }
    // TODO: 送信先（Googleフォーム等）をここに接続
    form.hidden = true;
    done.hidden = false;
    void done.offsetWidth;
    done.classList.add('go');
    done.focus();
  });
  emailEl.addEventListener('input', function () { if (emailErr.textContent) setErr(emailErr, '', emailEl); });

  if (params.has('done')) { form.hidden = true; done.hidden = false; done.classList.add('go'); }
})();
