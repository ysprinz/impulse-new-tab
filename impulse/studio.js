'use strict';

const widgetDefs = {
  hero:['Greeting & search','home','.hero',0],
  music:['Now playing','equalizer','#music',0],
  apps:['Shortcuts','apps','#shortcuts',0],
  weather:['Weather','cloud','.weather-widget',1],
  youtube:['YouTube search','search','#youtube-form',1],
  wiki:['Wikipedia','search','#wiki',1],
  calendar:['Calendar','calendar','.calendar-widget',1],
  tasks:['Tasks','task_alt','#tasks',0],
  upcoming:['Up next','upcoming','#upcoming',1],
  zones:['World clock','public','#zones',0],
  countdown:['Countdown','hourglass_empty','#countdown',1],
  calculator:['Calculator','calculate','#calculator',1]
};
const templates = {
  Classic: defaults.layout,
  Essentials: [['hero','apps'],[]],
  Planner: [['hero','tasks','apps'],['calendar','upcoming','zones']]
};
const layoutFields = ['width','spacing','columns','scale','showAdd','showFilter','labels'];
const switches = ['gradients','newTab','searchTab','numbers','digital','analog','secondsHand','agenda'];
const preferenceKeys = [...switches,...layoutFields,'units','firstDay','dim'];
const lanes = ['main-lane','side-lane'];
const laneNames = ['Main','Side'];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function control(glyph,label,fn,disabled=false) {
  const b = button('', fn);
  b.className='tool';
  b.title=label;
  b.setAttribute('aria-label',label);
  b.append(icon(glyph));
  b.disabled=disabled;
  return b;
}
function appImage(url) {
  const logo = shortcutLogos.get(siteHost(url));
  if (!logo) return icon('globe');
  const image = new Image(32,32);
  image.src='assets/app-store/'+logo+'.webp';
  image.alt='';
  image.draggable=false;
  return image;
}
function showPage(page) {
  for (const section of document.querySelectorAll('.page')) section.hidden = section.id !== page;
  for (const item of document.querySelectorAll('[data-page]')) {
    const selected = item.dataset.page === page;
    item.setAttribute('aria-current',String(selected));
    if (selected) {
      $('page-title').textContent=item.lastChild.textContent;
      if ($('settings').open) item.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  document.querySelector('.scroll-area').scrollTop=0;
}
function openLayout() {
  openDialog('settings');
  showPage('layout');
}
function syncPrefs() {
  const root=document.documentElement;
  for (const key of preferenceKeys) {
    const field=$(key);
    if (field.type==='checkbox') field.checked = state[key];
    else field.value = state[key];
    field.disabled = state.locked && layoutFields.includes(key);
  }
  for (const key of ['gradients','analog','labels']) root.classList.toggle('no-'+key,!state[key]);
  root.style.setProperty('--dim',state.dim/100);
  root.style.setProperty('--max-width',state.width+'px');
  root.style.setProperty('--gap',state.spacing+'px');
  root.style.setProperty('--columns',state.columns);
  root.style.setProperty('--icon-size',state.scale+'px');
  $('dim-value').textContent=state.dim+'%';
  $('clock').hidden=!state.digital;
  $('secondsHand').disabled=!state.analog;
  $('seconds').style.display=state.secondsHand?'':'none';
  $('youtube-form').target=state.searchTab?'_blank':'_self';
  document.querySelector('.calendar-agenda').hidden=!state.agenda;
  document.querySelector('.filter').hidden=!state.showFilter;
  if (!state.showFilter) $('filter').value='';
}
function drawLayout() {
  document.documentElement.classList.toggle("locked",state.locked);
  const ids = state.layout.flat();
  for (const [id,[,,selector]] of Object.entries(widgetDefs)) {
    if (!ids.includes(id)) $('shelf').append(document.querySelector(selector));
  }
  state.layout.forEach((keys,i)=>{
    const lane = $(lanes[i]);
    lane.hidden=!keys.length;
    keys.forEach(key=>lane.append(document.querySelector(widgetDefs[key][2])));
  });
  $('floating-settings').hidden=ids.includes('hero');
  document.querySelector('.shell').classList.toggle('single',state.layout.some(l=>!l.length));
  document.querySelector('.shell').classList.toggle('paired',state.layout[0][0]==='hero' && state.layout[1][0]==='weather');
  $('edit-links').replaceChildren(icon(state.locked?'lock':'edit'),state.locked?'Locked':'Edit');
  $('edit-links').title=state.locked?'Open layout settings to unlock':'Edit shortcuts';
  $('lock-layout').replaceChildren(icon(state.locked?'lock':'lock_open'),state.locked?'Unlock layout':'Lock layout');
  $('lock-layout').setAttribute('aria-pressed',state.locked);
  $('manage').disabled=$('snapshot').disabled=state.locked;
  $('move-help').textContent=state.locked?'Layout locked. Unlock below to change widgets, presets or shortcuts.':'Drag rows between columns or use the arrows. On small screens, Main appears first.';
  syncPrefs();
  renderLinks();
  renderLibrary();
  renderLayoutControls();
  document.dispatchEvent(new Event('widgets-changed'));
  renderPresets();
}
function setLayout(layout) {
  if (state.locked || !layout.flat().length) return;
  const wasWeather=state.layout.flat().includes('weather');
  save('layout',layout);
  drawLayout();
  if (wasWeather!==layout.flat().includes('weather')) document.dispatchEvent(new Event('forecast-change'));
}

const dropHandlers = new WeakMap();
function dropTarget(node,kind,drop) {
  dropHandlers.set(node,{kind,drop});
}
function draggable(node,kind,value,drop) {
  dropTarget(node,kind,drop);
  if (state.locked && kind!=='panel') return;
  node.draggable=false;
  node.classList.add('movable');
  node.addEventListener('pointerdown',event=>{
    if ((kind==='panel' && (state.positions || document.body.classList.contains('editing-grid'))) || state.locked || !event.isPrimary || event.button!==0 || event.target.closest('button')) return;
    if (kind==='panel' && event.target.closest('a,input,select,textarea,label,form.search,.tile,[contenteditable]')) return;
    if (event.pointerType==='touch' && !event.target.closest('.panel-grip') && !event.target.closest('.material-symbol,.tile-icon')) return;
    const {pointerId,clientX:x,clientY:y}=event;
    const dialog=node.closest('dialog') || document.body;
    const scroller=node.closest('.scroll-area,#link-list') || document.scrollingElement;
    const listeners=new AbortController();
    const opts={signal:listeners.signal};
    let target, ghost;
    node.setPointerCapture(pointerId);
    function update(e) {
      if (e.pointerId!==pointerId || state.locked) return;
      if (!ghost && Math.hypot(e.clientX-x,e.clientY-y)<5) return;
      const area=dialog===document.body?{left:0,top:0,width:innerWidth}:dialog.getBoundingClientRect();
      if (!ghost) {
        ghost=element('div','drag-name',(kind==='widget'||kind==='panel')?widgetDefs[value][0]:state.links[value][0]);
        dialog.append(ghost);
        node.classList.add('dragging');
      }
      ghost.style.left=Math.min(area.width-ghost.offsetWidth-6,Math.max(0,e.clientX-area.left+9))+'px';
      ghost.style.top=e.clientY-area.top+9+'px';
      const bounds=dialog===document.body?{top:0,bottom:innerHeight}:scroller.getBoundingClientRect();
      if (e.clientY<bounds.top+22) scroller.scrollTop-=12;
      if (e.clientY>bounds.bottom-22) scroller.scrollTop+=12;
      target?.classList.remove('drop-target');
      target=document.elementFromPoint(e.clientX,e.clientY)?.closest(kind==='panel'?'.panel,.lane':'.widget-row,.link-row,.stack,.tile');
      if (target===node || dropHandlers.get(target)?.kind!==kind) target=null;
      target?.classList.add('drop-target');
    }
    function end(e) {
      if (e.pointerId!==undefined && e.pointerId!==pointerId) return;
      listeners.abort();
      if (ghost && kind==='tile') {
        const stop=e=>e.preventDefault();
        node.addEventListener('click',stop,{once:true});
        setTimeout(()=>node.removeEventListener('click',stop),100);
      }
      ghost?.remove();
      node.classList.remove('dragging');
      target?.classList.remove('drop-target');
      if (node.hasPointerCapture(pointerId)) node.releasePointerCapture(pointerId);
      if (!state.locked && target?.isConnected && e.type==='pointerup') dropHandlers.get(target).drop(value);
    }
    node.addEventListener('pointermove',update,opts);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) node.addEventListener(name,end,opts);
    dialog.addEventListener('close',end,opts);
    window.addEventListener('blur',end,opts);
  });
}
function placeWidget(id,lane,index) {
  const layout=state.layout.map(col=>col.filter(x=>x!==id));
  if (lane!=null) layout[lane].splice(index ?? layout[lane].length,0,id);
  setLayout(layout);
}
function renderLayoutControls() {
  $('arrange').replaceChildren();
  $('catalog').replaceChildren();
  const ids=state.layout.flat();
  state.layout.forEach((list,col)=>{
    const lane=element('div','stack');
    lane.append(element('h4','',laneNames[col]));
    dropTarget(lane,'widget',id=>placeWidget(id,col));
    list.forEach((key,index)=>{
      const [name,glyph]=widgetDefs[key];
      const row=element('div','widget-row');
      draggable(row,'widget',key,source=>placeWidget(source,col,index));
      const line=element('div','widget-label');
      line.append(icon(state.locked?'lock':'drag_indicator'),icon(glyph),name);
      row.append(line);
      if (!state.locked) {
        const actions=element('div','row-actions');
        actions.append(
          control('arrow_upward','Move '+name+' up',()=>placeWidget(key,col,index-1),index===0),
          control('arrow_downward','Move '+name+' down',()=>placeWidget(key,col,index+1),index===list.length-1),
          control('swap_horiz','Move '+name+' to '+laneNames[1-col],()=>placeWidget(key,1-col)),
          control('remove','Hide '+name,()=>placeWidget(key),ids.length===1));
        row.append(actions);
      }
      lane.append(row);
    });
    if (!list.length) lane.append(element('p','muted',state.locked?'Empty':'Drop here'));
    $('arrange').append(lane);
  });
  for (const [key,[name,glyph,,lane]] of Object.entries(widgetDefs)) {
    const on=ids.includes(key);
    const toggle=button('',()=>placeWidget(key,on?null:lane));
    toggle.className='widget-option';
    toggle.setAttribute('aria-pressed',String(on));
    toggle.setAttribute('aria-label',(on?'Remove ':'Add ')+name);
    toggle.hidden=!name.toLowerCase().includes($('widget-filter').value.trim().toLowerCase());
    toggle.title=on?'Remove '+name:'Add '+name;
    toggle.disabled=state.locked || (on && ids.length===1);
    toggle.append(icon(glyph),element('span','',name),icon(state.locked?'lock':on?'remove':'plus'));
    $('catalog').append(toggle);
  }
}
function renderLibrary() {
  const hosts = new Set(state.links.map(([,url])=>siteHost(url)));
  $('app-library').replaceChildren();
  $('pinned-count').textContent=state.links.length+' of 48 pinned';
  $('library-hint').textContent=state.locked?'Layout locked':state.links.length>=48?'All slots filled':'Select an app to pin it';
  for (const [name,url] of allSites) {
    const pinned=hosts.has(siteHost(url));
    const item=button('',()=>{
      if (state.locked || state.links.length>=48) return;
      changeLinks([...state.links,[name,url]]);
    });
    item.className='library-app';
    item.disabled=state.locked || pinned || state.links.length>=48;
    item.title=pinned?name+' pinned':'Pin '+name;
    item.setAttribute('aria-label',item.title);
    item.append(appImage(url),element('span','',name));
    if (pinned) item.append(icon('check'));
    $('app-library').append(item);
  }
}
function askPreset(title,detail,action,fn,withName=false) {
  $('preset-title').textContent=title;
  $('preset-detail').textContent=detail;
  $('preset-label').hidden=!withName;
  $('preset-name').value='';
  $('preset-name').required=withName;
  $('preset-name').setCustomValidity('');
  $('confirm-preset').textContent=action;
  $('preset-form').onsubmit=event=>{
    event.preventDefault();
    if (state.locked) return;
    const name=$('preset-name').value.trim();
    if (withName && (!name || state.presets.some(p=>p.name.toLowerCase()===name.toLowerCase()))) {
      $('preset-name').setCustomValidity('Choose a unique preset name.');
      $('preset-name').reportValidity();
      return;
    }
    $('preset-dialog').close();
    fn(name);
    renderPresets();
  };
  openDialog('preset-dialog');
}
function renderPresets() {
  $('builtins').replaceChildren();
  for (const [name,layout] of Object.entries(templates)) {
    const preset=button('',()=>{save('positions',null);setLayout(structuredClone(layout));});
    preset.disabled=state.locked;
    preset.className='template';
    preset.setAttribute('aria-pressed', JSON.stringify(layout)===JSON.stringify(state.layout));
    const sketch=element('div','sketch');
    for (const list of layout) {
      if (!list.length) continue;
      const lane=element('div');
      for (const id of list) lane.append(element('i',id+'-block'));
      sketch.append(lane);
    }
    preset.append(sketch,name);
    $('builtins').append(preset);
  }
  $('saved-layouts').replaceChildren();
  for (const item of state.presets) {
    const row=element('div','saved-row');
    const restore=button(item.name,()=>askPreset('Apply preset?', 'Replace your current widgets and pinned sites with “'+item.name+'” and lock the layout. Tasks and events stay unchanged.', 'Apply & lock',()=>{
      save('positions',item.positions || null);save('stacks',item.stacks || {});
      for (const key of [...layoutFields,'layout','links']) save(key,structuredClone(item[key]));
      save('locked',true);
      $('filter').value='';
      drawLayout();
      document.dispatchEvent(new Event('forecast-change'));
    }));
    restore.prepend(icon('view_quilt'));
    const remove=control('delete_outline','Delete '+item.name,()=>askPreset('Delete preset?', 'Remove “'+item.name+'” from your saved layouts. Your current dashboard will stay as it is.', 'Delete',()=>{
      save('presets',state.presets.filter(p=>p!==item));
    }));
    restore.disabled=remove.disabled=state.locked;
    row.append(restore,remove);
    $('saved-layouts').append(row);
  }
}

function initStudio() {
  $('widget-filter').oninput=renderLayoutControls;
  lanes.forEach((lane,col)=>dropTarget($(lane),'panel',id=>placeWidget(id,col)));
  for (const [id,[name,,selector]] of Object.entries(widgetDefs)) {
    const panel=document.querySelector(selector);
    const grip=element('span','panel-grip');
    grip.title='Drag '+name+' to move';
    grip.append(icon('drag_indicator'));
    panel.append(grip);
    draggable(panel,'panel',id,source=>{
      const col=state.layout.findIndex(list=>list.includes(id));
      if (col>=0) placeWidget(source,col,state.layout[col].indexOf(id));
    });
  }
  for (const tab of document.querySelectorAll('[data-page]')) tab.onclick=()=>showPage(tab.dataset.page);
  for (const mode of document.querySelectorAll('[data-mode]')) mode.onclick=()=>{
    $('colorMode').value=mode.dataset.mode;
    $('colorMode').dispatchEvent(new Event('change'));
  };
  $('preset-name').oninput=()=>$('preset-name').setCustomValidity('');
  $('snapshot').onclick=()=>askPreset('Save layout','Save the widget arrangement, spacing, icon sizes and pinned sites. Applying this preset later will lock the layout.','Save preset',name=>{
    const item={name};
    for (const key of [...layoutFields,'layout','links']) item[key]=structuredClone(state[key]);
    item.positions=structuredClone(state.positions);item.stacks=structuredClone(state.stacks);
    save('presets',[...state.presets,item]);
  },true);
  $('lock-layout').onclick=()=>{
    if (state.locked && state.launcherVersion<2) save('launcherVersion',2);
    save('locked',!state.locked);
    drawLayout();
  };
  $('more-widgets').onclick=()=>showPage('widgets');
  $('arrange-link').onclick=()=>showPage('layout');
  $('browse-apps').onclick=()=>{
    $('editor').close();
    openDialog('settings');
    showPage('launcher');
  };
  for (const key of preferenceKeys) {
    const field=$(key);
    field.addEventListener(key==='dim'?'input':'change',()=>{
      if (state.locked && layoutFields.includes(key)) return;
      save(key,field.type==='checkbox'?field.checked:key==='dim'?field.valueAsNumber:field.value);
      syncPrefs();
      if (key==='units') document.dispatchEvent(new Event('forecast-change'));
      if (key==='firstDay') document.dispatchEvent(new Event('calendar-change'));
      if (['showAdd','showFilter','numbers','newTab'].includes(key)) renderLinks();
    });
  }
  for (const range of document.querySelectorAll("input[type=range]")) {
    const fill=()=>range.style.setProperty("--progress",100*range.valueAsNumber/Number(range.max)+"%");
    range.addEventListener("input",fill);
    range.value=state[range.id];
    fill();
  }
  showPage('appearance');
  drawLayout();
  initExtras();
}

function renderUpcoming() {
  const today=calendarKey(new Date());
  const list=$('upcoming-list');
  list.replaceChildren();
  const entries=Object.entries(state.calendarEvents).filter(([day])=>day>=today)
    .sort(([a],[b])=>a.localeCompare(b)).flatMap(([day,names])=>names.map(name=>[day,name]));
  for (const [day,name] of entries.slice(0,5)) {
    const date=new Date(day+'T12:00');
    const row=element('li');
    row.append(element('b','',day===today?'Today':date.toLocaleDateString(undefined,{month:'short',day:'numeric'})),name);
    list.append(row);
  }
  if (!entries.length) list.append(element('li','muted','No upcoming events'));
}
function renderTasks() {
  const done=state.tasks.filter(t=>t.done).length;
  $('task-count').textContent=done+' / '+state.tasks.length;
  $('task-progress').max=state.tasks.length||1;
  $('task-progress').value=done;
  $('task-list').replaceChildren();
  for (const task of state.tasks) {
    const row=element('li');
    const input=element('input');
    input.type='checkbox';
    input.checked=task.done;
    input.onchange=()=>{
      task.done=input.checked;
      save('tasks',state.tasks);
      renderTasks();
    };
    const label=element('label');
    label.append(input,element('span','',task.title));
    row.append(label,control('close','Delete '+task.title,()=>{
      save('tasks',state.tasks.filter(t=>t!==task));
      renderTasks();
    }));
    $('task-list').append(row);
  }
}
const cityLabel=zone=>zone.split('/').at(-1).replaceAll('_',' ');
function renderTimeWidgets() {
  const now=new Date();
  $('times').replaceChildren();
  for (const zone of state.zones) {
    const row=element('div','setting-line');
    const time=now.toLocaleTimeString(undefined,{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:state.format==='12'?'h12':'h23'});
    const day=now.toLocaleDateString(undefined,{timeZone:zone,weekday:'short'});
    row.append(element('span','',cityLabel(zone)),element('small','muted',day),element('strong','',time));
    $('times').append(row);
  }
  const target=state.targetDate || {date:(now.getFullYear()+1)+'-01-01',name:'New Year’s Day'};
  const days=(Date.parse(target.date)-Date.parse(calendarKey(now)))/86400000;
  $('days-left').textContent=days===0?'Today':Math.abs(days)+(Math.abs(days)===1?' day':' days')+(days<0?' ago':'');
  $('occasion').textContent=target.name+' · '+new Date(target.date+'T12:00').toLocaleDateString(undefined,{dateStyle:'medium'});
}
function renderCities() {
  $('city-list').replaceChildren();
  for (const zone of state.zones) {
    const row=element('div','setting-line',cityLabel(zone));
    row.append(control('close','Remove '+cityLabel(zone),()=>{
      save('zones',state.zones.filter(z=>z!==zone));
      renderCities();
    },state.zones.length===1));
    $('city-list').append(row);
  }
  for (const option of $('city-zone').options) option.disabled=state.zones.includes(option.value);
  $('city-zone').value=Array.from($('city-zone').options).find(o=>!o.disabled)?.value;
  $('city-form').hidden=state.zones.length>=6;
  renderTimeWidgets();
}

function initCalculator() {
  let stored=0, operation=null, fresh=true;
  const display=$('calc-answer');
  const ops={'+':(a,b)=>a+b,'−':(a,b)=>a-b,'×':(a,b)=>a*b,'÷':(a,b)=>a/b};
  function print(n) {
    if (!Number.isFinite(n)) {
      display.value='Error';
      stored=0;
      operation=null;
      fresh=true;
    } else display.value=String(Number(n.toPrecision(10)));
  }
  function press(key) {
    if (display.value==='Error' || key==='AC') {
      display.value='0'; fresh=true; stored=0; operation=null;
      if (key==='AC') return;
    }
    if (/^[0-9.]$/.test(key)) {
      if (fresh) display.value='0';
      fresh=false;
      if (key==='.' && display.value.includes('.')) return;
      if (display.value.length<11) display.value=display.value==='0' && key!=='.'?key:display.value+key;
      return;
    }
    const n=Number(display.value);
    if (key==='⌫') { if (!fresh) display.value=display.value.slice(0,-1).replace(/^−?$|^-$/,'0'); return; }
    if (key==='±' || key==='%') return print(key==='±'?-n:n/100);
    if (!fresh && operation) print(ops[operation](stored,n));
    if (display.value==='Error') return;
    stored=Number(display.value);
    operation=key==='='?null:key;
    fresh=true;
  }
  for (const key of 'AC ⌫ % ÷ 7 8 9 × 4 5 6 − 1 2 3 + ± 0 . ='.split(' ')) {
    const b=button(key,()=>press(key));
    if (key==='⌫') b.setAttribute('aria-label','Backspace');
    $('calc-keys').append(b);
  }
  $('calculator').onkeydown=event=>{
    const key=({'*':'×','/':'÷','-':'−',Enter:'=',Backspace:'⌫',Escape:'AC'})[event.key]||event.key;
    if (/^[0-9.×÷+−%=]$|^AC$|^⌫$/.test(key)) { event.preventDefault(); press(key); }
  };
}
function initExtras() {
  $('add-today').onclick=()=>{ $('calendar-today').click(); $('calendar-event').click(); };
  $('task-form').onsubmit=event=>{
    event.preventDefault();
    const title=$('task-title').value.trim();
    if (!title) return;
    save('tasks',[...state.tasks,{title,done:false}]);
    $('task-title').value='';
    renderTasks();
  };
  renderTasks();
  for (const zone of Intl.supportedValuesOf('timeZone')) $('city-zone').add(new Option(zone.replaceAll('_',' '),zone));
  $('city-form').onsubmit=event=>{
    event.preventDefault();
    const zone=$('city-zone').value;
    if (!zone || state.zones.includes(zone) || state.zones.length>=6) return;
    save('zones',[...state.zones,zone]);
    renderCities();
  };
  renderCities();
  $('format').addEventListener('change',renderTimeWidgets);
  document.querySelector('[data-open=target]').addEventListener('click',()=>{
    $('target-name').value=state.targetDate?.name||'';
    $('target-date').value=state.targetDate?.date||calendarKey(new Date());
  });
  $('target-form').onsubmit=event=>{
    event.preventDefault();
    const name=$('target-name').value.trim();
    if (!name) return;
    save('targetDate',{date:$('target-date').value,name});
    renderTimeWidgets();
    $('target').close();
  };
  initCalculator();
  let today=calendarKey(new Date());
  setInterval(()=>{
    if (document.hidden) return;
    const key=calendarKey(new Date());
    if (today!==key) { today=key; $('calendar-today').click(); }
    if (state.layout.flat().some(id=>['zones','countdown'].includes(id))) renderTimeWidgets();
  },5000);
}

// Keep independent new tabs in step without replacing a search or an unfinished task.
function watchSavedChanges() {
  function receive(key,value) {
    if (!Object.hasOwn(defaults,key) || value===undefined || JSON.stringify(state[key])===JSON.stringify(value)) return;
    state[key]=value;
    if (key==='sunMode') applyAppearance();
    if (key==='finish') setFinish(value,false);
    if (key==='deviceRevision') loadDevice().then(applyTheme);
    if (['stacks','positions','locked','layout','links','presets',...layoutFields].includes(key)) {
      if (state.locked) {
        $('editor').close();
        $('preset-dialog').close();
      } else if (key==='links' && $('editor').open) renderEditor();
      drawLayout();
    }
    if (key==='tasks') renderTasks();
    if (key==='zones') renderCities();
    if (['targetDate','format'].includes(key)) renderTimeWidgets();
    if (key==='calendarEvents'||key==='firstDay') document.dispatchEvent(new Event('calendar-change'));
    if (['layout','weatherLocation','units'].includes(key)) document.dispatchEvent(new Event('forecast-change'));
    if (preferenceKeys.includes(key)) {
      syncPrefs();
      if (key==='newTab'||key==='numbers') renderLinks();
    }
    if (['wall','motion','name','engine','format','palette','autoPalette','wallpaper','backgroundBlur','transparency','colorMode'].includes(key)) {
      const field=$(key);
      if (field) {
        if (field.type==='checkbox') field.checked=value;
        else field.value=value;
      }
      applyTheme();
      applyAppearance();
      updateClock();
    }
    if ($(key)?.type==='range') $(key).style.setProperty('--progress',100*value/Number($(key).max)+'%');
  }
  if (storage) {
    storage.onChanged.addListener(changes=>{
      for (const [key,change] of Object.entries(changes)) receive(key,change.newValue);
    });
  } else {
    window.addEventListener('storage',event=>{
      if (event.key?.startsWith('impulse-') && event.newValue!==null) receive(event.key.slice(8),localRead(event.key.slice(8)));
    });
  }
}
dashboardReady.then(watchSavedChanges);
