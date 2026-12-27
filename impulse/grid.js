'use strict';
dashboardReady.then(()=>{
  const shell=document.querySelector('.shell');
  const tools=$('grid-tools');
  const desktop=matchMedia('(min-width: 810px)');
  const nodes=Object.fromEntries(Object.entries(widgetDefs).map(([id,def])=>[id,document.querySelector(def[2])]));
  const ids=()=>state.layout.flat();
  for(const node of Object.values(nodes)) node.append(element('span','resize-grip','◢'));
  let draft=null, drag=null, frame=0;
  const snap=n=>Math.round(n/16)*16;
  const bound=(x,max)=>Math.max(0,Math.min(x,max));
  function layout(priority) {
    const map=draft || state.positions;
    const active=!!map && desktop.matches;
    document.body.classList.toggle('free-grid',active);
    document.body.classList.toggle('editing-grid',!!draft);
    tools.hidden=!draft;
    for (const button of document.querySelectorAll('.grid-start')) {
      button.disabled=state.locked || !desktop.matches;
      button.textContent=state.locked?'Unlock to edit':desktop.matches?'Edit widget positions':'Widen window to edit';
    }
    if (!active) return;
    const width=shell.clientWidth;
    const occupied=[];
    const order=ids().sort((a,b)=>a===priority?-1:b===priority?1:(map[a]?.y??Infinity)-(map[b]?.y??Infinity));
    let bottom=0;
    for(const id of order) {
      const node=nodes[id];
      if(!node.getClientRects().length) continue;
      const side=state.layout[1].includes(id);
      const pos=map[!draft && node.classList.contains('stack-member') ? node.dataset.stackAnchor : id];
      const w=Math.min(width,pos?.w || (side?390:730));
      const x=bound((pos?.x ?? (side?1:0))*(width-w),width-w);
      let y=pos?.y ?? 0;
      node.style.setProperty('--gx',x+'px');
      node.style.setProperty('--gw',w+'px');
      node.style.setProperty('--gh',Math.max(pos?.h || 0, ['hero','weather'].includes(id)?218:0)+'px');
      const h=node.offsetHeight;
      for (const box of occupied.sort((a,b)=>a.bottom-b.bottom)) {
        if (x<box.right+1 && x+w+1>box.x && y<box.bottom+1 && y+h+1>box.y) {
          y=Math.ceil((box.bottom+10)/16)*16;
        }
      }
      node.style.setProperty('--gy',y+'px');
      occupied.push({x,y,bottom:y+h,right:x+w});
      bottom=Math.max(bottom,y+h);
    }
    shell.style.setProperty('--grid-height',bottom+'px');
  }
  function queue() {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>layout(drag?.id));
  }
  function capture() {
    const map={};
    const area=shell.getBoundingClientRect();
    for(const id of ids()) {
      const box=nodes[id].getBoundingClientRect();
      if (!box.width) continue;
      map[id]={x:bound((box.left-area.left)/Math.max(1,area.width-box.width),1),
        y:Math.max(0,snap(box.top-area.top)),w:Math.round(box.width),h:draft?.[id]?.h ?? state.positions?.[id]?.h ?? 0};
    }
    return map;
  }
  function start() {
    if(state.locked || !desktop.matches) return;
    $('settings').close();
    document.body.classList.add('editing-grid');
    const startMap=capture();
    // Preserve the centered starting arrangement when opening the full viewport.
    const area=shell.getBoundingClientRect();
    if (!state.positions) {
      const width=document.documentElement.clientWidth-32;
      for (const [id,pos] of Object.entries(startMap)) {
        pos.x=bound((nodes[id].getBoundingClientRect().left-16)/Math.max(1,width-pos.w),1);
        pos.y+=Math.max(0,snap(area.top+scrollY-parseFloat(getComputedStyle(document.body).paddingTop)));
      }
    }
    draft=startMap;
    layout();
  }
  function stop() {
    if(!drag) return;
    nodes[drag.id].classList.remove('grid-picked');
    document.body.classList.remove('moving-grid');
    draft=capture();
    drag=null;
    layout();
  }
  function finish(commit) {
    stop();
    if (commit && !state.locked) save('positions',draft);
    draft=null;
    layout();
  }
  for(const button of document.querySelectorAll('.grid-start')) button.onclick=start;
  $('grid-done').onclick=()=>finish(true);
  $('grid-cancel').onclick=()=>finish(false);
  $('grid-reset').onclick=()=>{
    stop();
    draft=null;
    save('positions',null);
    layout();
  };
  shell.addEventListener('pointerdown',e=>{
    if (!draft || !e.isPrimary || e.button!==0) return;
    const node=e.target.closest('.panel');
    if (!node) return;
    const id=ids().find(key=>nodes[key]===node);
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    const box=node.getBoundingClientRect();
    drag={id,resize:e.target.classList.contains('resize-grip'),left:box.left,top:box.top,dx:e.clientX-box.left,dy:e.clientY-box.top,pointer:e.pointerId};
    node.setPointerCapture(e.pointerId);
    node.classList.add('grid-picked');
    document.body.classList.add('moving-grid');
  },true);
  shell.addEventListener('pointermove',e=>{
    if (!drag || e.pointerId!==drag.pointer) return;
    const area=shell.getBoundingClientRect();
    if(drag.resize) {
      const w=Math.min(area.width,Math.max(300,snap(e.clientX-drag.left)));
      draft[drag.id]={w,x:bound((drag.left-area.left)/Math.max(1,area.width-w),1),y:Math.max(0,drag.top-area.top),h:Math.max(0,snap(e.clientY-drag.top))};
      layout(drag.id);
      return;
    }
    const w=nodes[drag.id].offsetWidth;
    const space=Math.max(1,area.width-w);
    draft[drag.id]={h:draft[drag.id]?.h,x:bound(snap(e.clientX-area.left-drag.dx),space)/space,
      y:Math.max(0,snap(e.clientY-area.top-drag.dy)),w};
    layout(drag.id);
    if(e.clientY>innerHeight-36) window.scrollBy(0,18);
    if(e.clientY<36) window.scrollBy(0,-18);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture']) shell.addEventListener(event,stop);
  shell.addEventListener('click',e=>{if(draft){e.preventDefault();e.stopImmediatePropagation();}},true);
  document.addEventListener('keydown',e=>{
    if(!draft) return;
    e.stopImmediatePropagation();
    if(e.key==='Escape') finish(false);
  },true);
  document.addEventListener('widgets-changed',()=>{
    if(state.locked && draft) finish(false);
    layout();
  });
  document.addEventListener('stack-flip',queue);
  desktop.onchange=()=>draft?finish(false):layout();
  window.addEventListener('resize',queue);
  const resize=new ResizeObserver(queue);
  for (const node of Object.values(nodes)) resize.observe(node);
  layout();
});
