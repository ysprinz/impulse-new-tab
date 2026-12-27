'use strict';
dashboardReady.then(async () => {
  const api = globalThis.browser || globalThis.chrome;
  if (!api?.scripting?.executeScript || !api.tabs || !api.permissions) return;
  const access = {origins:['https://*/*','http://*/*']};
  const panel = $('music'), enabled = $('music-enabled'), seek = $('seek');
  $('music-options').hidden = false;
  enabled.checked = localRead('music-enabled') !== false;
  let commanding = false, connected = false, current, busy = false, editing = false, revision = 0;
  function syncWidget() {
    enabled.checked = state.layout.flat().includes('music');
    enabled.disabled = state.locked;
    if (!enabled.checked) {
      revision++;
      current=null;
      panel.hidden=true;
    } else refresh();
  }
  document.addEventListener('widgets-changed',syncWidget);
  syncWidget();
  async function permission() {
    connected = await api.permissions.contains(access);
    $('music-access').textContent = connected ? 'Disconnect player' : 'Connect player';
    revision++;
    if (!connected) current = null;
    refresh();
  }
  async function connect() {
    try {
      if (connected) await api.permissions.remove(access);
      else if (!await api.permissions.request(access)) {
        notify('Using basic tab controls.');
        return;
      } else {
        if (!enabled.checked && !state.locked) placeWidget('music',0,1);
      }
      await permission();
    } catch { notify('Check site access in your browser extension settings.'); }
  }
  $('music-access').onclick = $('music-connect').onclick = connect;
  enabled.onchange = () => {
    if (state.layout.flat().length===1 && !enabled.checked) { enabled.checked=true; return; }
    placeWidget('music',enabled.checked ? 0 : null,1);
  };
  api.permissions.onRemoved.addListener(permission);
  api.permissions.onAdded.addListener(permission);

  // Runs inside a media frame. Only return display metadata and timing.
  async function media(action, index, value) {
    const meta = navigator.mediaSession?.metadata;
    // Spotify's web player often keeps its audio outside the DOM.
    const find = key => document.querySelector('[data-testid="'+key+'"]');
    const play = find('control-button-playpause');
    if (play && (location.hostname==='open.spotify.com' || find('now-playing-widget'))) {
      const prev = find('control-button-skip-back');
      const next = find('control-button-skip-forward');
      const controls = {toggle:play,previous:prev,next};
      if (action!=='read') {
        controls[action]?.click();
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      const image = document.querySelector('[data-testid="now-playing-widget"] img,footer img[data-testid="cover-art-image"],footer img') || find('cover-art-image');
      const title = find('context-item-link')?.textContent || meta?.title || document.title;
      const artist = find('context-item-info-artist')?.textContent || meta?.artist || 'Spotify';
      const label = play.getAttribute('aria-label') || '';
      return {index:0,title,artist,art:meta?.artwork?.at(-1)?.src || image?.currentSrc || image?.src || '',
        paused:/^play$/i.test(label) || (!/^pause$/i.test(label) && navigator.mediaSession?.playbackState==='paused'),
        transport:true,previous:!!prev && !prev.disabled,next:!!next && !next.disabled,time:0,duration:0};
    }
    const items = [...document.querySelectorAll('audio,video')];
    // Web components can keep their media inside open shadow trees.
    if (!items.some(m => !m.paused && !m.muted) || index >= items.length) {
      const roots = [document];
      for (const parent of roots) {
        for (const node of parent.querySelectorAll('*')) {
          if (!node.shadowRoot) continue;
          roots.push(node.shadowRoot);
          items.push(...node.shadowRoot.querySelectorAll('audio,video'));
        }
      }
    }
    const playing = items.find(m=>!m.paused && !m.muted && m.volume>0 && !m.ended);
    const m = (action==='read' && playing) || items[index];
    if (!m || m.ended || m.readyState<1) {
      if (action==='read' && meta?.title) return {basic:true,title:meta.title,artist:meta.artist || location.hostname,art:meta.artwork?.at(-1)?.src || '',duration:0};
      return null;
    }
    if (action==='toggle') {
      if (m.paused) await m.play();
      else m.pause();
    }
    const duration = Number.isFinite(m.duration) ? m.duration : 0;
    if (action==='seek' && duration) m.currentTime = Math.min(duration,Math.max(0,value));
    return {index:items.indexOf(m),title:(meta?.title || m.title || document.title || location.hostname).slice(0,160),
      artist:(meta?.artist || location.hostname).slice(0,100),art:meta?.artwork?.at(-1)?.src || m.poster || '',
      paused:m.paused,time:m.currentTime,duration};
  }
  async function inspect(id,action='read',value=null) {
    const last = current?.id===id && !current.basic ? current : null;
    const target = action==='read' ? {tabId:id,allFrames:true} : {tabId:id,frameIds:[last.frameId]};
    const request = {target,func:media,args:[action,last?.index ?? -1,value]};
    let frames;
    try { frames = await api.scripting.executeScript({...request,world:'MAIN'}); }
    catch (error) {
      if (action !== 'read') throw error;
      frames = await api.scripting.executeScript(request);
    }
    const found = frames.find(f=>f.result && !f.result.basic && !f.result.paused) ||
      frames.find(f=>f.result && f.frameId===last?.frameId) || frames.find(f=>f.result?.basic);
    return found && {...found.result,frameId:found.frameId,id};
  }
  const clock = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  const art = $('cover').querySelector('img');
  const wash = $('art-wash');
  const paint = wash.getContext('2d');
  function clearCover() {
    art.hidden=true;
    panel.classList.remove('with-art');
  }
  art.onerror = clearCover;
  art.onload = () => {
    if (!art.naturalWidth || !art.dataset.url) return;
    art.hidden=false;
    // Downsample directly for display. No pixel readback or extra artwork request.
    if (!paint) return;
    paint.clearRect(0,0,wash.width,wash.height);
    paint.imageSmoothingQuality='high';
    paint.drawImage(art,0,0,wash.width,wash.height);
    panel.classList.add('with-art');
  };
  function render(track) {
    current = track;
    panel.hidden = !track;
    if (!track) return;
    $('music-connect').hidden = connected || !track.basic;
    panel.querySelector('.playback').hidden = !!track.basic;
    $('tab-controls').hidden = !track.basic;
    $('tab-sound').textContent = track.muted ? 'Unmute tab' : 'Mute tab';
    $('transport').hidden = false;
    panel.classList.toggle('paused',track.paused);
    $('music-status').textContent = track.basic ? (track.muted ? 'Tab muted' : 'Browser audio') : track.paused ? 'Paused' : 'Now playing';
    $('track-name').title = $('track-name').textContent = track.title;
    $('artist').title = $('artist').textContent = track.artist;
    const src = /^https:\/\//i.test(track.art) ? track.art : '';
    if (src !== art.dataset.url) {
      clearCover();
      art.dataset.url=src;
      if (src) art.src=src;
      else art.removeAttribute('src');
    }
    const label = track.paused?'Play':'Pause';
    if ($('play-toggle').title!==label) {
      $('play-toggle').title=label;
      $('play-toggle').setAttribute('aria-label',label);
      $('play-toggle').classList.toggle('resume',track.paused);
    }
    $('previous-track').hidden=$('next-track').hidden=!track.transport;
    $('previous-track').disabled=!track.previous;
    $('next-track').disabled=!track.next;
    $('back-ten').hidden=$('next-ten').hidden=!!track.transport;
    $('timeline').hidden = !track.duration;
    $('back-ten').disabled = $('next-ten').disabled = !track.duration;
    if (!editing && track.duration) {
      seek.max=track.duration;
      seek.value=track.time;
      $('elapsed').textContent=clock(track.time);
      $('length').textContent=clock(track.duration);
    }
  }
  async function refresh() {
    if (busy || commanding || document.hidden || !enabled.checked || editing) return;
    busy=true;
    const version=revision;
    try {
      const tabs=(await api.tabs.query({audible:true})).filter(tab=>tab.incognito===Boolean(api.extension?.inIncognitoContext));
      if(version!==revision) return;
      const active = tabs[0];
      function basic(tab) {
        return {basic:true,id:tab.id,title:tab.title || 'Audio playing in another tab',
          artist:connected ? 'Tab controls only' : 'Connect for playback controls',
          muted:!!tab.mutedInfo?.muted,art:'',duration:0};
      }
      if (!active && current?.basic && current.muted) {
        const tab=await api.tabs.get(current.id).catch(()=>null);
        if (version===revision) render(tab?.mutedInfo?.muted ? basic(tab) : null);
        return;
      }
      if (active && (!current || (current.basic && current.id!==active.id))) render(basic(active));
      const ids=tabs.filter(t=>connected || /^https?:/.test(t.url || '')).map(t=>t.id);
      if(current && !current.basic && !ids.includes(current.id)) ids.push(current.id);
      const tracks=await Promise.all(ids.map(id=>Promise.race([
        inspect(id).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),950))
      ])));
      if(version===revision && enabled.checked) {
        for (const track of tracks) if (track?.basic) track.muted=!!tabs.find(t=>t.id===track.id)?.mutedInfo?.muted;
        render(tracks.find(t=>t && !t.basic && !t.paused) || (active ? tracks.find(t=>t?.id===active.id) || basic(active) : tracks.find(Boolean)));
      }
    } finally {busy=false;}
  }
  async function command(action,value) {
    if(!current || current.basic || commanding) return;
    commanding=true;
    const version=++revision;
    try {
      const result=await inspect(current.id,action,value);
      if(version===revision) render(result);
    } catch {notify('Open the playing tab to resume playback.');}
    finally {commanding=false;}
  }
  $('play-toggle').onclick=()=>command('toggle');
  $('previous-track').onclick=()=>command('previous');
  $('next-track').onclick=()=>command('next');
  $('back-ten').onclick=()=>command('seek',current.time-10);
  $('next-ten').onclick=()=>command('seek',current.time+10);
  $('cover').onclick=async()=>{
    try {
      const tab=await api.tabs.update(current.id,{active:true});
      await api.windows.update(tab.windowId,{focused:true});
    } catch { refresh(); }
  };
  $('tab-open').onclick=()=>$('cover').click();
  $('tab-sound').onclick=async()=>{
    if (!current?.basic) return;
    const version=++revision;
    try {
      const tab=await api.tabs.update(current.id,{muted:!current.muted});
      if (version===revision) render({...current,muted:tab.mutedInfo.muted});
    } catch {notify('This tab is no longer available.');}
  };
  seek.oninput=()=>{editing=true;$('elapsed').textContent=clock(seek.valueAsNumber);};
  seek.onchange=()=>{editing=false;command('seek',seek.valueAsNumber);};
  seek.onblur=seek.onpointercancel=()=>editing=false;
  document.addEventListener('visibilitychange',refresh);
  api.tabs.onUpdated.addListener((id,change)=>{
    if ('audible' in change || (id===current?.id && 'mutedInfo' in change)) refresh();
  });
  api.tabs.onRemoved.addListener(id=>{if (current?.id===id) refresh();});
  setInterval(refresh,1100);
  await permission();
});
