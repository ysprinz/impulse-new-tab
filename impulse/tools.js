'use strict';
const osApi=globalThis.browser || globalThis.chrome;
const toolSpecs={
  contributions:['GitHub activity','▦'], googleAgenda:['Google Calendar','◫'], usageStats:['Screen time','◷'],
  speedTest:['Internet speed','↯'], convert:['Converter','⇄'], language:['Dictionary & translate','文'],
  reader:['RSS reader','◔'],deviceInfo:['Device','▣'],memo:['Sticky notes','✎'],goals:['Daily habits','✓']
};
const hostTools={};
for(const [id,[title,glyph]] of Object.entries(toolSpecs)){
  widgetDefs[id]=[title,'tool-'+id,'#'+id,1];
  const panel=element('section','extra panel os-widget');
  panel.id=id;
  panel.append(element('h2','',glyph+'  '+title));
  $('shelf').append(panel);
}
const safeLink=value=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}};
const osRead=(key,fallback)=>localRead('os-'+key)??fallback;
function osWrite(key,value){localStorage.setItem('impulse-os-'+key,JSON.stringify(value));}
async function webData(url,json=true) {
  const result=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(14000)});
  if(!result.ok)throw Error('Service unavailable ('+result.status+').');
  return json?result.json():result.text();
}
async function allowSite(url){
  if(!osApi?.permissions)return;
  const origins=[new URL(url).origin+'/*'];
  if(!await osApi.permissions.request({origins}))throw Error('Site access was not granted.');
}
function outLink(title,url){
  const a=element('a','os-link',title);
  if(safeLink(url)){a.href=url;a.rel='noopener noreferrer';a.target='_blank';}
  return a;
}
function field(label,placeholder,value=''){
  const input=element('input');input.setAttribute('aria-label',label);
  input.placeholder=placeholder;input.value=value;input.required=true;input.maxLength=500;
  return input;
}
function options(entries,label){
  const select=element('select');
  select.setAttribute('aria-label',label);
  for(const [value,title] of Object.entries(entries))select.add(new Option(title,value));
  return select;
}
function tool(id,children,label,run){
  const form=element('form','os-row'),result=element('div','os-result'),submit=element('button','action',label);
  result.setAttribute('aria-live','polite');
  form.append(...children,submit);
  $(id).append(form,result);
  form.onsubmit=async e=>{
    e.preventDefault();submit.disabled=true;result.textContent='Working…';
    try{await run(result);}catch(err){result.textContent=err.message==='Failed to fetch'?'Could not connect. Check your network or site access.':err.message;}
    finally{submit.disabled=false;}
  };
  return result;
}
function markdown(text,box){
  box.replaceChildren();
  for(const line of text.split('\n')){
    const row=element(/^#{1,3} /.test(line)?'h3':'div');
    for(const piece of line.replace(/^#{1,3} /,'').replace(/^[-*] /,'• ').split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g)){
      const tag=piece.startsWith('**')?'strong':piece.startsWith('*')?'em':piece.startsWith('`')?'code':'span';
      row.append(element(tag,'',tag==='span'?piece:piece.slice(tag==='strong'?2:1,tag==='strong'?-2:-1)));
    }
    box.append(row);
  }
}
dashboardReady.then(()=>{
  const note=element('textarea'),preview=element('div','note-view');
  note.placeholder='Write a note…   # Heading, **bold**, *italic*, `code`';note.maxLength=30000;
  note.value=osRead('memo','');note.oninput=()=>osWrite('memo',note.value);
  preview.hidden=true;
  const flip=button('Preview',()=>{markdown(note.value,preview);preview.hidden=!preview.hidden;note.hidden=!preview.hidden;flip.textContent=note.hidden?'Edit':'Preview';});
  $('memo').append(note,preview,flip);
  const habit=field('New habit','Daily goal');habit.maxLength=70;
  const list=tool('goals',[habit],'Add',()=>{const name=habit.value.trim();if(name)osWrite('goals',[...osRead('goals',[]),{name,days:[]}]);habit.value='';habits();});
  let today;
  function habits(){
    today=calendarKey(new Date());
    const all=osRead('goals',[]);
    list.replaceChildren(element('small','muted',all.filter(h=>h.days.includes(today)).length+' / '+all.length+' today'));
    all.forEach((h,i)=>{
      const row=element('div','os-row'),toggle=element('input');toggle.type='checkbox';toggle.checked=h.days.includes(today);
      const label=element('label');label.append(toggle,' '+h.name);
      let streak=0;const d=new Date();if(!toggle.checked)d.setDate(d.getDate()-1);
      while(h.days.includes(calendarKey(d))){streak++;d.setDate(d.getDate()-1);}
      toggle.onchange=()=>{h.days=toggle.checked?[...h.days,today]:h.days.filter(day=>day!==today);osWrite('goals',all);habits();};
      row.append(label,element('small','muted',streak+'d'),button('×',()=>{all.splice(i,1);osWrite('goals',all);habits();}));list.append(row);
    });
  }
  habits();setInterval(()=>{if(today!==calendarKey(new Date()))habits();},30000);
  window.addEventListener('storage',e=>{if(e.key==='impulse-os-goals')habits();if(e.key==='impulse-os-memo'&&document.activeElement!==note)note.value=osRead('memo','');});
  const name=field('GitHub account','GitHub username',osRead('github',''));
  tool('contributions',[name],'Show',async result=>{
    const user=name.value.trim();
    if(!/^[a-z0-9-]{1,39}$/i.test(user))throw Error('Check the GitHub username.');
    const url='https://github.com/users/'+user+'/contributions';
    await allowSite(url);
    const parsed=new DOMParser().parseFromString(await webData(url,false),'text/html');
    const days=[...parsed.querySelectorAll('[data-date][data-level]')].sort((a,b)=>a.dataset.date.localeCompare(b.dataset.date)).slice(-140);
    if(!days.length)throw Error('No public contribution calendar found.');
    const chart=element('div','heatmap');
    for(const day of days){
      const dot=element('i');dot.style.opacity=.12+.22*Number(day.dataset.level);dot.title=day.dataset.date+' · level '+day.dataset.level;chart.append(dot);
    }
    osWrite('github',user);
    result.replaceChildren(outLink('@'+user+' · Last 20 weeks','https://github.com/'+user),chart);
  });
  const units={Length:{m:1,km:1000,mi:1609.344,ft:.3048,in:.0254,cm:.01},Mass:{kg:1,g:.001,lb:.45359237,oz:.028349523},Temperature:{'°C':1,'°F':1,K:1},Currency:Object.fromEntries('USD INR EUR GBP JPY CAD AUD CHF CNY KRW BRL MXN SEK NOK NZD ZAR SGD HKD'.split(' ').map(c=>[c,1]))};
  const types=options(Object.fromEntries(Object.keys(units).map(k=>[k,k])),'Type');
  const from=options({},'From'),to=options({},'To'),number=field('Amount','Amount','1');number.type='number';number.step='any';
  types.onchange=()=>{for(const sel of [from,to]){sel.replaceChildren();for(const k of Object.keys(units[types.value]))sel.add(new Option(k,k));}to.selectedIndex=1;};types.onchange();
  tool('convert',[types,number,from,to],'Convert',async box=>{
    const n=number.valueAsNumber,a=from.value,b=to.value,group=units[types.value];
    let value=n*group[a]/group[b],date='';
    if(types.value==='Temperature'){
      const c=a==='K'?n-273.15:a==='°F'?(n-32)*5/9:n;
      value=b==='K'?c+273.15:b==='°F'?c*1.8+32:c;
    }else if(types.value==='Currency'&&a!==b){
      const data=await webData('https://api.frankfurter.dev/v1/latest?base='+a+'&symbols='+b);
      value=n*data.rates[b];date=' · Frankfurter '+data.date;
    }
    box.textContent=n+' '+a+' = '+value.toLocaleString(undefined,{maximumFractionDigits:6})+' '+b+date;
  });
  const word=field('Word or text','Enter a word or phrase');
  const langs={en:'English',hi:'Hindi',es:'Spanish',fr:'French',ja:'Japanese',de:'German',zh:'Chinese',pt:'Portuguese',bn:'Bengali',ar:'Arabic',ko:'Korean'};
  const source=options(langs,'Source language'),target=options({define:'Definition',...langs},'Translate to');
  tool('language',[word,source,target],'Look up',async box=>{
    const value=encodeURIComponent(word.value.trim());
    if(target.value==='define'){
      if(source.value!=='en')throw Error('Definitions use English. Choose a translation language.');
      const [entry]=await webData('https://api.dictionaryapi.dev/api/v2/entries/en/'+value);
      box.textContent=entry.meanings.slice(0,3).map(m=>m.partOfSpeech+' · '+m.definitions[0].definition).join('\n');
    }else{
      if(source.value===target.value)throw Error('Choose two different languages.');
      const data=await webData('https://api.mymemory.translated.net/get?q='+value+'&langpair='+source.value+'%7C'+target.value);
      box.textContent=data.responseData?.translatedText || data.responseDetails || 'No translation found.';
    }
  });
  $('language').append(element('small','muted','DictionaryAPI · MyMemory. Avoid private text.'));
  const feed=field('RSS or Atom feed','HTTPS feed URL',osRead('rss','https://hnrss.org/frontpage'));
  tool('reader',[feed],'Read',async box=>{
    const url=safeLink(feed.value);
    if(!url?.startsWith('https://'))throw Error('Use a public HTTPS feed.');
    await allowSite(url);
    const xml=new DOMParser().parseFromString(await webData(url,false),'application/xml');
    const items=[...xml.querySelectorAll('item,entry')].slice(0,12);
    if(!items.length)throw Error('No RSS or Atom items found.');
    osWrite('rss',url);box.replaceChildren();
    for(const item of items){
      const link=item.querySelector('link');
      box.append(outLink(item.querySelector('title')?.textContent || 'Article',link?.getAttribute('href')||link?.textContent));
    }
  });
  $('speedTest').append(element('small','muted','Cloudflare · 5 MB download estimate'));
  tool('speedTest',[],'Test download',async box=>{
    const start=performance.now();
    const response=await fetch('https://speed.cloudflare.com/__down?bytes=5000000',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(30000)});
    const bytes=(await response.arrayBuffer()).byteLength;
    if(!response.ok || bytes!==5000000)throw Error('Incomplete test. Try again.');
    box.textContent=(bytes*.008/(performance.now()-start)).toFixed(1)+' Mbps · download';
  });
  const device=element('div','os-result');$('deviceInfo').append(device);
  let battery;
  function deviceUpdate(){device.textContent=[battery?Math.round(battery.level*100)+'% · '+(battery.charging?'Charging':'On battery'):'Battery unavailable',navigator.hardwareConcurrency+' logical processors',screen.width+' × '+screen.height+' display',navigator.onLine?'Online':'Offline'].join('\n');}
  deviceUpdate();
  if(navigator.getBattery)navigator.getBattery().then(b=>{battery=b;deviceUpdate();b.onlevelchange=b.onchargingchange=deviceUpdate;}).catch(()=>{});
  window.addEventListener('online',deviceUpdate);window.addEventListener('offline',deviceUpdate);
  const stats=element('div','os-result');
  $('usageStats').append(stats,button('Tracking settings',()=>{openDialog('settings');showPage('desktop');}));
  async function usage(){
    const data=await storage?.get(['tracking','usage']);
    const counts=data?.usage?.day===new Date().toDateString()?Object.entries(data.usage.counts):[];
    stats.textContent=!data?.tracking?'Tracking off':counts.length?'Today · '+counts.reduce((n,[,m])=>n+m,0)+' min\n'+counts.sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>k.slice(5)+' · '+n+' min').join('\n'):'No active minutes recorded today.';
  }
  usage();storage?.onChanged.addListener(c=>{if(c.usage||c.tracking)usage();});
});

dashboardReady.then(()=>{
  const input=field('Public Google Calendar ID','Public calendar ID',osRead('gcal',''));
  const box=tool('googleAgenda',[input],'Connect',()=>embed(input.value.trim()));
  function embed(id){
    if(!id.includes('@'))throw Error('Use a public calendar ID, usually an email address.');
    const frame=element('iframe');
    frame.title='Google Calendar';frame.loading='lazy';frame.referrerPolicy='no-referrer';
    frame.src='https://calendar.google.com/calendar/embed?mode=AGENDA&showTitle=0&showNav=0&showPrint=0&src='+encodeURIComponent(id);
    box.replaceChildren(frame,button('Disconnect',()=>{osWrite('gcal','');input.value='';box.replaceChildren();}));
    osWrite('gcal',id);
  }
  if(input.value && state.layout.flat().includes('googleAgenda'))embed(input.value);
  const upload=element('input');upload.type='file';upload.accept='.ics';upload.hidden=true;
  const status=element('small','muted','Public calendar or local .ics file. Imports individual events only.');
  $('googleAgenda').append(status,upload,button('Import .ics',()=>upload.click()),outLink('Open Google Calendar','https://calendar.google.com/'));
  upload.onchange=async()=>{
    const file=upload.files[0];upload.value='';
    if(!file || file.size>4000000){status.textContent='Choose a calendar under 4 MB.';return;}
    const text=(await file.text()).replace(/\r?\n[ \t]/g,'');
    const events=structuredClone(state.calendarEvents);
    let count=0,skipped=0;
    for(const [,block] of text.matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)){
      const title=block.match(/^SUMMARY[^:]*:(.+)$/m)?.[1]?.trim().slice(0,160);
      const start=block.match(/^DTSTART[^:]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)/m) || block.match(/^DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/m);
      if(!start||!title||/^RRULE|^STATUS:CANCELLED/m.test(block)){skipped++;continue;}
      const [,y,m,d,h,min,z]=start;
      const date=new Date(y+'-'+m+'-'+d+'T'+(h||'00')+':'+(min||'00')+(z||''));
      if(!Number.isFinite(+date))continue;
      const label=(h?date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' ':'')+title;
      const day=events[calendarKey(date)]??=[];
      if(!day.includes(label)){day.push(label);count++;}
    }
    if(!count || confirm('Add '+count+' events to the local calendar? '+skipped+' skipped. Non-UTC times use the displayed wall time.')){
      if(count && !await save('calendarEvents',events))return;
      document.dispatchEvent(new Event('calendar-change'));
      status.textContent=count+' added · '+skipped+' skipped';
    }
  };
});
