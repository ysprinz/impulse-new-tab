'use strict';
const api=chrome;
api.commands.onCommand.addListener(async name=>{
  if(name!=='palette')return;
  const [tab]=await api.tabs.query({active:true,lastFocusedWindow:true});
  if(tab?.id) {
    try { if(await api.runtime.sendMessage({palette:tab.id}))return; } catch {}
  }
  await api.tabs.create({url:api.runtime.getURL('index.html#commands')});
});
async function bell(text){
  if(await api.permissions.contains({permissions:['notifications']}))
    await api.notifications.create({type:'basic',iconUrl:'assets/extension/128.png',title:'Impulse',message:text});
}
api.alarms.onAlarm.addListener(async ({name})=>{
  if(name==='timer') return bell('Your timer is complete.');
  if(name!=='usage')return;
  const {tracking}=await api.storage.local.get('tracking');
  if(!tracking || !await api.permissions.contains({permissions:['tabs','idle']}))return;
  if(await api.idle.queryState(120)!=='active')return;
  const win=await api.windows.getLastFocused();
  if(!win.focused || win.incognito)return;
  const [tab]=await api.tabs.query({active:true,windowId:win.id});
  if(!/^https?:/.test(tab?.url))return;
  const key='site:'+new URL(tab.url).hostname;
  const day=new Date().toDateString();
  const {usage}=await api.storage.local.get('usage');
  const data=usage?.day===day?usage:{day,counts:{}};
  data.counts[key]=(data.counts[key]||0)+1;
  await api.storage.local.set({usage:data});
});
api.runtime.onStartup.addListener(async()=>{
  const {tracking,timerEnd}=await api.storage.local.get(['tracking','timerEnd']);
  if(tracking)api.alarms.create('usage',{periodInMinutes:1});
  if(timerEnd>Date.now())api.alarms.create('timer',{when:timerEnd});
});
