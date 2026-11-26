/**
 * [INPUT]: 依赖 data-sm-* 标记与浏览器动效接口。
 * [OUTPUT]: 提供 SM.init、主题、版式及步骤演示运行时。
 * [POS]: 设计系统行为层；受控步骤接受容器的播放事件。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
/*!
 * SiMatrix Design System v4.0 · simatrix.js
 * 动效与行为运行时。页面通过 data-sm-* 属性声明，SM.init() 自动绑定。
 * 全局：window.SM
 */
(function (global) {
  'use strict';

  var doc = document, root = doc.documentElement;
  var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  var mqLight = matchMedia('(prefers-color-scheme: light)');
  var bound = new WeakMap();

  var SM = { version: '4.0.0' };
  Object.defineProperty(SM, 'reduced', { get: function () { return mqReduce.matches; } });
  Object.defineProperty(SM, 'finePointer', { get: function () { return mqFine.matches; } });
  root.classList.add('sm-js');

  /* ── Utilities ─────────────────────────────────────────── */
  function token(name, el) { return getComputedStyle(el || root).getPropertyValue(name).trim(); }
  function once(el, key) {
    var set = bound.get(el);
    if (!set) { set = {}; bound.set(el, set); }
    if (set[key]) return false;
    set[key] = 1; return true;
  }
  function $$(sel, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(sel)); }
  function inView(el, ratio) { var r = el.getBoundingClientRect(); return r.top < innerHeight * (ratio || 0.92) && r.bottom > 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function onceVisible(el, fn, threshold) {
    if (!('IntersectionObserver' in global)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { threshold: threshold || 0.2 });
    io.observe(el);
  }
  function watchVisible(el, fn) {
    if (!('IntersectionObserver' in global)) { fn(true); return; }
    new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }).observe(el);
  }
  var ease = {
    outExpo: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); },
    inOut: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  };
  SM.token = token;
  SM.ease = ease;

  /* ── Icons ─────────────────────────────────────────────── */
  var ICON = {
    arrow: '<svg class="sm-btn__arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',
    prev: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" stroke="currentColor" stroke-width="1.5"/></svg>',
    next: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5" stroke="currentColor" stroke-width="1.5"/></svg>',
    sun: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="3.5" stroke="currentColor" stroke-width="1.4"/><path d="M10 1.5v2.5M10 16v2.5M1.5 10H4M16 10h2.5M4 4l1.8 1.8M14.2 14.2 16 16M4 16l1.8-1.8M14.2 5.8 16 4" stroke="currentColor" stroke-width="1.4"/></svg>',
    moon: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M16.5 12.4A7 7 0 0 1 7.6 3.5a7 7 0 1 0 8.9 8.9Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="6.5" y="6.5" width="10" height="10" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M13.5 3.5h-9a1 1 0 0 0-1 1v9" stroke="currentColor" stroke-width="1.4"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20H4z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="14" r="2" fill="currentColor"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 4 9 4.5-9 4.5-9-4.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m3 12.5 9 4.5 9-4.5M3 16.5l9 4.5 9-4.5" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.5"/><circle cx="16.75" cy="16.75" r="3.25" stroke="currentColor" stroke-width="1.5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v5M12 16v5M3 12h5M16 12h5" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17h0A1.5 1.5 0 0 1 4 15.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };
  SM.icon = ICON;

  /* ── Logo: original SiMatrix monogram ─────────────────── */
  SM.assets = (global.SM_ASSETS || 'assets/');
  function logo(el) {
    if (!once(el, 'logo')) return;
    var variant = el.getAttribute('data-sm-logo');
    el.classList.add('sm-logo');
    if (variant === 'lg') el.classList.add('sm-logo--lg');
    var mark = '<span class="sm-logo__mark" aria-hidden="true">' +
      '<img class="sm-theme-dark" src="' + SM.assets + 'logo-mark.png" alt="" decoding="async">' +
      '<img class="sm-theme-light" src="' + SM.assets + 'logo-mark-light.png" alt="" decoding="async"></span>';
    var text = variant === 'mark' ? '' : '<span class="sm-logo__text"><span class="sm-logo__word">SIM<b>A</b>TRIX</span><span class="sm-logo__sub">共生秩序</span></span>';
    el.innerHTML = mark + text;
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'SiMatrix 共生秩序');
  }

  /* ── Buttons: fill layer, text wrap, arrow ─────────────── */
  function button(el) {
    if (!once(el, 'btn')) return;
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3 && n.textContent.trim()) { var s = doc.createElement('span'); s.textContent = n.textContent.trim(); el.replaceChild(s, n); }
    });
    if (!el.classList.contains('sm-btn--glass')) el.insertAdjacentHTML('afterbegin', '<span class="sm-btn__fill" aria-hidden="true"></span>');
    if (el.hasAttribute('data-sm-arrow')) el.insertAdjacentHTML('beforeend', ICON.arrow);
  }

  /* ── Theme ─────────────────────────────────────────────── */
  var themeListeners = [];
  var theme = {
    get effective() { var t = root.getAttribute('data-theme'); return t === 'light' || t === 'dark' ? t : (mqLight.matches ? 'light' : 'dark'); },
    set: function (t) { if (t) root.setAttribute('data-theme', t); else root.removeAttribute('data-theme'); },
    toggle: function () { theme.set(theme.effective === 'dark' ? 'light' : 'dark'); },
    on: function (fn) { themeListeners.push(fn); }
  };
  function emitTheme() {
    themeListeners.forEach(function (f) { f(theme.effective); });
    $$('[data-sm-theme-toggle]').forEach(paintThemeButton);
  }
  mqLight.addEventListener('change', emitTheme);
  new MutationObserver(emitTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  function paintThemeButton(btn) {
    var dark = theme.effective === 'dark', slot = btn.querySelector('[data-icon]');
    if (!slot) { slot = doc.createElement('span'); slot.setAttribute('data-icon', ''); slot.style.display = 'contents'; btn.appendChild(slot); }
    slot.innerHTML = dark ? ICON.sun : ICON.moon;
    btn.setAttribute('aria-label', dark ? '切换到浅色' : '切换到深色');
  }
  function themeToggle(btn) {
    if (!once(btn, 'theme')) return;
    paintThemeButton(btn);
    btn.addEventListener('click', theme.toggle);
  }
  SM.theme = theme;

  /* ── Toast ─────────────────────────────────────────────── */
  function toast(msg, ms) {
    var region = doc.querySelector('.sm-toast-region');
    if (!region) {
      region = doc.createElement('div');
      region.className = 'sm-toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      doc.body.appendChild(region);
    }
    var t = doc.createElement('div');
    t.className = 'sm-toast sm-glass sm-glass--strong';
    t.textContent = msg;
    region.appendChild(t);
    setTimeout(function () {
      t.classList.add('is-leaving');
      setTimeout(function () { t.remove(); }, 260);
    }, ms || 2400);
  }
  SM.toast = toast;
  function toastTrigger(el) {
    if (!once(el, 'toast')) return;
    el.addEventListener('click', function () { toast(el.getAttribute('data-sm-toast')); });
  }

  /* ── Copy ──────────────────────────────────────────────── */
  function selectText(el) {
    var r = doc.createRange(); r.selectNodeContents(el);
    var s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
  function copy(text, fallbackEl) {
    var done = function () { toast('已复制 · ' + text); };
    var fail = function () { if (fallbackEl) selectText(fallbackEl); toast('已选中，按 Ctrl / ⌘ + C 复制'); };
    try {
      if (!navigator.clipboard) { fail(); return; }
      navigator.clipboard.writeText(text).then(done, fail);
    } catch (e) { fail(); }
  }
  SM.copy = copy;
  function copyButton(btn) {
    if (!once(btn, 'copy')) return;
    if (!btn.querySelector('svg')) btn.insertAdjacentHTML('beforeend', ICON.copy);
    if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', '复制');
    btn.addEventListener('click', function () {
      var sel = btn.getAttribute('data-sm-copy-target');
      var target = sel ? doc.querySelector(sel) : null;
      var text = btn.getAttribute('data-sm-copy') || (target ? target.textContent.trim() : '');
      copy(text, target);
    });
  }

  /* ── Liquid glass: pointer-following specular ──────────── */
  function glass(el) {
    if (!once(el, 'glass')) return;
    el.classList.add('sm-glass');
    if (!mqFine.matches) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--sm-gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--sm-gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      el.style.setProperty('--sm-glass-angle', (110 + (e.clientX - r.left) / r.width * 70).toFixed(0) + 'deg');
    });
    el.addEventListener('pointerleave', function () {
      el.style.removeProperty('--sm-gx'); el.style.removeProperty('--sm-gy'); el.style.removeProperty('--sm-glass-angle');
    });
  }
  SM.glass = glass;

  /* ── Lens: liquid selection pill ───────────────────────── */
  function lensTo(lens, target, instant) {
    if (!lens) return;
    if (!target) { lens.style.opacity = '0'; return; }
    var host = lens.parentElement, hr = host.getBoundingClientRect(), r = target.getBoundingClientRect();
    var x = r.left - hr.left + host.scrollLeft, w = r.width;
    var x0 = lens.__x, w0 = lens.__w, wasHidden = lens.style.opacity !== '1';
    lens.style.transform = 'translateX(' + x + 'px)';
    lens.style.width = w + 'px';
    lens.style.opacity = '1';
    lens.__x = x; lens.__w = w;
    if (instant || wasHidden || x0 == null || SM.reduced || !lens.animate || Math.abs(x - x0) < 1) return;
    var minX = Math.min(x0, x), span = Math.max(x0 + w0, x + w) - minX;
    lens.animate([
      { transform: 'translateX(' + x0 + 'px) scaleY(1)', width: w0 + 'px' },
      { transform: 'translateX(' + minX + 'px) scaleY(.84)', width: span + 'px', offset: 0.42 },
      { transform: 'translateX(' + x + 'px) scaleY(1)', width: w + 'px' }
    ], { duration: 640, easing: 'cubic-bezier(.3,1.25,.5,1)' });
  }
  SM.lensTo = lensTo;
  function ensureLens(host) {
    var l = host.querySelector(':scope > .sm-lens');
    if (!l) { l = doc.createElement('span'); l.className = 'sm-lens'; l.setAttribute('aria-hidden', 'true'); host.insertBefore(l, host.firstChild); }
    return l;
  }

  /* ── Scroll spy (shared by nav and dock) ───────────────── */
  var spy = { ids: new Set(), subs: [], io: null, active: null };
  function spyWatch(ids, fn) {
    spy.subs.push(fn);
    if (!('IntersectionObserver' in global)) return;
    if (!spy.io) spy.io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        spy.active = e.target.id;
        spy.subs.forEach(function (f) { f(spy.active); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ids.forEach(function (id) {
      if (spy.ids.has(id)) return;
      var s = doc.getElementById(id);
      if (s) { spy.ids.add(id); spy.io.observe(s); }
    });
    if (spy.active) fn(spy.active);
  }
  function hashLinks(host) {
    return $$('a[href^="#"]', host).filter(function (a) { return a.getAttribute('href').length > 1; });
  }

  /* ── Navigation: floating glass capsule + lens ─────────
     Hash links follow the section in view; page links follow aria-current="page". */
  function linkGroup(host, onChange) {
    var lens = ensureLens(host), all = $$('a[href]', host), current = null;
    var hashes = all.filter(function (a) { var h = a.getAttribute('href'); return h.charAt(0) === '#' && h.length > 1; });
    var page = all.filter(function (a) { return a.getAttribute('aria-current') === 'page'; })[0] || null;
    var setActive = function (id) {
      current = page;
      hashes.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        if (on) { a.setAttribute('aria-current', 'true'); current = a; } else a.removeAttribute('aria-current');
      });
      lensTo(lens, current);
    };
    if (hashes.length) spyWatch(hashes.map(function (a) { return a.getAttribute('href').slice(1); }), setActive);
    current = page;
    requestAnimationFrame(function () { lensTo(lens, current, true); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { lensTo(lens, current, true); });
    addEventListener('resize', function () { lensTo(lens, current, true); });
    return { lens: lens, links: all, get current() { return current; } };
  }
  function nav(el) {
    if (!once(el, 'nav')) return;
    var onScroll = function () { el.classList.toggle('is-scrolled', scrollY > 24); };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var bar = el.querySelector('.sm-nav__links');
    if (!bar) return;
    var g = linkGroup(bar);
    if (mqFine.matches) {
      g.links.forEach(function (a) { a.addEventListener('pointerenter', function () { lensTo(g.lens, a); }); });
      bar.addEventListener('pointerleave', function () { lensTo(g.lens, g.current); });
    }
  }

  /* ── Dock: phone tab bar ───────────────────────────────── */
  function dock(el) {
    if (!once(el, 'dock')) return;
    $$('a[data-icon]', el).forEach(function (a) {
      var ic = a.getAttribute('data-icon');
      if (ICON[ic] && !a.querySelector('svg')) a.insertAdjacentHTML('afterbegin', ICON[ic]);
    });
    var g = linkGroup(el), lastY = scrollY;
    addEventListener('scroll', function () {
      var y = scrollY, dy = y - lastY;
      if (Math.abs(dy) > 6) { el.classList.toggle('is-compact', dy > 0 && y > 200); lastY = y; }
    }, { passive: true });
    el.addEventListener('transitionend', function (e) { if (e.propertyName === 'width') lensTo(g.lens, g.current, true); });
  }

  /* ── Scroll progress ───────────────────────────────────── */
  function progress(el) {
    if (!once(el, 'progress')) return;
    var tick = function () {
      var h = doc.documentElement.scrollHeight - innerHeight;
      el.style.setProperty('--sm-p', h > 0 ? (scrollY / h).toFixed(4) : 0);
    };
    addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
  }

  /* ── Parallax ──────────────────────────────────────────── */
  var parallaxEls = [];
  function parallax(el) {
    if (!once(el, 'parallax') || SM.reduced) return;
    parallaxEls.push(el);
    if (parallaxEls.length > 1) return;
    var raf = 0;
    var tick = function () {
      raf = 0;
      parallaxEls.forEach(function (p) {
        var k = parseFloat(p.getAttribute('data-sm-parallax')) || 0.2;
        var y = Math.min(scrollY, innerHeight * 1.2);
        p.style.transform = 'translate3d(0,' + (y * k).toFixed(1) + 'px,0)';
        if (p.hasAttribute('data-sm-fade')) p.style.opacity = String(clamp(1 - y / (innerHeight * 0.75), 0, 1));
      });
    };
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    tick();
  }

  /* ── Reveal ────────────────────────────────────────────── */
  var revealIO = null;
  function getRevealIO() {
    if (revealIO || !('IntersectionObserver' in global)) return revealIO;
    revealIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        show(e.target);
        revealIO.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    return revealIO;
  }
  function show(el) {
    el.classList.add('is-in');
    el.classList.remove('is-pending');
    clearTimeout(el.__smRevealT);
    el.__smRevealT = setTimeout(function () { el.classList.remove('is-in'); }, 2200);
  }
  function reveal(el) {
    if (!once(el, 'reveal')) return;
    if (SM.reduced || !getRevealIO()) return;
    if (!inView(el)) { el.classList.add('is-pending'); revealIO.observe(el); }
  }
  function stagger(group) {
    $$(':scope > [data-sm-reveal]', group).forEach(function (c, i) { c.style.setProperty('--sm-i', i); });
  }
  reveal.replay = function (el) {
    el.classList.remove('is-in');
    el.classList.add('is-pending');
    void el.offsetWidth;
    requestAnimationFrame(function () { requestAnimationFrame(function () { show(el); }); });
  };
  SM.reveal = reveal;

  /* ── Split text ────────────────────────────────────────── */
  var GLUE = '，。、；：！？）」』”’》%,.;:!?)';
  function split(el) {
    if (!once(el, 'split')) return;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment(), prev = null;
          Array.from(n.textContent).forEach(function (ch) {
            if (/\s/.test(ch)) { frag.appendChild(doc.createTextNode(ch)); prev = null; return; }
            if (prev && GLUE.indexOf(ch) > -1) { prev.textContent += ch; return; }
            var s = doc.createElement('span');
            s.className = 'sm-char';
            s.setAttribute('aria-hidden', 'true');
            s.style.setProperty('--i', i++);
            s.textContent = ch;
            frag.appendChild(s);
            prev = s;
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n);
        }
      });
    })(el);
    if (SM.reduced) return;
    if (el.getAttribute('data-sm-split') === 'view' && !inView(el, 0.85)) {
      el.classList.add('is-armed');
      onceVisible(el, function () { el.classList.remove('is-armed'); el.classList.add('is-play'); }, 0.35);
    } else {
      el.classList.add('is-play');
    }
  }
  split.replay = function (el) {
    el.classList.remove('is-play');
    void el.offsetWidth;
    el.classList.add('is-play');
  };
  SM.split = split;

  /* ── Magnetic ──────────────────────────────────────────── */
  function magnetic(el) {
    if (!once(el, 'magnetic') || !mqFine.matches || SM.reduced) return;
    var k = parseFloat(el.getAttribute('data-sm-magnetic')) || 0.28;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      el.style.transform = 'translate(' + (x * k).toFixed(1) + 'px,' + (y * k * 0.7).toFixed(1) + 'px)';
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  }

  /* ── Spotlight ─────────────────────────────────────────── */
  function spotlight(el) {
    if (!once(el, 'spot')) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--sm-mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--sm-my', (e.clientY - r.top) + 'px');
    });
  }

  /* ── 3D tilt ───────────────────────────────────────────── */
  function tilt(el) {
    if (!once(el, 'tilt')) return;
    $$('[data-sm-depth]', el).forEach(function (d) { d.style.setProperty('--sm-depth', d.getAttribute('data-sm-depth')); });
    if (!mqFine.matches || SM.reduced) return;
    var max = parseFloat(el.getAttribute('data-sm-tilt')) || 9;
    var glare = doc.createElement('span'); glare.className = 'sm-tilt__glare'; glare.setAttribute('aria-hidden', 'true');
    el.appendChild(glare);
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.classList.add('is-tilting');
      el.style.transform = 'perspective(1100px) rotateX(' + ((0.5 - py) * max * 2).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * max * 2).toFixed(2) + 'deg) translateZ(12px)';
      el.style.setProperty('--sm-gx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--sm-gy', (py * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', function () { el.classList.remove('is-tilting'); el.style.transform = ''; });
  }
  SM.tilt = tilt;

  /* ── Count up ──────────────────────────────────────────── */
  function countPlay(el) {
    var raw = el.getAttribute('data-sm-count'), end = parseFloat(raw), dec = (raw.split('.')[1] || '').length;
    if (SM.reduced) { el.textContent = end.toFixed(dec); return; }
    var dur = parseFloat(el.getAttribute('data-sm-duration')) || 1600, t0 = performance.now();
    (function tick(now) {
      var p = clamp((now - t0) / dur, 0, 1);
      el.textContent = (end * ease.outExpo(p)).toFixed(dec);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function count(el) {
    if (!once(el, 'count')) return;
    el.classList.add('sm-num');
    if (!SM.reduced) onceVisible(el, function () { countPlay(el); }, 0.6);
  }
  SM.count = countPlay;

  /* ── Scramble (Latin mono labels) ──────────────────────── */
  var GLYPHS = '01ΣΔ∴◇/+×<>SIMATRX';
  function scrambleRun(el) {
    var final = el.__smText || (el.__smText = el.textContent);
    if (SM.reduced) { el.textContent = final; return; }
    cancelAnimationFrame(el.__smRaf);
    var chars = Array.from(final), t0 = performance.now(), dur = Math.max(420, chars.length * 38);
    (function step(now) {
      var p = clamp((now - t0) / dur, 0, 1), n = Math.floor(p * chars.length);
      el.textContent = chars.map(function (c, i) {
        return i < n || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }).join('');
      if (p < 1) el.__smRaf = requestAnimationFrame(step); else el.textContent = final;
    })(t0);
  }
  function scramble(el) {
    if (!once(el, 'scramble')) return;
    var host = el.closest('[data-sm-scramble-host]') || el;
    host.addEventListener('pointerenter', function () { scrambleRun(el); });
    onceVisible(el, function () { scrambleRun(el); }, 0.8);
  }
  SM.scramble = scrambleRun;

  /* ── Marquee ───────────────────────────────────────────── */
  function marquee(el) {
    if (!once(el, 'marquee')) return;
    var track = el.querySelector('.sm-marquee__track');
    if (!track) return;
    Array.prototype.slice.call(track.children).forEach(function (c) {
      var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); track.appendChild(k);
    });
  }

  /* ── Glyph: 5×5 dot pictogram ──────────────────────────── */
  function glyph(el) {
    if (!once(el, 'glyph')) return;
    var rows = el.getAttribute('data-sm-glyph').split('|'), s = '', i = 0;
    rows.forEach(function (row, r) {
      Array.from(row).forEach(function (ch, c) {
        var cls = ch === 'h' ? 'is-h' : ch === 'a' ? 'is-a' : '';
        var rad = ch === 'h' ? 3 : ch === 'a' ? 2.2 : 1.3;
        s += '<circle class="' + cls + '" style="--i:' + (i++) + '" cx="' + (6 + c * 11) + '" cy="' + (6 + r * 11) + '" r="' + rad + '"/>';
      });
    });
    var size = el.getAttribute('data-sm-glyph-size') === 'lg' ? ' sm-glyph--lg' : '';
    el.innerHTML = '<svg class="sm-glyph' + size + '" viewBox="0 0 56 56" aria-hidden="true">' + s + '</svg>';
  }

  /* ── Tabs: glass segmented control + 3D panel stage ───── */
  function tabs(host) {
    if (!once(host, 'tabs')) return;
    var list = host.querySelector('[role="tablist"]');
    var tabEls = $$('[role="tab"]', list), panels = $$('[role="tabpanel"]', host);
    if (!list || !tabEls.length) return;
    var lens = ensureLens(list), cur = -1, uid = 'smt' + Math.random().toString(36).slice(2, 7);
    var auto = parseFloat(host.getAttribute('data-sm-tabs-auto')) || 0, prog = 0, hovering = false, visible = true;
    tabEls.forEach(function (t, k) {
      t.id = t.id || uid + '-t' + k;
      var p = panels[k]; if (!p) return;
      p.id = p.id || uid + '-p' + k;
      t.setAttribute('aria-controls', p.id); p.setAttribute('aria-labelledby', t.id);
    });
    function select(i, opts) {
      opts = opts || {};
      i = (i + tabEls.length) % tabEls.length;
      if (i === cur) return;
      tabEls.forEach(function (t, k) {
        t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1;
        t.style.setProperty('--sm-tp', 0);
      });
      panels.forEach(function (p, k) {
        var s = Math.sign(k - i);
        var d = (k - i + panels.length) % panels.length;
        p.style.setProperty('--s', s); p.style.setProperty('--a', Math.abs(s)); p.style.setProperty('--d', d);
        p.style.zIndex = String(50 - d);
        p.classList.toggle('is-active', k === i);
        p.setAttribute('aria-hidden', String(k !== i));
      });
      if (cur > -1 && !SM.reduced && host.classList.contains('sm-tabs--deck')) {
        var outP = panels[cur]; outP.classList.remove('is-out'); void outP.offsetWidth; outP.classList.add('is-out');
        clearTimeout(outP.__smOut); outP.__smOut = setTimeout(function () { outP.classList.remove('is-out'); }, 1000);
      }
      lensTo(lens, tabEls[i], cur === -1);
      if (opts.focus) tabEls[i].focus();
      if (opts.scroll !== false && list.scrollWidth > list.clientWidth) {
        var t = tabEls[i];
        list.scrollTo({ left: t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2, behavior: SM.reduced ? 'auto' : 'smooth' });
      }
      cur = i; prog = 0;
      host.dispatchEvent(new CustomEvent('sm:tab', { detail: { index: i } }));
    }
    tabEls.forEach(function (t, k) {
      t.addEventListener('click', function () { select(k); });
      t.addEventListener('keydown', function (e) {
        var map = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: tabEls.length - 1 };
        if (e.key in map) { e.preventDefault(); select(map[e.key], { focus: true }); }
      });
    });
    select(0, { scroll: false });
    addEventListener('resize', function () { lensTo(lens, tabEls[cur], true); });
    list.addEventListener('scroll', function () { lensTo(lens, tabEls[cur], true); }, { passive: true });
    host.__smTabs = { select: select, get index() { return cur; } };
    if (!auto || SM.reduced) return;
    host.addEventListener('pointerenter', function () { hovering = true; });
    host.addEventListener('pointerleave', function () { hovering = false; });
    host.addEventListener('focusin', function () { hovering = true; });
    host.addEventListener('focusout', function () { hovering = false; });
    watchVisible(host, function (v) { visible = v; });
    var last = 0;
    (function loop(now) {
      var dt = last ? Math.min(64, now - last) : 0; last = now;
      if (visible && !hovering && !doc.hidden) {
        prog += dt / auto;
        if (prog >= 1) select(cur + 1, { scroll: false });
        else tabEls[cur].style.setProperty('--sm-tp', prog.toFixed(4));
      }
      requestAnimationFrame(loop);
    })(0);
  }
  SM.tabs = tabs;

  /* ── Layer stack: plates follow sm:tab ─────────────────── */
  function stack(host) {
    if (!once(host, 'stack')) return;
    var plates = $$('[data-sm-plate]', host);
    var set = function (i) { plates.forEach(function (p, k) { p.classList.toggle('is-active', k === i); }); };
    set(0);
    host.addEventListener('sm:tab', function (e) { set(e.detail.index); });
    plates.forEach(function (p, k) {
      p.addEventListener('click', function () { if (host.__smTabs) host.__smTabs.select(k); });
    });
  }

  /* ── Carousel: 3D coverflow ────────────────────────────── */
  function carousel(host) {
    if (!once(host, 'carousel')) return;
    var stage = host.querySelector('.sm-carousel__stage');
    var items = $$(':scope > .sm-carousel__item', stage), n = items.length;
    if (!n) return;
    var i = 0, drag = 0, startX = 0, startY = 0, dragging = false, moved = false, pid = null;
    var pager = host.querySelector('[data-sm-pager]'), dots = [];
    var counter = host.querySelector('[data-sm-counter]');
    stage.tabIndex = 0;
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'carousel');
    if (pager) {
      pager.innerHTML = items.map(function (_, k) { return '<button type="button" aria-label="第 ' + (k + 1) + ' 项"></button>'; }).join('');
      dots = $$('button', pager);
      dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    }
    $$('[data-sm-prev]', host).forEach(function (b) { if (!b.querySelector('svg')) b.insertAdjacentHTML('beforeend', ICON.prev); b.setAttribute('aria-label', '上一项'); b.addEventListener('click', function () { go(i - 1); }); });
    $$('[data-sm-next]', host).forEach(function (b) { if (!b.querySelector('svg')) b.insertAdjacentHTML('beforeend', ICON.next); b.setAttribute('aria-label', '下一项'); b.addEventListener('click', function () { go(i + 1); }); });

    function layout() {
      var narrow = innerWidth < 640, w = items[0].offsetWidth || 400;
      var gap = narrow ? 0.78 : 0.66, rot = narrow ? 28 : 42, depth = narrow ? 180 : 300;
      items.forEach(function (el, k) {
        var d = k - i - drag;
        if (d > n / 2) d -= n; if (d < -n / 2) d += n;
        var a = Math.abs(d), s = d < 0 ? -1 : 1;
        var x = s * (Math.min(a, 1) * w * gap + Math.max(0, a - 1) * w * gap * 0.42);
        var z = -Math.min(a, 2.6) * depth;
        var ry = -s * (Math.min(a, 1) * rot + Math.max(0, Math.min(a, 2) - 1) * 10);
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg)';
        el.style.opacity = a > 2.4 ? '0' : '1';
        el.style.zIndex = String(100 - Math.round(a * 10));
        el.style.setProperty('--sm-dim', (Math.min(a, 2) * 0.32).toFixed(3));
        el.style.pointerEvents = a > 2.4 ? 'none' : '';
        var isCur = a < 0.5;
        el.classList.toggle('is-current', isCur);
        el.setAttribute('aria-hidden', String(!isCur));
      });
      dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      if (counter) counter.textContent = pad(i + 1) + ' / ' + pad(n);
    }
    function go(k) { i = (k % n + n) % n; drag = 0; layout(); }
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true; moved = false; startX = e.clientX; startY = e.clientY; pid = e.pointerId;
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { dragging = false; return; }
        moved = true; stage.classList.add('is-dragging');
        try { stage.setPointerCapture(pid); } catch (err) { /* ignore */ }
      }
      var w = items[0].offsetWidth * (innerWidth < 640 ? 0.78 : 0.66);
      drag = clamp(-dx / w, -2, 2);
      layout();
    });
    var end = function (e) {
      if (!dragging) return;
      dragging = false; stage.classList.remove('is-dragging');
      if (moved) {
        var shift = Math.abs(drag) > 0.18 ? (drag > 0 ? Math.max(1, Math.round(drag)) : Math.min(-1, Math.round(drag))) : 0;
        go(i + shift);
      } else if (e && e.type === 'pointerup') {
        var item = e.target.closest('.sm-carousel__item');
        var k = items.indexOf(item);
        if (k > -1 && k !== i) go(k);
      }
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    });
    addEventListener('resize', layout);
    layout();
    host.__smCarousel = { go: go, get index() { return i; } };
  }
  SM.carousel = carousel;

  /* ── Filter: glass segmented control filters [data-cat] items ── */
  function filter(host) {
    if (!once(host, 'filter')) return;
    var bar = host.querySelector('[data-sm-filter-bar]'), btns = $$('[data-filter]', bar);
    var items = $$('[data-cat]', host), lens = ensureLens(bar), count = host.querySelector('[data-sm-filter-count]');
    function apply(btn, instant) {
      var f = btn.getAttribute('data-filter'), n = 0;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      lensTo(lens, btn, instant);
      items.forEach(function (it) {
        var match = f === '*' || (' ' + it.getAttribute('data-cat') + ' ').indexOf(' ' + f + ' ') > -1;
        it.classList.toggle('is-filtered', !match);
        it.classList.remove('is-shown');
        if (match) { it.style.setProperty('--sm-i', n++); if (!instant) { void it.offsetWidth; it.classList.add('is-shown'); } }
      });
      if (count) count.textContent = pad(n);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { apply(b); }); });
    var first = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || btns[0];
    if (first) requestAnimationFrame(function () { apply(first, true); });
    addEventListener('resize', function () {
      var on = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
      lensTo(lens, on, true);
    });
  }
  SM.filter = filter;

  /* ── Dialog: [data-sm-open="#id"] opens a <dialog class="sm-dialog"> ── */
  function dialogOpener(btn) {
    if (!once(btn, 'dialog')) return;
    btn.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === btn) { e.preventDefault(); btn.click(); }
    });
    btn.addEventListener('click', function () {
      var d = doc.querySelector(btn.getAttribute('data-sm-open'));
      if (!d || !d.showModal) return;
      if (!once(d, 'dialogBound')) { d.showModal(); return; }
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      $$('[data-sm-close]', d).forEach(function (c) {
        if (!c.querySelector('svg')) c.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.5"/></svg>');
        c.setAttribute('aria-label', '关闭');
        c.addEventListener('click', function () { d.close(); });
      });
      d.showModal();
      var sheet = d.querySelector('.sm-dialog__sheet'); if (sheet) sheet.scrollTop = 0;
    });
  }

  /* ── Art: procedural blueprint visuals for desensitized projects ──
     <canvas data-sm-art="pcb|probe|cantilever|erp|mes|wave|calendar|deploy|license|scope|gantt|matrix-test">
     Drawn from theme tokens, animated only while visible. */
  function rng(seed) {
    var s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  var ART = {
    pcb: function (c, W, H, t, R, k) {
      var g = 22;
      if (!k.traces) {
        k.traces = [];
        for (var n = 0; n < 26; n++) {
          var x = Math.round(R() * W / g) * g, y = Math.round(R() * H / g) * g, pts = [[x, y]];
          for (var s = 0; s < 4; s++) {
            var dir = R() < 0.5 ? 0 : 1, len = (2 + Math.floor(R() * 6)) * g;
            if (dir) x += (R() < 0.5 ? -1 : 1) * len; else y += (R() < 0.5 ? -1 : 1) * len;
            var bx = pts[pts.length - 1][0], by = pts[pts.length - 1][1];
            var d = Math.min(Math.abs(x - bx), Math.abs(y - by), g);
            pts.push([x, y]); void d;
          }
          k.traces.push(pts);
        }
      }
      c.lineWidth = 2; c.lineJoin = 'round';
      k.traces.forEach(function (p, i) {
        c.strokeStyle = i % 5 === 0 ? k.col.human : k.col.accent; c.globalAlpha = 0.25;
        c.beginPath(); p.forEach(function (q, j) { if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke();
        var seg = (t / 1400 + i * 0.13) % 1, a = p[Math.floor(seg * (p.length - 1))], b = p[Math.floor(seg * (p.length - 1)) + 1] || a, f = (seg * (p.length - 1)) % 1;
        c.globalAlpha = 1; c.fillStyle = c.strokeStyle;
        c.beginPath(); c.arc(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 2.6, 0, 6.283); c.fill();
        c.globalAlpha = 0.9; c.lineWidth = 1.5; c.strokeStyle = k.col.fg;
        [p[0], p[p.length - 1]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 4, 0, 6.283); c.stroke(); });
        c.lineWidth = 2;
      });
      c.globalAlpha = 0.9; c.strokeStyle = k.col.fg; c.lineWidth = 1;
      var cw = W * 0.22, ch = H * 0.3; c.strokeRect(W / 2 - cw / 2, H / 2 - ch / 2, cw, ch);
      for (var q = 0; q < 8; q++) { c.beginPath(); c.moveTo(W / 2 - cw / 2 + (q + 0.5) * cw / 8, H / 2 - ch / 2); c.lineTo(W / 2 - cw / 2 + (q + 0.5) * cw / 8, H / 2 - ch / 2 - 8); c.stroke(); c.beginPath(); c.moveTo(W / 2 - cw / 2 + (q + 0.5) * cw / 8, H / 2 + ch / 2); c.lineTo(W / 2 - cw / 2 + (q + 0.5) * cw / 8, H / 2 + ch / 2 + 8); c.stroke(); }
    },
    probe: function (c, W, H, t, R, k) {
      var cx = W / 2, cy = H / 2, r0 = Math.min(W, H) * 0.42, r1 = Math.min(W, H) * 0.1, n = 64;
      c.lineWidth = 1;
      for (var ring = 0; ring < 3; ring++) { c.globalAlpha = 0.18; c.strokeStyle = k.col.fg; c.beginPath(); c.arc(cx, cy, r0 * (1 - ring * 0.12), 0, 6.283); c.stroke(); }
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.283, bend = Math.sin(t / 900 + i) * 0.02;
        var x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0, x1 = cx + Math.cos(a + bend) * r1 * 1.4, y1 = cy + Math.sin(a + bend) * r1 * 1.4;
        c.globalAlpha = 0.55; c.strokeStyle = i % 8 === 0 ? k.col.human : k.col.accent;
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx + Math.cos(a) * r0 * 0.5, cy + Math.sin(a) * r0 * 0.5, x1, y1); c.stroke();
        c.globalAlpha = 1; c.fillStyle = c.strokeStyle; c.fillRect(x1 - 1.5, y1 - 1.5, 3, 3);
      }
      c.globalAlpha = 0.9; c.strokeStyle = k.col.fg; c.strokeRect(cx - r1, cy - r1, r1 * 2, r1 * 2);
      var pulse = (t / 1600) % 1; c.globalAlpha = 0.6 * (1 - pulse); c.strokeStyle = k.col.accent; c.beginPath(); c.arc(cx, cy, r1 + pulse * r0, 0, 6.283); c.stroke();
    },
    cantilever: function (c, W, H, t, R, k) {
      var rows = 9, base = W * 0.14;
      for (var i = 0; i < rows; i++) {
        var y = H * 0.14 + i * H * 0.085, defl = Math.sin(t / 700 + i * 0.6) * 6 + 10;
        c.globalAlpha = 0.9; c.fillStyle = k.col.line; c.fillRect(base - 18, y - 6, 18, 12);
        c.strokeStyle = i === 4 ? k.col.human : k.col.accent; c.lineWidth = 2; c.globalAlpha = 0.85;
        c.beginPath(); c.moveTo(base, y); c.quadraticCurveTo(W * 0.5, y, W * 0.78, y + defl); c.lineTo(W * 0.8, y + defl + 12); c.stroke();
        c.globalAlpha = 1; c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(W * 0.8, y + defl + 12, 2.5, 0, 6.283); c.fill();
      }
      c.globalAlpha = 0.5; c.strokeStyle = k.col.fg; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(W * 0.05, H * 0.92); c.lineTo(W * 0.95, H * 0.92); c.stroke(); c.setLineDash([]);
    },
    erp: function (c, W, H, t, R, k) {
      var p = W * 0.06, tw = (W - p * 5) / 4;
      for (var i = 0; i < 4; i++) {
        c.globalAlpha = 1; c.fillStyle = k.col.raise; c.fillRect(p + i * (tw + p), p, tw, H * 0.18);
        c.fillStyle = i === 0 ? k.col.accent : k.col.fg; c.globalAlpha = 0.9; c.fillRect(p + i * (tw + p) + 10, p + 12, tw * (0.3 + R() * 0.0), 4);
        c.globalAlpha = 0.5; c.fillRect(p + i * (tw + p) + 10, p + 24, tw * 0.6, 8);
      }
      var bx = p, by = H * 0.32, bw = W * 0.52, bh = H * 0.56, n = 12;
      c.globalAlpha = 1; c.fillStyle = k.col.raise; c.fillRect(bx, by, bw, bh);
      for (var b = 0; b < n; b++) {
        var v = (Math.sin(b * 1.7) + 1.2) / 2.4 * (0.7 + 0.3 * Math.sin(t / 1200 + b));
        c.fillStyle = b === n - 1 ? k.col.human : k.col.accent; c.globalAlpha = 0.8;
        c.fillRect(bx + 12 + b * (bw - 24) / n, by + bh - 12 - v * (bh - 30), (bw - 24) / n - 5, v * (bh - 30));
      }
      var tx = bx + bw + p, tw2 = W - tx - p;
      c.globalAlpha = 1; c.fillStyle = k.col.raise; c.fillRect(tx, by, tw2, bh);
      for (var r = 0; r < 8; r++) { c.globalAlpha = r === Math.floor(t / 600) % 8 ? 0.9 : 0.3; c.fillStyle = r === Math.floor(t / 600) % 8 ? k.col.accent : k.col.fg; c.fillRect(tx + 10, by + 14 + r * (bh - 20) / 8, tw2 * (0.4 + (r % 3) * 0.15), 4); c.fillRect(tx + tw2 - 40, by + 14 + r * (bh - 20) / 8, 28, 4); }
    },
    mes: function (c, W, H, t, R, k) {
      var n = 6, y = H * 0.5, xs = [];
      for (var i = 0; i < n; i++) xs.push(W * 0.1 + i * W * 0.8 / (n - 1));
      c.strokeStyle = k.col.fg; c.globalAlpha = 0.3; c.lineWidth = 2; c.beginPath(); c.moveTo(xs[0], y); c.lineTo(xs[n - 1], y); c.stroke();
      for (var j = 0; j < 9; j++) { var pr = ((t / 5000) + j / 9) % 1, x = xs[0] + pr * (xs[n - 1] - xs[0]); c.globalAlpha = 1; c.fillStyle = k.col.accent; c.fillRect(x - 5, y - 5, 10, 10); }
      xs.forEach(function (x, i) {
        var busy = Math.floor(t / 900) % n === i;
        c.globalAlpha = 1; c.fillStyle = k.col.raise; c.fillRect(x - 26, y - 70, 52, 40);
        c.strokeStyle = busy ? k.col.human : k.col.line; c.lineWidth = busy ? 2 : 1; c.strokeRect(x - 26, y - 70, 52, 40);
        c.fillStyle = busy ? k.col.human : k.col.fg; c.globalAlpha = 0.8; c.fillRect(x - 16, y - 58, 32, 4); c.globalAlpha = 0.4; c.fillRect(x - 16, y - 48, 20, 4);
        c.globalAlpha = 0.4; c.strokeStyle = k.col.fg; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 30); c.lineTo(x, y - 6); c.stroke();
        c.globalAlpha = 0.9; c.fillStyle = k.col.fg; c.font = '10px ' + k.col.mono; c.textAlign = 'center'; c.fillText('OP' + (i + 1) * 10, x, y + 30);
      });
    },
    wave: function (c, W, H, t, R, k) {
      var mid = H * 0.38, n = 90;
      for (var i = 0; i < n; i++) {
        var x = W * 0.06 + i * W * 0.88 / n, a = Math.abs(Math.sin(i * 0.37 + t / 300) * Math.sin(i * 0.09 + t / 900)) * H * 0.22;
        c.globalAlpha = 0.85; c.fillStyle = i / n < ((t / 4000) % 1) ? k.col.accent : k.col.line; c.fillRect(x, mid - a, W * 0.88 / n - 2, a * 2);
      }
      var rows = [[0.62, 0.7, k.col.fg], [0.72, 0.55, k.col.accent], [0.82, 0.62, k.col.human]];
      rows.forEach(function (r, j) { var p = Math.min(1, ((t / 4000) % 1) * 1.4 - j * 0.12); c.globalAlpha = 0.9; c.fillStyle = r[2]; c.fillRect(W * 0.06, H * r[0], Math.max(0, W * 0.88 * r[1] * p), 6); });
    },
    calendar: function (c, W, H, t, R, k) {
      var cols = 7, rows = 9, gx = W * 0.06, gy = H * 0.1, cw = W * 0.88 / cols, ch = H * 0.82 / rows;
      c.strokeStyle = k.col.line; c.lineWidth = 1; c.globalAlpha = 1;
      for (var i = 0; i <= cols; i++) { c.beginPath(); c.moveTo(gx + i * cw, gy); c.lineTo(gx + i * cw, gy + rows * ch); c.stroke(); }
      for (var j = 0; j <= rows; j++) { c.beginPath(); c.moveTo(gx, gy + j * ch); c.lineTo(gx + cols * cw, gy + j * ch); c.stroke(); }
      if (!k.ev) { k.ev = []; for (var e = 0; e < 14; e++) k.ev.push([Math.floor(R() * cols), Math.floor(R() * (rows - 2)), 1 + Math.floor(R() * 3), R() < 0.3]); }
      k.ev.forEach(function (v, n) { var on = Math.floor(t / 700) % k.ev.length === n; c.globalAlpha = on ? 1 : 0.55; c.fillStyle = v[3] ? k.col.human : k.col.accent; c.fillRect(gx + v[0] * cw + 3, gy + v[1] * ch + 3, cw - 6, v[2] * ch - 6); });
      var now = gy + ((t / 8000) % 1) * rows * ch; c.globalAlpha = 0.9; c.strokeStyle = k.col.human; c.beginPath(); c.moveTo(gx, now); c.lineTo(gx + cols * cw, now); c.stroke();
    },
    deploy: function (c, W, H, t, R, k) {
      var src = [W * 0.16, H * 0.5], nodes = [];
      for (var i = 0; i < 5; i++) nodes.push([W * 0.8, H * 0.14 + i * H * 0.18]);
      c.globalAlpha = 1; c.fillStyle = k.col.raise; c.fillRect(src[0] - 34, src[1] - 34, 68, 68); c.strokeStyle = k.col.accent; c.lineWidth = 2; c.strokeRect(src[0] - 34, src[1] - 34, 68, 68);
      nodes.forEach(function (n, i) {
        c.globalAlpha = 0.3; c.strokeStyle = k.col.fg; c.lineWidth = 1; c.beginPath(); c.moveTo(src[0] + 34, src[1]); c.bezierCurveTo(W * 0.5, src[1], W * 0.5, n[1], n[0] - 22, n[1]); c.stroke();
        var p = ((t / 2200) + i * 0.2) % 1, u = 1 - p, x = u * u * u * (src[0] + 34) + 3 * u * u * p * W * 0.5 + 3 * u * p * p * W * 0.5 + p * p * p * (n[0] - 22), y = u * u * u * src[1] + 3 * u * u * p * src[1] + 3 * u * p * p * n[1] + p * p * p * n[1];
        c.globalAlpha = 1; c.fillStyle = k.col.accent; c.fillRect(x - 4, y - 4, 8, 8);
        var ok = p > 0.9 || Math.floor(t / 2200) > 0; c.fillStyle = k.col.raise; c.fillRect(n[0] - 22, n[1] - 14, 44, 28); c.strokeStyle = ok ? k.col.ok : k.col.line; c.strokeRect(n[0] - 22, n[1] - 14, 44, 28);
        c.fillStyle = ok ? k.col.ok : k.col.fg; c.globalAlpha = 0.8; c.fillRect(n[0] - 12, n[1] - 2, 24, 4);
      });
    },
    license: function (c, W, H, t, R, k) {
      var s = Math.min(W, H) * 0.6, x0 = W * 0.5 - s / 2, y0 = H * 0.5 - s / 2, n = 21, cs = s / n;
      if (!k.bits) { k.bits = []; for (var i = 0; i < n * n; i++) k.bits.push(R() < 0.45); }
      for (var r = 0; r < n; r++) for (var q = 0; q < n; q++) {
        var finder = (r < 7 && q < 7) || (r < 7 && q > n - 8) || (r > n - 8 && q < 7);
        var on = finder ? ((r % 6 === 0 || q % 6 === 0 || (r > 1 && r < 5 && q > 1 && q < 5)) && !(r > n - 8 && q < 7 && false)) : k.bits[r * n + q];
        if (finder) { var rr = r > n - 8 ? r - (n - 7) : r, qq = q > n - 8 ? q - (n - 7) : q; on = rr === 0 || rr === 6 || qq === 0 || qq === 6 || (rr > 1 && rr < 5 && qq > 1 && qq < 5); }
        if (!on) continue;
        var wave = Math.max(0, 1 - Math.abs(((t / 2400) % 1.4) * n - (r + q) / 2) / 3);
        c.globalAlpha = 0.45 + wave * 0.55; c.fillStyle = wave > 0.2 ? k.col.accent : k.col.fg; c.fillRect(x0 + q * cs, y0 + r * cs, cs - 1, cs - 1);
      }
      c.globalAlpha = 0.9; c.strokeStyle = k.col.human; c.lineWidth = 2; c.strokeRect(x0 - 10, y0 - 10, s + 20, s + 20);
    },
    scope: function (c, W, H, t, R, k) {
      c.strokeStyle = k.col.line; c.lineWidth = 1; c.globalAlpha = 1;
      for (var i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * W / 10, 0); c.lineTo(i * W / 10, H); c.stroke(); }
      for (var j = 1; j < 8; j++) { c.beginPath(); c.moveTo(0, j * H / 8); c.lineTo(W, j * H / 8); c.stroke(); }
      [[k.col.accent, 0.3, 1], [k.col.human, 0.68, 0]].forEach(function (ch) {
        c.strokeStyle = ch[0]; c.lineWidth = 2; c.globalAlpha = 0.95; c.beginPath();
        for (var x = 0; x <= W; x += 3) {
          var ph = x / W * 18 + t / 250, y = ch[2] ? (Math.sin(ph) > 0 ? -1 : 1) * H * 0.08 : Math.sin(ph * 0.7) * H * 0.1 + Math.sin(ph * 2.3) * H * 0.02;
          if (x) c.lineTo(x, H * ch[1] + y); else c.moveTo(x, H * ch[1] + y);
        }
        c.stroke();
      });
    },
    gantt: function (c, W, H, t, R, k) {
      var rows = 8, gx = W * 0.22, gy = H * 0.1, rh = H * 0.8 / rows;
      if (!k.bars) { k.bars = []; var s = 0; for (var i = 0; i < rows; i++) { var len = 0.15 + R() * 0.3; k.bars.push([s, len]); s = Math.min(0.75, s + len * (0.4 + R() * 0.5)); } }
      k.bars.forEach(function (b, i) {
        c.globalAlpha = 0.5; c.fillStyle = k.col.fg; c.fillRect(W * 0.05, gy + i * rh + rh * 0.4, W * 0.12, 4);
        c.globalAlpha = 0.85; c.fillStyle = i % 3 === 2 ? k.col.human : k.col.accent; c.fillRect(gx + b[0] * (W * 0.73), gy + i * rh + rh * 0.2, b[1] * W * 0.73, rh * 0.55);
      });
      var now = gx + ((t / 9000) % 1) * W * 0.73; c.globalAlpha = 0.9; c.strokeStyle = k.col.fg; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(now, gy - 6); c.lineTo(now, gy + rows * rh); c.stroke(); c.setLineDash([]);
    },
    graph: function (c, W, H, t, R, k) {
      if (!k.nodes) {
        k.nodes = []; k.edges = [];
        var hubs = 5;
        for (var h = 0; h < hubs; h++) {
          var hx = W * (0.15 + R() * 0.7), hy = H * (0.18 + R() * 0.64);
          k.nodes.push({ x: hx, y: hy, r: 5, hub: 1, h: h });
          for (var m = 0; m < 9; m++) {
            var a = R() * 6.283, d = 24 + R() * 60;
            k.nodes.push({ x: hx + Math.cos(a) * d, y: hy + Math.sin(a) * d, r: 1.6 + R() * 1.6, hub: 0, h: h, ph: R() * 6.283 });
            k.edges.push([k.nodes.length - 1, h * 10]);
          }
          if (h) k.edges.push([h * 10, (h - 1) * 10]);
        }
      }
      var lit = Math.floor(t / 1200) % 5;
      c.lineWidth = 1;
      k.edges.forEach(function (e) {
        var a = k.nodes[e[0]], b = k.nodes[e[1]];
        c.globalAlpha = (a.h === lit || b.h === lit) ? 0.55 : 0.18; c.strokeStyle = a.hub && b.hub ? k.col.human : k.col.accent;
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      });
      k.nodes.forEach(function (n) {
        var on = n.h === lit, wob = n.hub ? 0 : Math.sin(t / 700 + (n.ph || 0)) * 1.5;
        c.globalAlpha = on ? 1 : 0.5; c.fillStyle = n.hub ? k.col.human : (on ? k.col.accent : k.col.fg);
        c.beginPath(); c.arc(n.x + wob, n.y - wob, n.r * (on && n.hub ? 1.4 : 1), 0, 6.283); c.fill();
      });
    },
    'matrix-test': function (c, W, H, t, R, k) {
      var cols = 16, rows = 9, cw = W * 0.9 / cols, ch = H * 0.82 / rows, x0 = W * 0.05, y0 = H * 0.09, done = Math.floor(t / 60) % (cols * rows + 30);
      if (!k.fail) { k.fail = {}; for (var i = 0; i < 6; i++) k.fail[Math.floor(R() * cols * rows)] = 1; }
      for (var n = 0; n < cols * rows; n++) {
        var q = n % cols, r = Math.floor(n / cols);
        c.globalAlpha = n < done ? 0.85 : 0.18; c.fillStyle = n < done ? (k.fail[n] ? k.col.human : k.col.accent) : k.col.fg;
        c.fillRect(x0 + q * cw + 2, y0 + r * ch + 2, cw - 4, ch - 4);
      }
    }
  };
  function art(canvas) {
    if (!once(canvas, 'art')) return;
    var type = canvas.getAttribute('data-sm-art'), draw = ART[type];
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!draw || !ctx) return;
    var R = rng(type), memo = { col: {} }, W = 0, H = 0, running = false, visible = false, raf = 0, t0 = performance.now();
    function colors() {
      memo.col = { accent: token('--sm-accent'), human: token('--sm-human'), fg: token('--sm-fg-2'), line: token('--sm-line-strong'), raise: token('--sm-bg-raise'), ok: token('--sm-ok'), bg: token('--sm-bg-sunk'), mono: token('--sm-font-mono') };
    }
    function size() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(2, global.devicePixelRatio || 1);
      W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = rng(type); memo = { col: memo.col };
    }
    function paint(now) {
      ctx.clearRect(0, 0, W, H);
      ctx.save(); draw(ctx, W, H, now - t0, R, memo); ctx.restore(); ctx.globalAlpha = 1;
    }
    function loop(now) { paint(now); if (running) raf = requestAnimationFrame(loop); }
    function start() { if (running || SM.reduced || !visible || doc.hidden) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    colors(); size(); paint(t0 + 2400);
    watchVisible(canvas, function (v) { visible = v; if (v) start(); else stop(); });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
    theme.on(function () { colors(); paint(performance.now()); });
    if ('ResizeObserver' in global) new ResizeObserver(function () { size(); paint(performance.now()); }).observe(canvas);
  }
  SM.art = art;

  /* ── Fit: scale a fixed-size product screen (.sm-ui, 960×600) into its box ── */
  function fit(box) {
    if (!once(box, 'fit')) return;
    var ui = box.querySelector('.sm-ui');
    if (!ui) return;
    var apply = function () {
      var w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      ui.style.setProperty('--sm-k', Math.min(w / 960, h / 600).toFixed(4));
    };
    apply();
    if ('ResizeObserver' in global) new ResizeObserver(apply).observe(box);
  }
  SM.fit = fit;

  /* ── Play: scripted product walkthrough ──
     [data-sm-play="loopMs"] on the screen; inside it:
       data-at="ms"            when to fire (adds data-cls or "is-on")
       data-off="ms"           when to remove it again
       data-type="text"        type this text in (caret while typing)
       data-count="200"        count up to this number
     Plays only while visible; shows the finished state otherwise. */
  function play(host) {
    if (!once(host, 'play')) return;
    var loop = parseFloat(host.getAttribute('data-sm-play')) || 10000;
    var items = $$('[data-at]', host).map(function (el) {
      return {
        el: el, at: parseFloat(el.getAttribute('data-at')) || 0,
        off: el.hasAttribute('data-off') ? parseFloat(el.getAttribute('data-off')) : null,
        text: el.getAttribute('data-type'), count: el.getAttribute('data-count'),
        cls: el.getAttribute('data-cls') || 'is-on', done: false, offDone: false
      };
    });
    function typeText(el, text) {
      var chars = Array.from(text), i = 0;
      el.classList.add('sm-ui__caret');
      clearInterval(el.__smType);
      el.__smType = setInterval(function () {
        i++; el.textContent = chars.slice(0, i).join('');
        if (i >= chars.length) { clearInterval(el.__smType); setTimeout(function () { el.classList.remove('sm-ui__caret'); }, 500); }
      }, 42);
    }
    function countTo(el, to) {
      var end = parseFloat(to), dec = (to.split('.')[1] || '').length, t0 = performance.now();
      (function step(now) {
        var p = clamp((now - t0) / 1100, 0, 1);
        el.textContent = (end * ease.outExpo(p)).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }
    function fire(it) {
      it.el.classList.add(it.cls);
      if (it.text != null) typeText(it.el, it.text);
      if (it.count != null) countTo(it.el, it.count);
    }
    function reset() {
      items.forEach(function (it) {
        it.done = false; it.offDone = false;
        it.el.classList.remove(it.cls);
        if (it.text != null) { clearInterval(it.el.__smType); it.el.textContent = ''; it.el.classList.remove('sm-ui__caret'); }
        if (it.count != null) it.el.textContent = '0';
      });
    }
    function finish() {
      items.forEach(function (it) {
        if (it.text != null) { clearInterval(it.el.__smType); it.el.textContent = it.text; it.el.classList.remove('sm-ui__caret'); }
        if (it.count != null) it.el.textContent = it.count;
        if (it.off == null) it.el.classList.add(it.cls); else it.el.classList.remove(it.cls);
      });
    }
    finish();
    var t0 = 0, running = false, raf = 0;
    function tick(now) {
      if (!t0) t0 = now;
      var t = now - t0;
      items.forEach(function (it) {
        if (!it.done && t >= it.at) { it.done = true; fire(it); }
        if (it.off != null && !it.offDone && t >= it.off) { it.offDone = true; it.el.classList.remove(it.cls); }
      });
      if (t >= loop) { reset(); t0 = now; }
      if (running) raf = requestAnimationFrame(tick);
    }
    // ---------- 受控步骤由容器决定播放；显式操作可启用动态 ----------
    if (host.hasAttribute('data-sm-controlled')) {
      host.addEventListener('sm:playback', function (event) {
        if (event.detail.playing && !running) { running = true; reset(); t0 = 0; raf = requestAnimationFrame(tick); }
        else if (!event.detail.playing && running) { running = false; cancelAnimationFrame(raf); }
      });
      return;
    }
    if (SM.reduced || root.hasAttribute('data-sm-still')) return;
    watchVisible(host, function (v) {
      if (v && !running && !doc.hidden) { running = true; reset(); t0 = 0; raf = requestAnimationFrame(tick); }
      else if (!v && running) { running = false; cancelAnimationFrame(raf); finish(); }
    });
  }
  SM.play = play;

  /* ── Embed: same-site live app in an iframe, falls back to a still if blocked ── */
  function embed(box) {
    if (!once(box, 'embed')) return;
    var frame = box.querySelector('iframe');
    if (!frame) return;
    var settled = false;
    var block = function () { if (!settled) { settled = true; box.classList.add('is-blocked'); } };
    var timer = 0;
    onceVisible(box, function () { if (!settled) timer = setTimeout(block, 12000); }, 0.01);
    frame.addEventListener('load', function () {
      try {
        var d = frame.contentDocument;
        if (d && d.body && d.body.childElementCount > 0) { settled = true; clearTimeout(timer); return; }
      } catch (e) { /* cross-origin or blocked */ }
      clearTimeout(timer); block();
    });
    frame.addEventListener('error', function () { clearTimeout(timer); block(); });
  }

  /* ── Probe 3D: stylized MEMS probe with layer stack (three.js from cdnjs, loaded on demand) ── */
  var threeReady = null;
  function loadThree() {
    if (global.THREE) return Promise.resolve(global.THREE);
    if (threeReady) return threeReady;
    threeReady = new Promise(function (res, rej) {
      var s = doc.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      s.onload = function () { res(global.THREE); };
      s.onerror = rej;
      doc.head.appendChild(s);
    });
    return threeReady;
  }
  function probe3d(canvas) {
    if (!once(canvas, 'probe3d')) return;
    onceVisible(canvas, function () {
      loadThree().then(function (THREE) { buildProbe(THREE, canvas); }, function () { canvas.setAttribute('data-failed', ''); });
    }, 0.05);
  }
  function buildProbe(THREE, canvas) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, global.devicePixelRatio || 1));
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0.4, 24);
    scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x1c2027, 0.7)); scene.add(new THREE.AmbientLight(0xffffff, 0.12));
    var fill = new THREE.DirectionalLight(0xffffff, 0.35); fill.position.set(-4, 3, 12); scene.add(fill);
    var key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(6, 8, 10); scene.add(key);
    var rim = new THREE.DirectionalLight(0x45e2db, 0.9); rim.position.set(-8, 2, -6); scene.add(rim);
    var M = {
      ni: new THREE.MeshStandardMaterial({ color: 0x98a1ac, metalness: 0.6, roughness: 0.35 }),
      au: new THREE.MeshStandardMaterial({ color: 0xd9a548, metalness: 0.65, roughness: 0.3 }),
      cu: new THREE.MeshStandardMaterial({ color: 0xb8683f, metalness: 0.6, roughness: 0.4 }),
      rh: new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.7, roughness: 0.18 })
    };
    var probe = new THREE.Group(), layers = { cu: new THREE.Group(), ni: new THREE.Group(), au: new THREE.Group() };
    Object.keys(layers).forEach(function (k) { probe.add(layers[k]); });
    var T = { cu: 0.08, ni: 0.5, au: 0.1 };
    function seg(x, y, w, h) {
      [['cu', -T.ni / 2 - T.cu / 2], ['ni', 0], ['au', T.ni / 2 + T.au / 2]].forEach(function (L) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, T[L[0]]), M[L[0]]);
        m.position.set(x, y, L[1]); layers[L[0]].add(m);
      });
    }
    seg(0, 4.6, 1.5, 0.8);                    // head
    seg(0, 3.75, 0.55, 0.9);                  // neck
    var n = 9, top = 3.3, bot = -2.6, step = (top - bot) / n, bw = 1.7, bh = 0.24;
    for (var i = 0; i <= n; i++) {
      var y = top - i * step;
      seg(0, y, bw, bh);
      if (i < n) seg((i % 2 ? -1 : 1) * (bw / 2 - bh / 2), y - step / 2, bh, step);
    }
    seg(0, -3.4, 0.55, 1.6);                  // lower body
    var tip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.32, 1.1, 4, 1), M.rh);
    tip.rotation.y = Math.PI / 4; tip.position.set(0, -4.75, 0); probe.add(tip);
    probe.position.y = 0.2;
    scene.add(probe);
    // die pad under the tip
    var pad = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 2.2), new THREE.MeshStandardMaterial({ color: 0x2a3340, metalness: 0.4, roughness: 0.6 }));
    pad.position.y = -5.45; scene.add(pad);

    var rotY = 0.45, rotX = 0.1, drag = null, auto = true, visible = true, running = false, raf = 0;
    canvas.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, ry: rotY, rx: rotX }; auto = false; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      rotY = drag.ry + (e.clientX - drag.x) * 0.01;
      rotX = clamp(drag.rx + (e.clientY - drag.y) * 0.006, -0.6, 0.6);
    });
    var up = function () { drag = null; setTimeout(function () { auto = true; }, 2500); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h;
      camera.position.z = w / h < 1 ? 30 : 22; camera.updateProjectionMatrix();
    }
    size();
    if ('ResizeObserver' in global) new ResizeObserver(size).observe(canvas);
    var t0 = performance.now();
    function frame(now) {
      var t = (now - t0) / 1000;
      if (auto && !SM.reduced) rotY += 0.006;
      probe.rotation.set(rotX, rotY, 0);
      var ex = SM.reduced ? 0.5 : (Math.sin(t * 0.7) + 1) / 2;     // explode the layer stack in and out
      layers.cu.position.z = -ex * 0.45; layers.au.position.z = ex * 0.45;
      var press = SM.reduced ? 0 : Math.max(0, Math.sin(t * 1.4)) * 0.18; // touchdown: the spring compresses
      probe.scale.y = 1 - press * 0.12; probe.position.y = 0.2 - press * 0.5;
      renderer.render(scene, camera);
      if (running) raf = requestAnimationFrame(frame);
    }
    watchVisible(canvas, function (v) {
      visible = v;
      if (v && !running) { running = true; raf = requestAnimationFrame(frame); }
      else if (!v) { running = false; cancelAnimationFrame(raf); }
    });
    void visible;
  }
  SM.probe3d = probe3d;

  /* ── Matrix field: perspective lattice (hero canvas) ──── */
  /* A ground plane of grid points recedes toward a horizon. Humans (amber) stand as light
     beacons on fixed nodes. Agents (steel) travel the grid toward them, trailing context.
     Each arrival is a 协同事件: a ring ripples across the plane and an arc rises to the
     nearest neighbour. The pointer becomes a temporary human beacon. */
  function matrix(canvas, opts) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    opts = opts || {};
    var o = {
      half: 30, rows: 22, near: 3,
      agents: opts.agents || 16, humans: opts.humans || 8, span: opts.span || 10,
      trail: 11, horizon: opts.horizon || 0.42,
      readout: opts.readout || null, readoutAgents: opts.readoutAgents || null, readoutHumans: opts.readoutHumans || null
    };
    var host = canvas.parentElement;
    var W = 0, H = 0, f = 1, hz = 0, camH = 1, camX = 0, camTarget = 0;
    var humans = [], agents = [], pulses = [], links = [], cursor = null;
    var running = false, visible = true, raf = 0, last = 0, events = 0, colors = {};

    function readColors() { colors = { dot: token('--sm-matrix-dot'), human: token('--sm-human'), ai: token('--sm-accent') }; }
    function rnd(n) { return (Math.random() * n) | 0; }
    function zOf(r) { return o.near + r; }
    function P(x, y, z) { var s = f / z; return [W / 2 + (x - camX) * s, hz + (camH - y) * s, s]; }

    function layout() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      var dpr = Math.min(2, global.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var narrow = W < 640;
      f = W * (narrow ? 0.30 : 0.19);
      hz = H * (narrow ? Math.max(o.horizon, 0.5) : o.horizon);
      camH = (H - hz) * o.near / f * 1.04;
    }
    function seed() {
      humans = []; agents = []; pulses = []; links = [];
      var narrow = W < 640, span = narrow ? Math.round(o.span * 0.6) : o.span;
      var nH = narrow ? Math.max(4, o.humans - 3) : o.humans, tries = 0;
      while (humans.length < nH && tries++ < 800) {
        var c = -span + rnd(span * 2 + 1), r = 1 + rnd(o.rows - 6);
        if (humans.some(function (h) { return Math.abs(h.c - c) + Math.abs(h.r - r) < 5; })) continue;
        humans.push({ c: c, r: r, phase: Math.random() * 6.28, heat: 0 });
      }
      var nA = narrow ? Math.max(7, Math.round(o.agents * 0.6)) : o.agents;
      for (var i = 0; i < nA; i++) {
        var ac = -span + rnd(span * 2 + 1), ar = rnd(o.rows - 4);
        agents.push({ c: ac, r: ar, pc: ac, pr: ar, t: Math.random(), dur: 300 + Math.random() * 260, trail: [], target: rnd(humans.length), span: span });
      }
      if (o.readoutAgents) o.readoutAgents.textContent = pad(agents.length);
      if (o.readoutHumans) o.readoutHumans.textContent = pad(humans.length);
    }
    function targetOf(a) {
      if (a.target === -1) { if (cursor) return cursor; a.target = rnd(humans.length); }
      return humans[a.target];
    }
    function arrive(a, tg) {
      events++;
      tg.heat = 1;
      pulses.push({ x: tg.x != null ? tg.x : tg.c, z: tg.z != null ? tg.z : zOf(tg.r), t: 0 });
      if (tg !== cursor) {
        var best = null, bd = 1e9;
        humans.forEach(function (h) {
          if (h === tg) return;
          var d = Math.abs(h.c - tg.c) + Math.abs(h.r - tg.r);
          if (d < bd) { bd = d; best = h; }
        });
        if (best) links.push({ a: tg, b: best, t: 0 });
      }
      a.target = cursor && Math.random() < 0.5 ? -1 : rnd(humans.length);
      if (o.readout) o.readout.textContent = String(events).padStart(4, '0');
    }
    function advance(a) {
      a.trail.push([a.c, a.r]);
      if (a.trail.length > o.trail) a.trail.shift();
      var tg = targetOf(a);
      if (tg && a.c === tg.c && a.r === tg.r) { arrive(a, tg); tg = targetOf(a); }
      a.pc = a.c; a.pr = a.r;
      var moves = [], dc = tg ? Math.sign(tg.c - a.c) : 0, dr = tg ? Math.sign(tg.r - a.r) : 0;
      if ((dc || dr) && Math.random() < 0.78) { if (dc) moves.push([dc, 0]); if (dr) moves.push([0, dr]); }
      else moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      var m = moves[rnd(moves.length)];
      var lim = Math.max(a.span, cursor ? Math.abs(cursor.c) : 0);
      a.c = clamp(a.c + m[0], -lim, lim); a.r = clamp(a.r + m[1], 0, o.rows - 3);
      a.t = 0;
    }
    function ellipse(cx, cz, rad, y) {
      ctx.beginPath();
      for (var k = 0; k <= 40; k++) {
        var ang = k / 40 * 6.2832, z = cz + Math.sin(ang) * rad;
        if (z < 0.6) continue;
        var p = P(cx + Math.cos(ang) * rad, y || 0, z);
        if (k === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
    function beacon(x, z, h, now, dt) {
      h.heat = Math.max(0, h.heat - dt / 1400);
      var b = (Math.sin(now / 900 + h.phase) + 1) / 2, base = P(x, 0, z), s = base[2] / f * o.near;
      var top = P(x, 0.9 + b * 0.25 + h.heat * 0.9, z);
      var g = ctx.createLinearGradient(base[0], base[1], top[0], top[1]);
      ctx.globalAlpha = 0.55 + 0.45 * h.heat;
      g.addColorStop(0, colors.human); g.addColorStop(1, 'transparent');
      ctx.strokeStyle = g; ctx.lineWidth = 1.2 * s + 0.4;
      ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
      ctx.strokeStyle = colors.human; ctx.lineWidth = 1;
      ctx.globalAlpha = 0.28 + 0.4 * h.heat;
      ellipse(x, z, 0.32 + b * 0.08 + h.heat * 0.3, 0);
      ctx.globalAlpha = 1; ctx.fillStyle = colors.human;
      ctx.beginPath(); ctx.arc(base[0], base[1], Math.max(1.6, 3.4 * s), 0, 6.2832); ctx.fill();
    }
    function draw(now, dt) {
      ctx.clearRect(0, 0, W, H);
      var R = o.rows, cx = cursor ? cursor.x : 1e4, cz = cursor ? cursor.z : 1e4;
      // ground lattice, far to near
      ctx.fillStyle = colors.dot;
      for (var r = R - 1; r >= 0; r--) {
        var z = zOf(r), s = f / z, sy = hz + camH * s, fog = 1 - r / (R - 1);
        if (sy > H + 4) continue;
        var size = Math.max(0.9, 3.2 / z * 1.6);
        for (var c = -o.half; c <= o.half; c++) {
          var sx = W / 2 + (c - camX) * s;
          if (sx < -4 || sx > W + 4) continue;
          var a = 0.06 + 0.26 * fog;
          var d2 = (c - cx) * (c - cx) + (z - cz) * (z - cz);
          if (d2 < 10) a += 0.55 * (1 - d2 / 10);
          for (var k = 0; k < pulses.length; k++) {
            var p = pulses[k], band = Math.abs(Math.hypot(c - p.x, z - p.z) - p.t * 9);
            if (band < 0.9) a += 0.7 * (1 - band / 0.9) * (1 - p.t);
          }
          ctx.globalAlpha = Math.min(1, a);
          var sz = a > 0.4 ? size * 1.5 : size;
          ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        }
      }
      // pulse rings on the plane
      ctx.strokeStyle = colors.human; ctx.lineWidth = 1;
      pulses.forEach(function (p) { ctx.globalAlpha = 0.45 * (1 - p.t); ellipse(p.x, p.z, p.t * 9, 0); });
      // arcs rising between beacons
      links.forEach(function (l) {
        var x1 = l.a.c, z1 = zOf(l.a.r), x2 = l.b.c, z2 = zOf(l.b.r), dist = Math.hypot(x2 - x1, z2 - z1);
        var grow = Math.min(1, l.t / 0.35), fade = l.t < 0.5 ? 1 : 1 - (l.t - 0.5) / 0.5, hgt = 0.6 + dist * 0.28;
        ctx.globalAlpha = 0.75 * fade; ctx.lineWidth = 1.2; ctx.beginPath();
        for (var i = 0, N = 36; i <= N * grow; i++) {
          var t = i / N, q = P(x1 + (x2 - x1) * t, Math.sin(Math.PI * t) * hgt, z1 + (z2 - z1) * t);
          if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
        }
        ctx.stroke();
      });
      // agents with context trails
      ctx.lineCap = 'round';
      agents.forEach(function (a) {
        var e = ease.inOut(Math.min(1, a.t));
        var hx = a.pc + (a.c - a.pc) * e, hzv = zOf(a.pr + (a.r - a.pr) * e);
        var pts = a.trail.map(function (q) { return P(q[0], 0, zOf(q[1])); });
        var head = P(hx, 0, hzv); pts.push(head);
        ctx.strokeStyle = colors.ai;
        for (var i = 1; i < pts.length; i++) {
          ctx.globalAlpha = 0.8 * (i / pts.length);
          ctx.lineWidth = Math.max(0.8, pts[i][2] / f * o.near * 1.6);
          ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
        }
        var tg = targetOf(a);
        if (tg) {
          var tx = tg.x != null ? tg.x : tg.c, tz = tg.z != null ? tg.z : zOf(tg.r), d = Math.hypot(tx - hx, tz - hzv);
          if (d < 6) {
            var tp = P(tx, 0, tz);
            ctx.globalAlpha = 0.35 * (1 - d / 6); ctx.lineWidth = 1; ctx.setLineDash([2, 4]);
            ctx.beginPath(); ctx.moveTo(head[0], head[1]); ctx.lineTo(tp[0], tp[1]); ctx.stroke(); ctx.setLineDash([]);
          }
        }
        var hs = Math.max(2.4, head[2] / f * o.near * 5);
        ctx.fillStyle = colors.ai;
        ctx.globalAlpha = 0.18; ctx.fillRect(head[0] - hs * 1.6, head[1] - hs * 1.6, hs * 3.2, hs * 3.2);
        ctx.globalAlpha = 1; ctx.fillRect(head[0] - hs / 2, head[1] - hs / 2, hs, hs);
      });
      // beacons, far first
      humans.slice().sort(function (p, q) { return q.r - p.r; }).forEach(function (h) { beacon(h.c, zOf(h.r), h, now, dt); });
      if (cursor) beacon(cursor.x, cursor.z, cursor, now, dt);
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      var dt = Math.min(64, now - (last || now)); last = now;
      camX += ((Math.sin(now / 9000) * 1.4 + camTarget) - camX) * 0.04;
      agents.forEach(function (a) { a.t += dt / a.dur; if (a.t >= 1) advance(a); });
      pulses.forEach(function (p) { p.t += dt / 1800; }); pulses = pulses.filter(function (p) { return p.t < 1; });
      links.forEach(function (l) { l.t += dt / 3000; }); links = links.filter(function (l) { return l.t < 1; });
      draw(now, dt);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (running || SM.reduced || !visible || doc.hidden) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function still() {
      for (var n = 0; n < 40; n++) agents.forEach(advance);
      agents.forEach(function (a) { a.t = 1; });
      pulses = []; links = [];
      draw(0, 0);
    }
    function rebuild() { layout(); seed(); if (SM.reduced) still(); else if (!running) draw(performance.now(), 0); }

    readColors(); rebuild();
    if (SM.reduced) still(); else start();

    var rt = 0, lastW = W;
    if ('ResizeObserver' in global) new ResizeObserver(function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        var w = canvas.getBoundingClientRect().width;
        if (Math.abs(w - lastW) > 40) { lastW = w; rebuild(); } else { layout(); if (!running) draw(0, 0); }
      }, 160);
    }).observe(canvas);
    watchVisible(canvas, function (v) { visible = v; if (v) start(); else stop(); });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
    theme.on(function () { readColors(); if (!running) draw(0, 0); });
    mqReduce.addEventListener('change', function () { if (SM.reduced) { stop(); still(); } else start(); });

    host.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      camTarget = (x / W - 0.5) * 2.2;
      if (y < hz + 6) { leave(); return; }
      var z = camH * f / (y - hz), wx = (x - W / 2) * z / f + camX;
      if (z > zOf(o.rows - 2)) { leave(); return; }
      var c = Math.round(wx), rr = clamp(Math.round(z - o.near), 0, o.rows - 3);
      if (!cursor) {
        cursor = { c: c, r: rr, x: wx, z: z, heat: 0, phase: 0 };
        agents.slice().sort(function (p, q) {
          return (Math.abs(p.c - c) + Math.abs(p.r - rr)) - (Math.abs(q.c - c) + Math.abs(q.r - rr));
        }).slice(0, 5).forEach(function (a) { a.target = -1; });
      } else { cursor.c = c; cursor.r = rr; cursor.x = wx; cursor.z = z; }
    });
    function leave() {
      if (!cursor) return;
      cursor = null;
      agents.forEach(function (a) { if (a.target === -1) a.target = rnd(humans.length); });
    }
    host.addEventListener('pointerleave', function () { camTarget = 0; leave(); });

    return { start: start, stop: stop, rebuild: rebuild, get events() { return events; } };
  }
  SM.matrix = matrix;
  function matrixAuto(c) {
    if (!once(c, 'matrix')) return;
    var d = c.dataset, q = function (s) { return s ? doc.querySelector(s) : null; };
    c.__smMatrix = matrix(c, {
      agents: +d.smAgents || undefined, humans: +d.smHumans || undefined, span: +d.smSpan || undefined,
      horizon: +d.smHorizon || undefined,
      readout: q(d.smReadout), readoutAgents: q(d.smReadoutAgents), readoutHumans: q(d.smReadoutHumans)
    });
  }

  /* ── Init ──────────────────────────────────────────────── */
  var BINDINGS = [
    ['[data-sm-logo]', logo],
    ['.sm-btn', button],
    ['[data-sm-theme-toggle]', themeToggle],
    ['[data-sm-glass]', glass],
    ['[data-sm-nav]', nav],
    ['[data-sm-dock]', dock],
    ['[data-sm-progress]', progress],
    ['[data-sm-glyph]', glyph],
    ['[data-sm-marquee]', marquee],
    ['[data-sm-split]', split],
    ['[data-sm-stagger]', stagger],
    ['[data-sm-reveal]', reveal],
    ['[data-sm-parallax]', parallax],
    ['[data-sm-magnetic]', magnetic],
    ['[data-sm-spotlight]', spotlight],
    ['[data-sm-tilt]', tilt],
    ['[data-sm-count]', count],
    ['[data-sm-scramble]', scramble],
    ['[data-sm-copy], [data-sm-copy-target]', copyButton],
    ['[data-sm-toast]', toastTrigger],
    ['[data-sm-tabs]', tabs],
    ['[data-sm-stack]', stack],
    ['[data-sm-carousel]', carousel],
    ['[data-sm-filter]', filter],
    ['[data-sm-open]', dialogOpener],
    ['canvas[data-sm-art]', art],
    ['[data-sm-fit]', fit],
    ['[data-sm-play]', play],
    ['[data-sm-embed]', embed],
    ['canvas[data-sm-probe3d]', probe3d],
    ['canvas[data-sm-matrix]', matrixAuto]
  ];
  SM.init = function (scope) {
    scope = scope || doc;
    BINDINGS.forEach(function (b) {
      var list = $$(b[0], scope);
      if (scope !== doc && scope.matches && scope.matches(b[0])) list.unshift(scope);
      list.forEach(function (el) { try { b[1](el); } catch (e) { console.error('[SM]', b[0], e); } });
    });
  };

  global.SM = SM;
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { SM.init(); });
  else SM.init();
})(window);
