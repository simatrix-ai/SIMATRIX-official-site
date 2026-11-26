/**
 * [INPUT]: 依赖同源 EtchLab 的造型滑块、播放按钮与启动状态。
 * [OUTPUT]: 循环播放实际形貌，响应父窗口的暂停与主题。
 * [POS]: 展示适配器；只调用已有界面，不改变模型参数。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
(() => {
  const frame=document.getElementById('lab'),label=document.getElementById('progress-label');
  let ready=false,playing=false,theme=new URLSearchParams(location.search).get('theme')||'dark';
  const doc=()=>frame.contentDocument;
  function apply(){
    if(!ready)return;
    doc().documentElement.dataset.theme=theme;
    const button=doc().getElementById('play'),running=button.textContent.includes('暂停');
    if(running!==playing)button.click();
  }
  function restart(){
    if(!ready)return;
    const input=doc().getElementById('progress');input.value='0';input.dispatchEvent(new Event('input',{bubbles:true}));apply();
  }
  const timer=setInterval(()=>{
    const inner=doc(),app=inner?.getElementById('etch-app');
    if(!ready){
      if(!app||app.inert||!inner.getElementById('play'))return;
      [...inner.querySelectorAll('button')].find(button=>button.textContent.includes('跳过引导'))?.click();
      const style=inner.createElement('style');
      style.textContent=`html,body,#etch-app{height:100%!important;min-height:0!important;overflow:hidden!important}#etch-app>header,#etch-app>footer,.inspector,.observation>:not(.observation-slot),#observation-card>:not(#viewport),#viewport>:not(canvas){display:none!important}#etch-app main,.observation,.observation-slot,#observation-card,#viewport{display:block!important;position:relative!important;width:100%!important;height:100%!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important}#scene{width:100%!important;height:100%!important}:root{--ds-color-accent:#66d6bc;--ds-color-canvas:#101113}`;
      inner.head.append(style);ready=true;document.documentElement.dataset.ready='true';restart();
    }
    const value=Number(inner.getElementById('progress').value);
    document.documentElement.dataset.progress=String(value);label.textContent=`形貌进度 ${value}%`;
    if(playing&&value>=99)restart();
  },150);
  addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==parent||!event.data)return;
    if(event.data.simatrixTheme)theme=event.data.simatrixTheme;
    if('simatrixPause' in event.data)playing=!event.data.simatrixPause;
    if(event.data.simatrixRestart)restart();apply();
  });
  addEventListener('pagehide',()=>clearInterval(timer));
})();
