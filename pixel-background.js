/**
 * [INPUT]: 依赖 pixels 的游动模型、ASCII 渲染器与 DS 主题。
 * [OUTPUT]: 提供全站鲨鱼背景、逐行阅读保护、卡片避让与动效开关；画布被样式淡到全透明时暂停演算。
 * [POS]: 持久背景层；路径切换保留画布，正文上方不拦截输入。首页首屏让给 hero-field.js 的点阵，透明度由 glass.css 的滚动时间线决定。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { World } from './pixels/world.js';
import { AsciiRenderer } from './pixels/renderer.js';

const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:640px)');
const canvas=document.createElement('canvas');canvas.className='pixel-ocean';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas);
const buffer=document.createElement('canvas'),quiet=document.createElement('canvas');
const ctx=canvas.getContext('2d',{alpha:true}),mask=quiet.getContext('2d'),renderer=new AsciiRenderer(buffer);
const STEP=1/60;
const createWorld=()=>new World(mobile.matches?[{kind:'classic',size:1}]:[{kind:'classic',size:.95},{kind:'hammerhead',size:.8}],mobile.matches?50:90);
let world=createWorld(),width=0,height=0,dpr=1,raf=0,last=0,acc=0,frames=0,choice=null,paletteReady=false,quietTask=0;
try{choice=localStorage.getItem('simatrix-pixel-motion');}catch{}
const enabled=()=>choice==='on'||(choice!=='off'&&!reduce.matches);

// ---------- 根据实际文字行生成柔和遮罩，保留留白中的鲨鱼 ----------
function readingMask(){
  quietTask=0;mask.setTransform(1,0,0,1,0,0);mask.clearRect(0,0,quiet.width,quiet.height);mask.setTransform(dpr,0,0,dpr,0,0);
  mask.filter='blur(6px)';
  const targets=document.querySelectorAll('h1,h2,h3,p,a,button,main small,.loop-stage-number,.loop-roles,.engineering-label,.hero-loop-trail,.rf-kicker,.rf-case-meta,.page-index,.project-status,.section-note,.sm-nav,.sm-dock,.hero-fab-caption,.rf-footer');
  for(const element of targets){
    if(element.closest('.sm-screen'))continue;
    mask.fillStyle=element.matches('.sm-nav,.sm-dock,.rf-footer')?'rgba(0,0,0,.98)':'rgba(0,0,0,.92)';
    const range=document.createRange();range.selectNodeContents(element);
    const rects=element.matches('.sm-nav,.sm-dock,.rf-footer')?[element.getBoundingClientRect()]:range.getClientRects();
    for(const rect of rects){
      if(rect.width<2||rect.height<2||rect.bottom<0||rect.top>height)continue;
      mask.fillRect(rect.left-8,rect.top-5,rect.width+16,rect.height+10);
    }
  }
  // ---------- 演示画面保持干净，动效留在页面留白 ----------
  mask.fillStyle='rgba(0,0,0,.92)';
  for(const element of document.querySelectorAll('.engineering-panel img,.product-demo,.project-cover,.dialog[open]')){
    const rect=element.getBoundingClientRect();
    if(rect.width&&rect.height&&rect.bottom>0&&rect.top<height)mask.fillRect(rect.left-6,rect.top-6,rect.width+12,rect.height+12);
  }
  mask.filter='none';
}
// ---------- 卡片是水面上的玻璃：较小的卡片让鲨鱼转身，铺满宽度的卡片让它从下方游过 ----------
const OBSTACLES='.liquid-panel,.hero-fab-view,.engineering-panel img,.loop-stages li,.project-tile,.lg-plate,.symbiosis-art,.contact-option,.lg-flywheel,.lg-pillar';
function sense(){
  const list=[];
  for(const element of document.querySelectorAll(OBSTACLES)){
    const r=element.getBoundingClientRect();
    if(r.width<40||r.height<30||r.bottom<0||r.top>height||r.right<0||r.left>width)continue;
    if(r.width>width*.82&&!element.matches('.lg-flywheel'))continue;
    if(element.closest('[hidden],dialog:not([open])')||element.matches('.rf-case:not(.is-current)'))continue;
    list.push({left:r.left-6,top:r.top-6,right:r.right+6,bottom:r.bottom+6});
  }
  world.obstacles=list;
}
function queueMask(){if(!quietTask)quietTask=requestAnimationFrame(()=>{readingMask();sense();});}
function palette(){
  const style=getComputedStyle(root);
  renderer.setPalette(style.getPropertyValue('--sm-accent').trim(),style.getPropertyValue('--sm-bg').trim(),style.getPropertyValue('--sm-fg').trim(),root.dataset.theme==='light');
  paletteReady=true;canvas.dataset.theme=root.dataset.theme;queueMask();draw();
}
function resize(){
  width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);
  canvas.width=quiet.width=Math.round(width*dpr);canvas.height=quiet.height=Math.round(height*dpr);
  renderer.resize(width,height,dpr);world.resize(width,height,renderer.cellWidth,renderer.cellHeight);
  if(!world.time){
    for(let i=0;i<120;i++)world.step(STEP);
    const shark=world.sharks[world.sharks.length-1],count=shark.nodes.length/2;
    shark.heading=Math.PI;
    const x=width*(mobile.matches?.15:.58),y=height*(mobile.matches?.52:.20);
    for(let i=0;i<count;i++){shark.nodes[i*2]=x+shark.length*i/(count-1);shark.nodes[i*2+1]=y;}
  }
  readingMask();sense();draw();
}
function draw(dt=STEP){
  if(!paletteReady||!width)return;
  renderer.render(world,dt);ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.globalAlpha=mobile.matches?.90:.82;ctx.drawImage(buffer,0,0);ctx.globalAlpha=1;
  ctx.globalCompositeOperation='destination-out';ctx.drawImage(quiet,0,0);ctx.globalCompositeOperation='source-over';
  canvas.dataset.frame=String(++frames);
}
function keepInView(){
  const top=90,bottom=height-(mobile.matches?118:40);
  for(const shark of world.sharks){
    const xs=[],ys=[];for(let i=0;i<shark.nodes.length;i+=2){xs.push(shark.nodes[i]);ys.push(shark.nodes[i+1]);}
    const margin=shark.length*.12,left=Math.min(...xs)-margin,right=Math.max(...xs)+margin,low=Math.min(...ys)-margin,high=Math.max(...ys)+margin;
    const dx=(left<10?10-left:0)+(right>width-10?width-10-right:0),dy=(low<top?top-low:0)+(high>bottom?bottom-high:0);
    for(let i=0;i<shark.nodes.length;i+=2){shark.nodes[i]+=dx*.10;shark.nodes[i+1]+=dy*.10;}
  }
}
function tick(now){
  raf=0;if(document.hidden||!enabled())return;
  const interval=mobile.matches?50:1000/24;
  // 首屏让给点阵（glass.css 用滚动时间线把画布淡到 0）：看不见时只等，不演算
  if(now-last>=interval&&getComputedStyle(canvas).opacity==='0'){last=now;raf=requestAnimationFrame(tick);return;}
  if(now-last>=interval){
    const dt=Math.min((now-last)/1000,.12);acc+=dt*.65;last=now;
    for(let steps=0;acc>=STEP&&steps<5;steps++){world.step(STEP);acc-=STEP;}
    keepInView();
    draw(dt);
  }
  raf=requestAnimationFrame(tick);
}
function sync(){
  cancelAnimationFrame(raf);raf=0;last=performance.now();
  const on=enabled();canvas.dataset.playing=String(on&&!document.hidden);
  document.querySelectorAll('[data-pixel-toggle]').forEach(button=>{button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'暂停背景动效':'开启背景动效');button.title=on?'暂停背景动效':'开启背景动效';});
  if(on&&!document.hidden)raf=requestAnimationFrame(tick);else draw();
}
document.addEventListener('click',event=>{if(!event.target.closest('[data-pixel-toggle]'))return;choice=enabled()?'off':'on';try{localStorage.setItem('simatrix-pixel-motion',choice);}catch{}sync();});
window.addEventListener('pointermove',event=>{if(event.pointerType==='mouse'&&!mobile.matches)world.pointer={x:event.clientX,y:event.clientY,active:true};},{passive:true});
root.addEventListener('pointerleave',()=>world.pointer.active=false);
window.addEventListener('resize',resize,{passive:true});window.addEventListener('scroll',queueMask,{passive:true});
mobile.addEventListener('change',()=>{world=createWorld();resize();});
document.addEventListener('studio:visibility',queueMask);document.addEventListener('studio:navigate',queueMask);
document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);
document.fonts?.ready.then(queueMask);
new MutationObserver(palette).observe(root,{attributes:true,attributeFilter:['data-theme']});
new MutationObserver(queueMask).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
resize();palette();sync();
