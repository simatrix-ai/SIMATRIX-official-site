/**
 * [INPUT]: 依赖页面标记、浏览器接口、既有设计系统与头部内联的 window.simatrixSgt（新加坡时段主题）。
 * [OUTPUT]: 提供基础交互增强；主题按新加坡时段自动切换，手动切换保持到下一个切换点。
 * [POS]: 交接模板的交互模块；公开内容由生成器注入。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
"use strict";
let refinementBound=false,toastTimer;
const SGT=window.simatrixSgt;
// 只在用户点击主题按钮时记录手动选择；自动切换不写入存储。
function rememberTheme(){
  try{localStorage.setItem(SGT.key,JSON.stringify({t:window.SM.theme.effective,u:SGT.next(Date.now())}));}catch{}
}
function restoreRefinement(){
  const requested=new URLSearchParams(location.search).get('project');
  if(requested){const dialog=document.getElementById(requested);if(dialog?.tagName==='DIALOG'&&!dialog.open)dialog.showModal();}
}
window.restoreRefinement=restoreRefinement;
function startRefinement(){
  document.documentElement.dataset.motionEngine=window.gsap?'gsap':'native';
  document.querySelectorAll('[data-sm-icon]').forEach(link=>{
    if(link.dataset.refineIcon)return;const icon=window.SM?.icon[link.dataset.smIcon];
    if(icon){link.insertAdjacentHTML('afterbegin',icon);link.dataset.refineIcon='true';}
  });
  if(!refinementBound){
    refinementBound=true;
    if(SGT){
      SGT.apply();setInterval(SGT.apply,30000);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)SGT.apply();});
    }
    document.addEventListener('click',async event=>{
      if(event.target.closest('[data-sm-theme-toggle]'))rememberTheme();
      const project=event.target.closest('[data-project]');
      if(project)document.getElementById(project.dataset.project)?.showModal();
      const close=event.target.closest('.dialog-close');if(close)close.closest('dialog')?.close();
      if(event.target.tagName==='DIALOG'){
        const d=event.target,r=d.getBoundingClientRect();
        if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)d.close();
      }
      const button=event.target.closest('[data-copy]');if(!button)return;
      const toast=document.querySelector('.rf-toast');
      try{await navigator.clipboard.writeText(button.dataset.copy);toast.textContent='已复制到剪贴板';}
      catch{toast.textContent='请选中文字复制';}
      toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.hidden=true;},2400);
    });
  }
  restoreRefinement();document.documentElement.dataset.runtimeReady='true';
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startRefinement);else startRefinement();
