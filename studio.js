/**
 * [INPUT]: 依赖页面标记、浏览器接口与既有设计系统。
 * [OUTPUT]: 提供站点交互、作品轮播和可见演示播放。
 * [POS]: 统一协调视频与互动页；手机手动切页，媒体独立播放。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';

function bootStudio({pageOnly=false}={}) {
  const gs = window.gsap;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  if (gs && window.ScrollTrigger) gs.registerPlugin(ScrollTrigger);

  if(!pageOnly){
  // 玻璃按钮与主按钮的按压回弹由 liquid-glass.js 驱动（外扩 + 指尖光），这里只处理其余按钮。
  document.addEventListener('pointerdown',event=>{
    const button=event.target.closest('.sm-btn:not(.sm-glass):not(.sm-btn--primary)');
    if(button&&gs&&!reduce.matches)gs.to(button,{scale:.96,duration:.15,ease:'power2.out',overwrite:true});
  },{passive:true});
  for(const type of ['pointerup','pointercancel','pointerout'])document.addEventListener(type,event=>{
    const button=event.target.closest('.sm-btn:not(.sm-glass):not(.sm-btn--primary)');
    if(button&&gs&&!reduce.matches)gs.to(button,{scale:1,duration:.65,ease:'elastic.out(1,.6)',overwrite:true});
  },{passive:true});
  }

  function liquid(host,selected) {
    const lens=document.createElement('span');lens.className='liquid-lens';lens.setAttribute('aria-hidden','true');host.prepend(lens);
    let timeline,pressedTarget,lastRelease=-1000;
    lens.dataset.state='idle';
    function geometry(target){
      const hr=host.getBoundingClientRect(),r=target.getBoundingClientRect();
      return {x:r.left-hr.left+host.scrollLeft,y:r.top-hr.top,width:r.width,height:r.height,scaleY:1};
    }
    function idle(){lens.dataset.state='idle';}
    function move(target,instant=false,interacting=true){
      if(!target)return;
      const shape=geometry(target),{x,y,width:w,height:h}=shape;
      if(!gs){lens.style.transform=`translate(${x}px,${y}px)`;lens.style.width=`${w}px`;lens.style.height=`${h}px`;idle();return;}
      timeline?.kill();
      gs.killTweensOf(lens);
      if(instant||reduce.matches){gs.set(lens,shape);idle();return;}
      lens.dataset.state='settling';
      timeline=gs.timeline({onComplete:idle});
      if(interacting&&performance.now()-lastRelease>300){
        timeline.to(lens,{x:x-8,y:y-9,width:w+16,height:h+18,scaleY:.97,duration:.15,ease:'power2.out'});
      }
      timeline.to(lens,{...shape,duration:.56,ease:'elastic.out(1,.65)'});
    }
    function press(event){
      if(event.button!==undefined&&event.button!==0)return;
      const target=event.target.closest('a,button');if(!target||!host.contains(target))return;
      pressedTarget=target;timeline?.kill();
      const shape=geometry(target);lens.dataset.state='pressed';
      if(!gs||reduce.matches)return;
      gs.to(lens,{x:shape.x-10,y:shape.y-11,width:shape.width+20,height:shape.height+22,scaleY:1,duration:.18,ease:'power2.out',overwrite:true});
    }
    function release(cancel=false){
      if(!pressedTarget)return;
      const target=cancel?selected():pressedTarget;pressedTarget=null;lastRelease=performance.now();move(target,false,false);
    }
    host.addEventListener('pointerdown',press,{passive:true});
    addEventListener('pointerup',event=>release(!host.contains(event.target)),{passive:true});
    addEventListener('pointercancel',()=>release(true),{passive:true});
    host.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')release(true);},{passive:true});
    addEventListener('blur',()=>release(true));
    host.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter')press(event);});
    host.addEventListener('keyup',event=>{if(event.key===' '||event.key==='Enter')release();});
    const measure=()=>move(selected(),true);
    requestAnimationFrame(measure);document.fonts?.ready.then(measure);
    new ResizeObserver(measure).observe(host);
    host.addEventListener('scroll',measure,{passive:true});
    return {move,measure};
  }

  for(const list of document.querySelectorAll('[data-tabs]')){
    const tabs=[...list.querySelectorAll('[role=tab]')];let current=tabs[0];
    const lens=liquid(list,()=>current);
    function select(tab,focus=false,write=false,initial=false){
      if(!tab)return;current=tab;
      tabs.forEach(item=>{
        const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;
        const panel=document.getElementById(item.getAttribute('aria-controls'));panel.hidden=!active;
        if(active&&gs&&!reduce.matches&&!initial)gs.fromTo(panel,{opacity:.4,y:14},{opacity:1,y:0,duration:.55,ease:'power3.out',clearProps:'opacity,transform'});
        if(!active)panel.querySelectorAll('video').forEach(video=>video.pause());
      });
      lens.move(tab,initial);if(focus)tab.focus();
      if(write)history.replaceState(null,'',`#${tab.dataset.tab}`);
      document.dispatchEvent(new CustomEvent('studio:visibility'));
    }
    tabs.forEach((tab,i)=>{
      tab.addEventListener('click',()=>select(tab,false,true));
      tab.addEventListener('keydown',event=>{
        const idx={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
        if(idx===undefined)return;event.preventDefault();select(tabs[idx],true,true);
      });
    });
    const restore=()=>{if(list.isConnected)select(tabs.find(t=>t.dataset.tab===location.hash.slice(1))||tabs[0],false,false,true);};
    restore();addEventListener('hashchange',restore);
  }

  for(const list of document.querySelectorAll('[data-filters]')){
    const buttons=[...list.querySelectorAll('[role=tab]')];let current=buttons[0];const lens=liquid(list,()=>current);
    const gallery=document.getElementById('project-gallery');
    const select=(button,focus=false)=>{
      current=button;buttons.forEach(b=>{b.setAttribute('aria-selected',String(b===button));b.tabIndex=b===button?0:-1;});
      gallery.setAttribute('aria-labelledby',button.id);lens.move(button);
      const visible=[];gallery.querySelectorAll('[data-category]').forEach(card=>{card.hidden=button.dataset.filter!=='all'&&card.dataset.category!==button.dataset.filter;if(!card.hidden)visible.push(card);});
      if(gs&&!reduce.matches)gs.fromTo(visible,{opacity:.4,y:16},{opacity:1,y:0,duration:.5,stagger:.055,ease:'power3.out',clearProps:'opacity,transform'});
      if(focus)button.focus();document.dispatchEvent(new CustomEvent('studio:visibility'));
    };
    buttons.forEach((button,i)=>{
      button.addEventListener('click',()=>select(button));
      button.addEventListener('keydown',event=>{const idx={ArrowRight:(i+1)%buttons.length,ArrowLeft:(i+buttons.length-1)%buttons.length,Home:0,End:buttons.length-1}[event.key];if(idx===undefined)return;event.preventDefault();select(buttons[idx],true);});
    });
  }

  if(!pageOnly){
  for(const nav of document.querySelectorAll('[data-liquid-nav]')){
    const links=[...nav.querySelectorAll('a')];const selected=()=>links.find(link=>link.hasAttribute('aria-current'));
    const lens=liquid(nav,selected);
    if(fine.matches){links.forEach(link=>link.addEventListener('pointerenter',()=>lens.move(link,false,false)));nav.addEventListener('pointerleave',()=>lens.move(selected(),false,false));}
    const normalize=href=>{const url=new URL(href,location.href);return url.pathname.replace(/\.html$/,'').replace(/\/index$/,'/').replace(/\/$/,'')||'/';};
    document.addEventListener('studio:navigate',event=>{
      links.forEach(link=>{if(normalize(link.href)===normalize(event.detail.url.href))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
      lens.move(selected());
    });
    links.forEach(link=>link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
      if(window.SiMatrixRouter){event.preventDefault();lens.move(link);SiMatrixRouter.navigate(link.href);}
    }));
  }

  const contact=document.getElementById('contact-drawer');
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-contact]');if(!button)return;
    if(!contact.open)contact.showModal();
    if(gs&&!reduce.matches)gs.fromTo(contact,{opacity:0,y:22,scale:.98},{opacity:1,y:0,scale:1,duration:.48,ease:'power3.out',clearProps:'opacity,transform'});
  });
  contact.querySelector('[data-close-contact]').addEventListener('click',()=>contact.close());
  contact.addEventListener('click',event=>{if(event.target!==contact)return;const r=contact.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)contact.close();});
  }

  for(const host of document.querySelectorAll('[data-cap-demo]')){
    const readings=JSON.parse(host.querySelector('[data-cap-readings]').textContent);
    const buttons=[...host.querySelectorAll('[data-cap-layer]')];
    buttons.forEach(button=>button.addEventListener('click',()=>{
      const key=button.dataset.capLayer;host.dataset.focus=key;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      host.querySelector('[data-cap-readout]').textContent=readings[key];
      const zone=host.querySelector('[data-zone="'+key+'"]');
      if(zone&&gs&&!reduce.matches)gs.fromTo(zone,{opacity:.4},{opacity:1,duration:.35,ease:'power2.out',clearProps:'opacity'});
    }));
  }

  const knowledge={
    materials:{title:'薄膜与材料',body:'不同材料具有不同的反应路径。认识薄膜、衬底与停止层，是理解选择性和工艺边界的起点。',question:'为什么相同条件下，不同材料的刻蚀表现不同？',next:'mask'},
    mask:{title:'图形与掩膜',body:'掩膜把希望保留的区域保护起来，将图形传递到下方材料。掩膜本身也可能被消耗，因此选择性很重要。',question:'图形如何从掩膜转移到下方薄膜？',next:'plasma'},
    plasma:{title:'等离子体',body:'低压气体受到能量激发后，产生离子和活性粒子。它们共同参与表面作用，为刻蚀过程提供条件。',question:'离子与活性粒子，分别怎样参与刻蚀？',next:'ions'},
    ions:{title:'离子与偏压',body:'偏压影响入射离子的能量。刻蚀轮廓还同时受到材料、压力与化学反应的影响，不能由单个参数独立决定。',question:'为什么有些刻蚀更有方向性？',next:'reaction'},
    reaction:{title:'反应与产物',body:'活性粒子与表面材料反应，形成可以离开表面的产物。产物是否易于移除，会影响过程能否持续。',question:'材料被去除后，以什么形式离开表面？',next:'profile'},
    profile:{title:'刻蚀轮廓',body:'方向性、侧壁保护与局部反应共同塑造图形。观察轮廓，需要同时联系材料、粒子与工艺条件。',question:'一个轮廓变化，可能关联哪些条件？',next:'endpoint'},
    endpoint:{title:'终点与观察',body:'过程信号与材料变化帮助判断刻蚀进展。观察和校验应与工艺目标对应，教学图形不能代替真实测量。',question:'如何把观察到的变化，连接回工艺目标？',next:'materials'}
  };
  const nodes=[...document.querySelectorAll('[data-knowledge]')];let selectedKnowledge='ions';
  function selectKnowledge(id,initial=false){
    const d=knowledge[id];if(!d)return;selectedKnowledge=id;
    nodes.forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.knowledge===id)));
    document.querySelector('[data-knowledge-title]').textContent=d.title;document.querySelector('[data-knowledge-body]').textContent=d.body;document.querySelector('[data-knowledge-question]').textContent=d.question;
    const selectedIndex=nodes.findIndex(node=>node.dataset.knowledge===id);
    document.querySelectorAll('[data-edge]').forEach(edge=>{const connected=edge.dataset.edge.split('-').map(Number).includes(selectedIndex);edge.style.stroke=connected?'var(--sm-accent)':'var(--sm-line-strong)';edge.style.strokeWidth=connected?'1.7':'1.2';edge.style.opacity=connected?'.75':'.4';});
    if(gs&&!reduce.matches&&!initial)gs.fromTo('.knowledge-reading',{opacity:.5,y:8},{opacity:1,y:0,duration:.4,clearProps:'opacity,transform'});
  }
  nodes.forEach(node=>node.addEventListener('click',()=>selectKnowledge(node.dataset.knowledge)));
  if(nodes.length)selectKnowledge('ions',true);
  document.querySelector('[data-knowledge-next]')?.addEventListener('click',()=>selectKnowledge(knowledge[selectedKnowledge].next));
  const film=document.getElementById('learning-film');
  document.querySelectorAll('[data-film-time]').forEach(button=>button.addEventListener('click',()=>{
    const seek=()=>{film.currentTime=Math.min(Number(button.dataset.filmTime),film.duration||100);film.play().catch(()=>{});};
    if(film.readyState>=1)seek();else{film.addEventListener('loadedmetadata',seek,{once:true});film.load();}
  }));

  document.querySelectorAll('[data-etch-frame]').forEach(button=>button.addEventListener('click',()=>{
    const film=document.querySelector('.etch-film');film.pause();film.poster=`media/etchlab-${button.dataset.etchFrame}.webp`;film.load();
    document.querySelectorAll('[data-etch-frame]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  }));
  for(const deck of document.querySelectorAll('[data-deck]'))mountBook(deck,gs,reduce);
  if(gs&&!reduce.matches){
    const head=document.querySelector('.page-heading');if(head)gs.from(head.children,{opacity:0,y:18,duration:pageOnly?.38:.75,stagger:pageOnly?.025:.08,ease:'power3.out',clearProps:'opacity,transform'});
    document.querySelectorAll('[data-reveal]').forEach(element=>{
      if(element.closest('.page-heading')||element.closest('[hidden]'))return;
      gs.from(element,{opacity:0,y:24,duration:.8,immediateRender:false,ease:'power3.out',clearProps:'opacity,transform',...(window.ScrollTrigger?{scrollTrigger:{trigger:element,start:'top 92%',once:true}}:{})});
    });
  }
  document.documentElement.dataset.appReady='true';
}

function mountBook(host,gs,reduce){
  const cards=[...host.querySelectorAll('.rf-case')],tabs=[...host.querySelectorAll('[data-case-select]')];
  const count=cards.length,viewport=host.querySelector('.rf-case-viewport'),pause=host.querySelector('[data-case-pause]');
  host.querySelector('[data-case-prev]').innerHTML=window.SM?.icon.prev||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>';
  host.querySelector('[data-case-next]').innerHTML=window.SM?.icon.next||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>';
  let current=0,busy=false,queued=null,userPaused=reduce.matches||innerWidth<=640,hovered=false,focused=false,visible=false,timer,timeline;
  // ---------- 手机使用原生居中滑动：当前卡片由滚动位置决定 ----------
  const snapQuery=matchMedia('(max-width:640px)'),track=host.querySelector('.rf-case-track');
  let snap=snapQuery.matches,scrollFrame=0;host.classList.toggle('is-snap',snap);
  function centerTab(index){const strip=host.querySelector('.rf-case-tabs'),r=tabs[index].getBoundingClientRect(),s=strip.getBoundingClientRect();strip.scrollTo({left:strip.scrollLeft+r.left-s.left-(s.width-r.width)/2,behavior:reduce.matches?'instant':'smooth'});}
  function centerCard(index,smooth=true){const card=cards[index],t=track.getBoundingClientRect(),c=card.getBoundingClientRect();track.scrollTo({left:track.scrollLeft+c.left-t.left-(t.width-c.width)/2,behavior:smooth&&!reduce.matches?'smooth':'instant'});}
  // 滚动停稳后才提交当前卡片，快速划过的中间作品不会被唤起播放。
  track.addEventListener('scroll',()=>{
    if(!snap)return;
    clearTimeout(scrollFrame);
    scrollFrame=setTimeout(()=>{
      const t=track.getBoundingClientRect(),middle=t.left+t.width/2;
      let best=current,distance=Infinity;
      cards.forEach((card,i)=>{const r=card.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-middle);if(d<distance){distance=d;best=i;}});
      if(best!==current){current=best;cards.forEach((card,i)=>card.classList.toggle('is-current',i===current));update();centerTab(best);}
    },110);
  },{passive:true});
  cards.forEach((card,i)=>card.addEventListener('click',event=>{if(snap&&i!==current){event.preventDefault();event.stopPropagation();select(i,i>current?1:-1,true);}},true));
  host.setAttribute('aria-busy','false');
  const set=(element,properties)=>{if(gs)gs.set(element,properties);else{element.style.transform=`translate3d(${properties.x||0}px,${properties.y||0}px,0) scale(${properties.scale||1})`;element.style.opacity=properties.opacity??1;}};
  function stowed(index){const d=(index-current+count)%count,side=d<=Math.floor(count/2)?1:-1,rank=Math.min(d,count-d),w=cards[current].offsetWidth||viewport.clientWidth;return{x:side*(w*.65+rank*28),y:10+rank*4,z:-180-rank*65,rotationY:-side*82,rotationZ:side*2.2,scale:.86-rank*.025,opacity:rank===1?.65:.32};}
  function layout(){if(snap){cards.forEach((card,i)=>{card.classList.toggle('is-current',i===current);card.classList.remove('is-turning');card.style.zIndex='';if(gs)gs.set(card,{clearProps:'transform,opacity,zIndex'});else{card.style.transform='';card.style.opacity='';}});return;}cards.forEach((card,i)=>{
    card.classList.toggle('is-current',i===current);card.classList.remove('is-turning');card.style.zIndex=String(i===current?40:20-Math.min((i-current+count)%count,(current-i+count)%count));
    set(card,i===current?{x:0,y:0,z:0,rotationY:0,rotationZ:0,scale:1,opacity:1}:stowed(i));
  });}
  const canPlay=()=>host.isConnected&&!userPaused&&!hovered&&!focused&&visible&&!document.hidden&&!reduce.matches;
  function stop(){timer?.kill?.();clearTimeout(timer);timer=undefined;}
  function schedule(){stop();if(!canPlay()||busy)return;const bar=tabs[current].querySelector('i'),seconds=cards[current].querySelector('[data-case-src]')?35:7;if(gs){gs.set(bar,{scaleX:0});timer=gs.to(bar,{scaleX:1,duration:seconds,ease:'none',onComplete:()=>select((current+1)%count,1)});}else timer=setTimeout(()=>select((current+1)%count,1),seconds*1000);}
  // ---------- 当前作品才播放；手动播放可覆盖减少动态偏好 ----------
  const media=cards.map(card=>({card,video:card.querySelector('[data-preview-video]'),frame:card.querySelector('[data-case-src]'),steps:card.querySelector('[data-sm-controlled]'),button:card.querySelector('[data-case-media-toggle]'),choice:null}));
  function syncMedia(){media.forEach((item,i)=>{
    if(!item.video&&!item.frame&&!item.steps)return;
    // 同源 WebGL 演示（刻蚀）启动会卡住主线程约 250ms：轮到它时只显示静帧，点“播放演示”才载入。
    const allowed=item.choice??(item.frame?false:!reduce.matches);
    const playing=i===current&&visible&&host.isConnected&&!document.hidden&&allowed;
    if(item.video){
      // 省电模式等拒绝自动播放时，等第一次触摸后再试，而不是要求点按钮。
      if(playing){if(item.video.paused)item.video.play().catch(error=>{if(error.name==='NotAllowedError'&&!item.waiting){item.waiting=true;addEventListener('pointerdown',()=>{item.waiting=false;syncMedia();},{once:true,passive:true});}});}else item.video.pause();
    }
    if(item.frame){
      if(playing&&!item.frame.getAttribute('src')){
        const url=new URL(item.frame.dataset.caseSrc,location.href);url.searchParams.set('theme',document.documentElement.dataset.theme||'dark');item.frame.src=url.href;
      }
      item.frame.contentWindow?.postMessage({simatrixTheme:document.documentElement.dataset.theme||'dark',simatrixPause:!playing},location.origin);
    }
    item.steps?.dispatchEvent(new CustomEvent('sm:playback',{detail:{playing}}));
    item.button.textContent=playing?'暂停演示':'播放演示';item.button.setAttribute('aria-pressed',String(playing));
    item.card.dataset.mediaPlaying=String(playing);
  });}
  media.forEach(item=>{
    if(item.video?.dataset.previewStart)item.video.addEventListener('loadedmetadata',()=>{item.video.currentTime=Math.min(Number(item.video.dataset.previewStart),item.video.duration);},{once:true});
    item.button?.addEventListener('click',()=>{
      item.choice=!(item.choice??(item.frame?false:!reduce.matches));
      syncMedia();
      if(item.choice&&item.frame?.getAttribute('src'))item.frame.contentWindow?.postMessage({simatrixRestart:true},location.origin);
    });
    item.frame?.addEventListener('load',()=>{if(!item.frame.getAttribute('src'))return;item.frame.parentElement.dataset.loaded='true';syncMedia();if(item.choice)item.frame.contentWindow?.postMessage({simatrixRestart:true},location.origin);});
  });
  new MutationObserver(syncMedia).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('studio:visibility',syncMedia);
  function update(){
    host.dataset.current=String(current);
    host.dataset.paused=String(userPaused);
    host.querySelector('.rf-slide-counter').textContent=`${String(current+1).padStart(2,'0')} / ${String(count).padStart(2,'0')}`;
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===current));tab.tabIndex=i===current?0:-1;if(gs)gs.set(tab.querySelector('i'),{scaleX:0});cards[i].setAttribute('aria-hidden',String(!snap&&i!==current));cards[i].inert=!snap&&i!==current;});
    pause.setAttribute('aria-label',userPaused?'开始自动切换作品':'暂停自动切换作品');pause.setAttribute('aria-pressed',String(userPaused));pause.innerHTML=userPaused?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 6 9 6-9 6Z"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M9 6v12m6-12v12"/></svg>';
    syncMedia();
    document.dispatchEvent(new CustomEvent('studio:visibility'));
  }
  function select(index,direction=1,manual=false){
    index=(index+count)%count;
    if(snap){current=index;layout();update();centerCard(index);centerTab(index);return;}
    if(index===current&&!busy)return;
    if(busy){queued={index,direction,manual};return;}
    const old=current;current=index;busy=true;host.setAttribute('aria-busy','true');stop();update();
    if(innerWidth<=640){const strip=host.querySelector('.rf-case-tabs'),r=tabs[index].getBoundingClientRect(),s=strip.getBoundingClientRect();strip.scrollTo({left:strip.scrollLeft+r.left-s.left-(s.width-r.width)/2,behavior:reduce.matches?'instant':'smooth'});}
    cards[old].classList.add('is-turning');cards[index].classList.add('is-current');cards[index].style.zIndex='45';
    if(manual)host.querySelector('[data-case-live]').textContent=`作品 ${index+1} / ${count}：${tabs[index].textContent.trim().replace(/^\d+/, '')}`;
    const finish=()=>{busy=false;host.setAttribute('aria-busy','false');layout();update();if(queued){const next=queued;queued=null;select(next.index,next.direction,next.manual);}else schedule();};
    if(!gs||reduce.matches){finish();return;}
    timeline?.kill();
    timeline=gs.timeline({onComplete:finish});
    timeline.to(cards[old],{...stowed(old),duration:.8,ease:'power3.inOut'},0)
      .to(cards[index],{x:0,y:0,z:0,rotationY:0,rotationZ:0,scale:1,opacity:1,duration:1.1,ease:'power3.inOut'},.08);
    cards.forEach((card,i)=>{if(i!==old&&i!==index)timeline.to(card,{...stowed(i),duration:.8,ease:'power3.inOut'},0);});
  }
  host.querySelector('[data-case-next]').addEventListener('click',()=>select(current+1,1,true));
  host.querySelector('[data-case-prev]').addEventListener('click',()=>select(current-1,-1,true));
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(i,i>current?1:-1,true));
    tab.addEventListener('keydown',event=>{const idx={ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1}[event.key];if(idx===undefined)return;event.preventDefault();tabs[idx].focus();select(idx,idx>current?1:-1,true);});
  });
  pause.addEventListener('click',()=>{userPaused=!userPaused;update();schedule();});
  viewport.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovered=true;stop();}});
  viewport.addEventListener('pointerleave',()=>{hovered=false;schedule();});
  viewport.addEventListener('focusin',()=>{focused=true;stop();});
  viewport.addEventListener('focusout',event=>{focused=viewport.contains(event.relatedTarget);if(!focused)schedule();});
  let start;
  viewport.addEventListener('pointerdown',event=>{if(event.target.closest('a,button,input,video')||event.button!==0)return;start={id:event.pointerId,x:event.clientX,y:event.clientY};});
  viewport.addEventListener('pointerup',event=>{if(snap||!start||start.id!==event.pointerId)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)select(current+(dx<0?1:-1),dx<0?1:-1,true);});
  viewport.addEventListener('pointercancel',()=>{start=null;});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;update();visible?schedule():stop();},{threshold:.18}).observe(viewport);
  document.addEventListener('visibilitychange',()=>{document.hidden?stop():schedule();update();});
  reduce.addEventListener('change',()=>{userPaused=reduce.matches||innerWidth<=640;layout();update();schedule();});
  snapQuery.addEventListener('change',()=>{snap=snapQuery.matches;host.classList.toggle('is-snap',snap);timeline?.kill();busy=false;layout();update();if(snap)centerCard(current,false);});
  let previousWidth=0;new ResizeObserver(()=>{const w=viewport.clientWidth;if(Math.abs(w-previousWidth)<5)return;previousWidth=w;timeline?.kill();busy=false;host.setAttribute('aria-busy','false');layout();schedule();}).observe(viewport);
  layout();update();
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootStudio);else bootStudio();
