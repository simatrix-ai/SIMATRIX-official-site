/**
 * [INPUT]: 依赖 glass.css 的 .lg 材质变量与页面中的悬浮控件（顶栏、手机底栏、图标按钮、分段控件、画面标签、对话框）。
 * [OUTPUT]: 提供物理折射透镜（Chromium）、按表面法线生成的镜面边缘光（全浏览器）、栏的自适应明暗、按压回弹与指尖光。
 * [POS]: 液态玻璃的唯一运行时；只作用于控件层，内容卡片是实体面。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 *
 * 参照 Apple Liquid Glass（WWDC25 “Meet Liquid Glass”）与 Liquid Glass Studio（iyinchao）的着色器模型：
 *   - 折射：边缘厚度 T 内，入射角 θi = asin((1 − d/T)²)，折射角 θt = asin(sin θi / n)，n = 1.45，
 *     位移 = tan(θi − θt) × D（D ≈ 0.75T，T ≤ 16px），向内取样；中心平直清晰（lensing），几乎不磨砂；
 *   - 色散：红/蓝通道位移 ±8%，边缘出现极淡的彩边；
 *   - 菲涅尔：贴边 3–4px 的一圈提亮；眩光：左上与右下两瓣（对侧 0.8 倍），沿边缘 6px 内衰减；
 *   - 按压时折射增强 35% 再弹回，像玻璃被按得更“厚”；
 *   - 可读性由 glass.css 的背景动态范围压缩与栏的明暗自适应保证。
 */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG = 'http://www.w3.org/2000/svg';

  // 与 glass.css 的 .lg 选择器保持一致：只有悬浮在内容之上的控件是玻璃。
  const GLASS = '.sm-glass, .sm-nav [data-sm-logo], .loop-center, .fw-stage';
  const brands = navigator.userAgentData?.brands?.map(b => b.brand).join(' ') || '';
  const refract = /Chromium|Google Chrome|Microsoft Edge|Opera/.test(brands) && CSS.supports('backdrop-filter', 'url(#a)');
  const MAX_AREA = 420000;

  // ---------- 1. 折射剖面：沿斜边 128 个采样，一次算好，所有尺寸共用 ----------
  const N_GLASS = 1.45, SAMPLES = 128;
  const PROFILE = (() => {
    const out = new Float32Array(SAMPLES); let max = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const t = (i + .5) / SAMPLES;                       // t = d / T：0 在外缘，1 在斜边结束
      const incident = Math.asin(Math.min(1, (1 - t) ** 2)), refracted = Math.asin(Math.sin(incident) / N_GLASS);
      out[i] = Math.tan(incident - refracted);
      max = Math.max(max, out[i]);
    }
    for (let i = 0; i < SAMPLES; i++) out[i] /= max;
    return { out, max };
  })();
  const sample = t => t >= 1 ? 0 : PROFILE.out[Math.min(SAMPLES - 1, Math.floor(t * SAMPLES))];

  // 圆角矩形的有符号距离与向内法线（像素中心坐标，原点在中心）。
  function field(px, py, hw, hh, r) {
    const qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), outside = Math.hypot(ox, oy);
    const dist = r - (outside + Math.min(Math.max(qx, qy), 0));
    let nx = 0, ny = 0;
    if (outside > 0) { nx = -Math.sign(px) * ox / outside; ny = -Math.sign(py) * oy / outside; }
    else if (qx > qy) nx = -Math.sign(px); else ny = -Math.sign(py);
    return { dist, nx, ny };
  }

  function paint(w, h, scale, fill) {
    const cw = Math.max(2, Math.round(w * scale)), ch = Math.max(2, Math.round(h * scale));
    const canvas = document.createElement('canvas'); canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(cw, ch);
    fill(image.data, cw, ch);
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL();
  }

  // 位移图：R/G = 128 + 127 × 向内法线 × 归一化位移。feDisplacementMap 按这个方向取样，边缘把内侧背景拉出来。
  const maps = new Map();
  function displacementMap(w, h, r, bezel) {
    const key = `d${w}x${h}r${r}b${bezel}`;
    if (maps.has(key)) return maps.get(key);
    const url = paint(w, h, 1, (d, cw, ch) => {
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const f = field(x + .5 - cw / 2, y + .5 - ch / 2, cw / 2, ch / 2, r);
        const m = f.dist < 0 ? 0 : sample(f.dist / bezel), i = (y * cw + x) * 4;
        d[i] = 128 + 127 * f.nx * m; d[i + 1] = 128 + 127 * f.ny * m; d[i + 2] = 128; d[i + 3] = 255;
      }
    });
    maps.set(key, url); return url;
  }

  // 边缘光：菲涅尔（一圈）+ 眩光（左上/右下两瓣）。距离以 CSS 像素计，与元素大小无关，按屏幕倍率绘制。
  const LIGHT = -Math.PI * .75;                        // 光从左上来（屏幕坐标 y 向下）
  const falloff = (d, k) => Math.min(1, Math.max(0, 1.2 - d * k) ** 5);
  function specularMap(w, h, r, bezel, dpr) {
    const key = `s${w}x${h}r${r}@${dpr}`;
    if (maps.has(key)) return maps.get(key);
    const url = paint(w, h, dpr, (d, cw, ch) => {
      const R = r * dpr;
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const f = field(x + .5 - cw / 2, y + .5 - ch / 2, cw / 2, ch / 2, R), i = (y * cw + x) * 4, px = f.dist / dpr;
        if (px < -.5 || px > 9) { d[i + 3] = 0; continue; }
        const theta = Math.atan2(-f.ny, -f.nx);          // 外法线方向
        const lobe = .5 + .5 * Math.cos(2 * (theta - LIGHT));
        const far = Math.cos(theta - LIGHT) < 0 ? .8 : 1;
        const glare = Math.min(1, Math.max(0, lobe * 1.2 * far * .92) ** 1.1) * falloff(px, .15);
        const fresnel = falloff(px, .19) * .24;
        const edge = px < 0 ? 1 + px * 2 : 1;            // 外缘半像素抗锯齿
        const a = (1 - (1 - glare) * (1 - fresnel)) * edge;
        d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(255, a * 255);
      }
    });
    maps.set(key, url); return url;
  }

  // ---------- 2. 每个玻璃元素一个 SVG 滤镜；尺寸变化时重算 ----------
  function node(name, attrs = {}) {
    const element = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) element.setAttribute(k, v);
    return element;
  }
  let defs, serial = 0;
  function ensureDefs() {
    if (defs) return defs;
    const svg = node('svg', { 'aria-hidden': 'true', width: 0, height: 0, 'color-interpolation-filters': 'sRGB' });
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    defs = node('defs'); svg.append(defs); document.body.append(svg);
    return defs;
  }
  const CHANNEL = { r: '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', g: '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', b: '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0' };
  const DISPERSION = { r: 1.08, g: 1, b: .92 };      // 三通道位移差 ±8%：边缘极淡的彩边

  function buildFilter(element) {
    const id = `lg-${++serial}`, disperse = true;
    const filter = node('filter', { id, x: 0, y: 0, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    const image = node('feImage', { result: 'map', preserveAspectRatio: 'none' });
    filter.append(image);
    const shifts = {};
    if (disperse) {
      for (const c of ['r', 'g', 'b']) {
        shifts[c] = node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', result: `d${c}` });
        filter.append(shifts[c], node('feColorMatrix', { in: `d${c}`, type: 'matrix', values: CHANNEL[c], result: c }));
      }
      filter.append(node('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }), node('feBlend', { in: 'rg', in2: 'b', mode: 'screen' }));
    } else {
      shifts.g = node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G' });
      filter.append(shifts.g);
    }
    ensureDefs().append(filter);
    element.style.setProperty('--lg-lens', `url(#${id})`);
    return { filter, image, shifts, key: '' };
  }

  const entries = new WeakMap();
  function shape(element) {
    const w = Math.round(element.offsetWidth), h = Math.round(element.offsetHeight);
    if (w < 8 || h < 8) return;
    const style = getComputedStyle(element);
    const r = Math.round(Math.min(parseFloat(style.borderTopLeftRadius) || 0, h / 2, w / 2));
    const sheet = element.matches('dialog');
    // 折射只在边缘一圈（约三分之一半高，上限 16px），中心保持清晰；斜边过宽会把整块变成“金属球”。
    const bezel = Math.round(sheet ? Math.min(24, Math.max(16, r * .6)) : Math.max(8, Math.min(h * .3, 16)));
    const dpr = Math.min(2, devicePixelRatio || 1);
    const key = `${w}x${h}r${r}b${bezel}@${dpr}`;
    let entry = entries.get(element);
    if (!entry) { entry = { key: '' }; entries.set(element, entry); }
    if (entry.key === key) return;
    entry.key = key;
    element.style.setProperty('--lg-spec-img', `url("${specularMap(w, h, r, bezel, dpr)}")`);
    element.dataset.lgSpec = '';
    if (!refract || w * h > MAX_AREA) return;
    if (!entry.filter) Object.assign(entry, buildFilter(element));
    for (const target of [entry.filter, entry.image]) { target.setAttribute('width', w); target.setAttribute('height', h); }
    entry.image.setAttribute('href', displacementMap(w, h, r, bezel));
    // 外缘位移 D ≈ 0.75 × 斜边宽（栏约 12px）；feDisplacementMap 的偏移是 scale × (通道 − 0.5)，所以 scale = 2D。
    entry.strength = 2 * bezel * (sheet ? .6 : .75);
    setStrength(entry, 1);
    element.classList.add('lg-lensed');
  }

  function setStrength(entry, k) {
    entry.k = k;
    for (const c of Object.keys(entry.shifts)) entry.shifts[c].setAttribute('scale', (entry.strength * k * (DISPERSION[c] || 1)).toFixed(2));
  }
  // 按压时折射增强、松开弹回（弹簧近似：过冲后回落）。只改 scale 属性，不重算位移图。
  function flex(element, target) {
    const entry = entries.get(element); if (!entry?.shifts || reduce.matches) return;
    cancelAnimationFrame(entry.anim);
    const from = entry.k ?? 1, start = performance.now(), dur = target > 1 ? 180 : 520;
    const step = now => {
      const t = Math.min(1, (now - start) / dur);
      const e = target > 1 ? 1 - (1 - t) ** 3 : 1 - Math.cos(t * Math.PI * 2.2) * Math.exp(-t * 5.5) * (1 - t);
      setStrength(entry, from + (target - from) * e);
      if (t < 1) entry.anim = requestAnimationFrame(step);
    };
    entry.anim = requestAnimationFrame(step);
  }

  const sizes = new ResizeObserver(list => list.forEach(e => shape(e.target)));
  const watched = new WeakSet();
  function scan() {
    if (refract) root.classList.add('lg-refract');
    document.querySelectorAll(GLASS).forEach(element => {
      if (watched.has(element)) return;
      watched.add(element); sizes.observe(element); shape(element);
    });
  }
  // 屏幕倍率变化（拖到另一块屏）时高光按新倍率重画。
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener?.('change', () => document.querySelectorAll(GLASS).forEach(shape), { once: true });

  // ---------- 3. 按压：玻璃被按住时略放大、从指尖亮起，松开后弹簧回弹 ----------
  const PRESS = '.sm-glass:not(dialog), .sm-nav [data-sm-logo], .sm-btn--primary, .lg-pillar, .project-tile';
  function mountPress() {
    let held = null;
    const release = () => { if (held) { held.classList.remove('lg-pressed'); flex(held, 1); } held = null; };
    document.addEventListener('pointerdown', event => {
      if (event.button > 0) return;
      const target = event.target.closest?.(PRESS);
      if (!target || target.matches('dialog *')) return;
      release();
      const r = target.getBoundingClientRect();
      target.style.setProperty('--lg-px', `${((event.clientX - r.left) / Math.max(1, r.width) * 100).toFixed(1)}%`);
      target.style.setProperty('--lg-py', `${((event.clientY - r.top) / Math.max(1, r.height) * 100).toFixed(1)}%`);
      if (!reduce.matches) target.classList.add('lg-pressed');
      flex(target, 1.35);
      held = target;
    }, { passive: true });
    for (const type of ['pointerup', 'pointercancel', 'dragstart']) document.addEventListener(type, release, { passive: true });
    document.addEventListener('pointerleave', release);
  }

  // ---------- 4. 自适应明暗：栏下面是亮画面就换成浅色玻璃+深色字，反之亦然（iOS 小控件的做法） ----------
  // 不读屏幕像素：按命中元素估亮度——图片/视频封面取对应位置的缩略亮度，iframe 用同框静帧，其余取最近的不透明底色。
  const TONED = '.sm-nav__links, .sm-dock, .sm-nav .sm-btn--glass';
  const thumbs = new WeakMap();
  function thumb(img) {
    if (thumbs.has(img)) return thumbs.get(img);
    if (!img.complete || !img.naturalWidth) { img.addEventListener('load', () => tone.schedule(), { once: true }); return null; }
    try {
      const c = document.createElement('canvas'); c.width = 16; c.height = 16;
      const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, 16, 16);
      const data = ctx.getImageData(0, 0, 16, 16).data; thumbs.set(img, data); return data;
    } catch { thumbs.set(img, null); return null; }
  }
  const luma = (r, g, b) => (.2126 * r + .7152 * g + .0722 * b) / 255;
  function colorLuma(value) {
    const m = value.match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] < .5)) return null;
    return luma(+m[0], +m[1], +m[2]);
  }
  const pageLuma = () => colorLuma(getComputedStyle(document.body).backgroundColor) ?? (root.dataset.theme === 'light' ? .94 : .07);
  function imageLuma(img, x, y, r = img.getBoundingClientRect()) {
    const data = thumb(img); if (!data) return null;
    const u = Math.min(15, Math.max(0, Math.floor((x - r.left) / r.width * 16))), v = Math.min(15, Math.max(0, Math.floor((y - r.top) / r.height * 16)));
    const i = (v * 16 + u) * 4, a = data[i + 3] / 255;
    return a * luma(data[i], data[i + 1], data[i + 2]) + (1 - a) * pageLuma();
  }
  function lumaAt(x, y, self) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (self.contains(el) || el.closest('.sm-nav, .sm-dock, .pixel-ocean, dialog')) continue;
      // 撑满卡片的链接伪元素会被命中，但它本身是透明的：点不在元素自身盒子里就跳过。
      const box = el.getBoundingClientRect(); if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
      if (el.tagName === 'IMG') { const l = imageLuma(el, x, y); if (l !== null) return l; continue; }
      if (el.tagName === 'VIDEO' && el.poster) { el._lgPoster ||= Object.assign(new Image(), { src: el.poster }); const l = imageLuma(el._lgPoster, x, y, el.getBoundingClientRect()); if (l !== null) return l; continue; }
      if (el.tagName === 'IFRAME') { const still = el.parentElement?.querySelector('img'); const l = still && imageLuma(still, x, y); if (l != null) return l; continue; }
      for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
        const l = colorLuma(getComputedStyle(node).backgroundColor); if (l !== null) return l;
      }
    }
    return pageLuma();
  }
  const tone = (() => {
    let frame = 0, last = 0;
    function run() {
      frame = 0; last = performance.now();
      document.querySelectorAll(TONED).forEach(el => {
        const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
        let sum = 0, n = 0;
        for (const f of [.12, .3, .5, .7, .88]) for (const g of [.3, .7]) { sum += lumaAt(r.left + r.width * f, r.top + r.height * g, el); n++; }
        const avg = sum / n, now = el.dataset.lgTone || (root.dataset.theme === 'light' ? 'light' : 'dark');
        // 迟滞：0.42–0.58 之间保持原样，避免在中间亮度上来回闪。
        const next = avg > .58 ? 'light' : avg < .42 ? 'dark' : now;
        if (next !== el.dataset.lgTone) el.dataset.lgTone = next;
      });
    }
    function schedule() {
      if (frame) return;
      const wait = Math.max(0, 120 - (performance.now() - last));
      frame = setTimeout(() => requestAnimationFrame(run), wait);
    }
    return { schedule, run };
  })();

  function boot() {
    scan(); mountPress();
    document.addEventListener('studio:navigate', () => requestAnimationFrame(() => { scan(); tone.schedule(); }));
    document.addEventListener('studio:visibility', () => requestAnimationFrame(scan));
    addEventListener('scroll', tone.schedule, { passive: true });
    addEventListener('resize', tone.schedule, { passive: true });
    addEventListener('load', tone.schedule);
    new MutationObserver(() => { document.querySelectorAll(TONED).forEach(el => delete el.dataset.lgTone); tone.schedule(); })
      .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    addEventListener('message', event => { if (event.data?.simatrixFabReady) tone.schedule(); });
    tone.schedule();
  }
  window.SiMatrixGlass = { scan, refract };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
