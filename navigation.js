/**
 * [INPUT]: 依赖页面标记、浏览器接口与既有设计系统。
 * [OUTPUT]: 提供沉浸版六页之间的导航与缓存切换（首页 immersive）；站点根的轻量版走整页跳转。
 * [POS]: 交接模板的交互模块；公开内容由生成器注入。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';

// Keep the glass navigation alive; only the page content changes.
(() => {
  const names=new Set(['immersive','work','lab','about','careers','contact']);
  const records=new Map(),pending=new Map(),warmed=new Set();
  const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const runtimeVersion=document.querySelector('script[src*="navigation.js"]')?.getAttribute('src');
  const connection=navigator.connection;
  const economize=()=>connection?.saveData||/^(slow-)?2g$/.test(connection?.effectiveType||'');
  let current=key(location.href),sequence=0,scenePromise;
  function key(href){
    const url=new URL(href,location.href);
    if(url.origin!==location.origin)return null;
    // 站点根 / 是轻量版，不归本路由接管：空路径不在 names 里，走整页跳转。
    const path=url.pathname.replace(/^\/+|\/+$/g,'').replace(/\.html$/,'');
    return names.has(path)?path:null;
  }
  function record(doc,url,initialized=false){
    const main=doc.querySelector('main#main');
    if(!main||!names.has(doc.body.dataset.page))throw new Error('Unexpected page');
    return {main,title:doc.title,page:doc.body.dataset.page,bodyClass:doc.body.className,
      band:doc.querySelector('.contact-band'),action:doc.querySelector('.contact-trigger'),
      float:doc.querySelector('.contact-float'),scene:doc.querySelector('script[src*="scene3d.js"]')?.getAttribute('src'),
      initialized,triggers:[],url,scrollY:0};
  }
  records.set(current,record(document,location.href,true));
  root.dataset.navigationMode='persistent';root.dataset.navigationCount='0';
  root.dataset.navigationState='idle';root.dataset.prefetchedPages='0';
  const count=()=>root.dataset.prefetchedPages=String(records.size-1);
  function warm(page){
    const sources=[...page.main.querySelectorAll('img[src],video[poster]')]
      .map(e=>e.getAttribute(e.tagName==='VIDEO'?'poster':'src')).filter(Boolean);
    if(page.scene&&!economize())sources.push('assets/engineering-sheet-v1.webp');
    for(const source of sources.slice(0,8)){
      const url=new URL(source,page.url).href;if(warmed.has(url))continue;warmed.add(url);
      const image=new Image();image.decoding='async';image.src=url;image.decode?.().catch(()=>{});
    }
    if(page.scene&&!economize()){
      for(const source of [page.scene,'vendor/three.module.js']){
        const url=new URL(source,page.url).href;if(warmed.has(url))continue;warmed.add(url);
        const link=document.createElement('link');link.rel='modulepreload';link.href=url;document.head.append(link);
      }
    }
  }
  function load(name){
    if(records.has(name))return Promise.resolve(records.get(name));
    if(pending.has(name))return pending.get(name);
    // Cloudflare Pages 把 *.html 308 到无后缀地址：线上直接请求无后缀地址，省一次往返；本地预览仍用 .html。
    const local=/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
    const url=new URL(local?`${name}.html`:`/${name}`,location.origin+'/');
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
    const promise=fetch(url,{credentials:'same-origin',signal:controller.signal,priority:'low'})
      .then(response=>{if(!response.ok)throw new Error('Page unavailable');return response.text();})
      .then(html=>{
        const parsed=new DOMParser().parseFromString(html,'text/html'),page=record(parsed,url.href);
        if(page.page!==name)throw new Error('Unexpected route');
        const version=parsed.querySelector('script[src*="navigation.js"]')?.getAttribute('src');
        if(version!==runtimeVersion)throw new Error('New release requires full navigation');
        records.set(name,page);count();return page;
      }).finally(()=>{clearTimeout(timeout);pending.delete(name);});
    pending.set(name,promise);return promise;
  }
  function announce(url){document.dispatchEvent(new CustomEvent('studio:navigate',{detail:{url:new URL(url,location.href)}}));}
  function restore(page,url,scroll){
    dispatchEvent(new HashChangeEvent('hashchange'));
    window.restoreRefinement?.();
    const hash=new URL(url).hash;
    const anchor=hash?document.getElementById(decodeURIComponent(hash.slice(1))):null;
    window.scrollTo({top:scroll??0,left:0,behavior:'instant'});
    if(anchor&&anchor.getAttribute('role')!=='tabpanel'&&scroll===undefined)anchor.scrollIntoView({behavior:'instant'});
    page.main.setAttribute('tabindex','-1');page.main.focus({preventScroll:true});
    document.dispatchEvent(new CustomEvent('studio:visibility'));
    requestAnimationFrame(()=>{page.triggers.forEach(t=>t.enable(false));window.ScrollTrigger?.refresh();});
  }
  async function navigate(href,{pop=false,scroll}={}){
    const url=new URL(href,location.href),name=key(url);
    if(!name){location.assign(url.href);return;}
    const id=++sequence,started=performance.now();
    const old=records.get(current);
    if(window.gsap)gsap.set(old.main,{opacity:1,y:0});
    if(name===current){
      if(!pop&&url.href!==location.href)history.pushState({smRoute:name},'',url.href);
      announce(url);restore(old,url.href,scroll);root.dataset.navigationState='idle';return;
    }
    const cacheHit=records.has(name);root.dataset.navigationState='loading';announce(url);
    try{
      const page=await load(name);if(id!==sequence)return;
      // Never fade the current content until the destination HTML is ready.
      if(!reduce.matches&&window.gsap){
        gsap.to(old.main,{opacity:0,y:-6,duration:.12,overwrite:true,ease:'power1.in'});
        await new Promise(resolve=>setTimeout(resolve,125));
      }
      if(id!==sequence)return;
      old.scrollY=window.scrollY;
      if(!pop)history.replaceState({...history.state,smRoute:current,smScrollY:old.scrollY},'',location.href);
      old.triggers=window.ScrollTrigger?.getAll().filter(t=>t.trigger&&old.main.contains(t.trigger))||[];
      old.triggers.forEach(t=>t.disable(false));
      old.main.querySelectorAll('video').forEach(video=>video.pause());
      old.main.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
      document.getElementById('contact-drawer')?.close();
      old.main.replaceWith(page.main);
      document.querySelector('.contact-band')?.remove();if(page.band)page.main.after(page.band);
      document.querySelector('.contact-trigger')?.replaceWith(page.action);
      document.querySelector('.contact-float')?.replaceWith(page.float);
      document.body.className=page.bodyClass;document.body.dataset.page=page.page;document.title=page.title;
      current=name;
      if(!pop)history.pushState({smRoute:name,smScrollY:0},'',url.href);
      for(const scope of [page.main,page.band,page.action,page.float])if(scope)window.SM?.init(scope);
      if(!page.initialized){window.bootStudio({pageOnly:true});page.initialized=true;}
      window.startRefinement?.();
      if(page.scene&&!scenePromise)scenePromise=import(new URL(page.scene,location.href).href).catch(()=>{scenePromise=null;});
      if(window.gsap){
        gsap.set(page.main,{opacity:1,y:0});
        if(!reduce.matches)gsap.fromTo(page.main,{opacity:.3,y:10},{opacity:1,y:0,duration:.32,ease:'power2.out',clearProps:'opacity,transform'});
      }
      restore(page,url.href,scroll);announce(url);
      root.dataset.navigationState='idle';root.dataset.navigationCache=cacheHit?'hit':'miss';
      root.dataset.navigationCount=String(Number(root.dataset.navigationCount)+1);
      root.dataset.navigationMs=String(Math.round(performance.now()-started));
    }catch(error){
      if(id!==sequence)return;
      root.dataset.navigationState='fallback';location.assign(url.href);
    }
  }
  window.SiMatrixRouter={navigate,isRoute:href=>Boolean(key(href))};
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target||link.hasAttribute('download'))return;
    if(!key(link.href))return;
    // Native same-page section anchors keep their normal scrolling behavior.
    if(link.getAttribute('href').startsWith('#'))return;
    event.preventDefault();navigate(link.href);
  });
  // 后台只预取页面 HTML；图片等到用户指向链接时再预热，首屏带宽留给当前页。
  const intent=event=>{const link=event.target.closest('a[href]'),name=link&&key(link.href);if(name&&name!==current)load(name).then(warm).catch(()=>{});};
  document.addEventListener('pointerover',intent,{passive:true});document.addEventListener('focusin',intent);
  document.addEventListener('touchstart',intent,{passive:true});
  addEventListener('popstate',event=>navigate(location.href,{pop:true,scroll:event.state?.smScrollY}));
  if('scrollRestoration'in history)history.scrollRestoration='manual';
  history.replaceState({...history.state,smRoute:current,smScrollY:scrollY},'',location.href);
  const preload=async()=>{
    if(economize())return;
    const queue=[...names].filter(name=>name!==current);
    const worker=async()=>{while(queue.length){const name=queue.shift();try{await load(name);}catch{}}};
    await Promise.all([worker(),worker()]);
  };
  // 首屏（含 Fab 模拟器）先拿满带宽：load 之后再等 Fab 就绪或 6 秒，然后在空闲时预取其它页面。
  const settled=new Promise(resolve=>{if(document.readyState==='complete')resolve();else addEventListener('load',resolve,{once:true});})
    .then(()=>new Promise(resolve=>{
      const fab=document.querySelector('[data-fab-hero]');if(!fab||fab.dataset.state==='live')return resolve();
      const done=()=>{clearTimeout(timer);removeEventListener('message',onMessage);resolve();};
      const onMessage=event=>{if(event.data?.simatrixFabReady===true)done();};
      const timer=setTimeout(done,6000);addEventListener('message',onMessage);
    }));
  settled.then(()=>{if('requestIdleCallback'in window)requestIdleCallback(preload,{timeout:2000});else setTimeout(preload,400);});
})();
