/**
 * [INPUT]: 依赖首页 Fab 容器、同源展示页与 studio 导航事件。
 * [OUTPUT]: 提供桌面在首屏加载完成后的空闲时段自动加载、手机按需互动、主题和离屏暂停。
 * Fab 在沙箱 iframe（独立进程）中运行，启动与渲染不阻塞官网主线程；消息以来源窗口识别。
 * [POS]: 官网与 Fab 的嵌入桥梁；失败时保留静帧入口。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
(() => {
  const mounted = new Map();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width:640px)');
  const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

  function sync(item) {
    const { host, frame, poster } = item;
    const currentTheme = theme();
    const source = poster.dataset[currentTheme];
    if (poster.getAttribute('src') !== source) poster.src = source;
    if (!item.started) return;
    // 沙箱 iframe 的 origin 为 null：消息只含主题与暂停标志，直接发往该窗口
    frame.contentWindow?.postMessage({
      simatrixTheme: currentTheme,
      simatrixPause: !host.isConnected || !item.visible || document.hidden || (reduced.matches && !item.manual),
    }, '*');
  }

  // ---------- 1.8 MB 的模拟器让位给首屏：页面 load 之后的空闲时段再加载 ----------
  const settled = new Promise(resolve => {
    const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(resolve, { timeout: 2500 }) : setTimeout(resolve, 1200));
    if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
  });
  function autoStart(item) { settled.then(() => { if (item.visible && !reduced.matches && !compact.matches) start(item); }); }

  function start(item) {
    if (item.started) return;
    item.started = true;
    const url = new URL(item.frame.dataset.fabSrc, location.href);
    url.searchParams.set('theme', theme());
    url.searchParams.set('tour', reduced.matches ? '0' : '1');
    item.frame.src = url.href;
    item.host.dataset.state = 'loading';
    const button=item.host.querySelector('[data-fab-start]');button.textContent='正在加载…';
    item.timer=setTimeout(()=>{if(item.host.dataset.state!=='live'){item.started=false;button.textContent='重试互动';}},15000);
  }

  function mount() {
    const host = document.querySelector('[data-fab-hero]');
    if (host && !mounted.has(host)) {
      const item = { host, frame: host.querySelector('iframe'), poster: host.querySelector('[data-fab-poster]'),
        visible: false, started: false, manual: false };
      mounted.set(host, item);
      host.querySelector('[data-fab-start]').addEventListener('click', () => { item.manual = true; start(item); sync(item); });
      item.frame.addEventListener('load', () => sync(item));
      new IntersectionObserver(entries => {
        item.visible = entries[0].isIntersecting;
        if (item.visible && !reduced.matches && !compact.matches) autoStart(item);
        sync(item);
      }, { threshold: 0.05 }).observe(host);
    }
    mounted.forEach(sync);
  }

  addEventListener('message', event => {
    if (event.data?.simatrixFabReady !== true) return;
    for (const item of mounted.values()) {
      if (event.source !== item.frame.contentWindow) continue;
      item.host.dataset.state = 'live';
      clearTimeout(item.timer);
      sync(item);
    }
  });
  new MutationObserver(() => mounted.forEach(sync))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('studio:visibility', mount);
  document.addEventListener('studio:navigate', mount);
  document.addEventListener('visibilitychange', () => mounted.forEach(sync));
  reduced.addEventListener('change', () => { mounted.forEach(item => {
    if (item.visible && !reduced.matches && !compact.matches) start(item);
    sync(item);
  }); });
  compact.addEventListener('change',()=>mounted.forEach(item=>{if(item.visible&&!reduced.matches&&!compact.matches)start(item);}));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
