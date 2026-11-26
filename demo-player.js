/**
 * [INPUT]: 依赖演示目录生成的 video、iframe 与分镜标记。
 * [OUTPUT]: 按需读取媒体头，提供分镜、重播、放大及互动加载。
 * [POS]: 案例演示的轻量播放层；沿用现有 dialog 和导航事件。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
(() => {
  const mounted = new WeakSet(), active = new Set();
  const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  function sync(item) {
    const open = item.dialog?.open && item.host.isConnected && !document.hidden;
    if(open&&item.video&&!item.prepared){item.prepared=true;item.video.preload='metadata';if(item.video.readyState===0)item.video.load();}
    if (!open) item.video?.pause();
    item.frame?.contentWindow?.postMessage({ simatrixTheme:theme(), simatrixPause:!open }, location.origin);
  }
  function mount() {
    document.querySelectorAll('[data-project-demo]').forEach(host => {
      if (mounted.has(host)) return;
      mounted.add(host);
      const item = { host, dialog:host.closest('dialog'), video:host.querySelector('video'), frame:host.querySelector('iframe') };
      active.add(item);
      const { video, frame, dialog } = item;
      const seek = (time, play=false) => {
        const apply = () => { video.currentTime = Math.min(time, Math.max(0, video.duration-.04)); play ? video.play().catch(()=>{}) : video.pause(); };
        if (video.readyState >= 1) apply();
        else { video.addEventListener('loadedmetadata', apply, { once:true }); video.load(); }
      };
      host.querySelectorAll('[data-demo-seek]').forEach(button => button.addEventListener('click', () => {
        seek(Number(button.dataset.demoSeek));
        host.querySelectorAll('[data-demo-seek]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      }));
      host.querySelector('[data-demo-toggle]')?.addEventListener('click', () => video.paused ? video.play().catch(()=>{}) : video.pause());
      if (video) for (const event of ['play','pause','ended']) video.addEventListener(event, () => {
        host.querySelector('[data-demo-toggle]').textContent = video.paused ? '播放演示' : '暂停演示';
      });
      host.querySelector('[data-demo-load]')?.addEventListener('click', () => {
        const url = new URL(frame.dataset.demoSrc, location.href); url.searchParams.set('theme', theme());
        frame.src = url.href; frame.hidden = false; host.dataset.loaded = 'true';
      });
      frame?.addEventListener('load', () => sync(item));
      host.querySelector('[data-demo-restart]')?.addEventListener('click', () => {
        if (video) seek(0,true);
        else if (frame.getAttribute('src')) frame.contentWindow?.postMessage({ simatrixRestart:true }, location.origin);
      });
      host.querySelector('[data-demo-fullscreen]')?.addEventListener('click', () => {
        host.requestFullscreen?.().catch(()=>{});
      });
      dialog?.addEventListener('close', () => sync(item));
      if (dialog) new MutationObserver(() => sync(item)).observe(dialog, { attributes:true, attributeFilter:['open'] });
    });
    active.forEach(sync);
  }
  new MutationObserver(() => active.forEach(sync)).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.data?.simatrixFabReady !== true) return;
    for (const item of active) if (event.source === item.frame?.contentWindow) sync(item);
  });
  document.addEventListener('studio:visibility', mount);
  document.addEventListener('studio:navigate', mount);
  document.addEventListener('visibilitychange', () => active.forEach(sync));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
