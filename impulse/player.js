'use strict';
dashboardReady.then(async () => {
  const api = globalThis.browser || globalThis.chrome;
  if (!api?.scripting?.executeScript || !api.tabs || !api.permissions) return;
  const access = {origins:['https://*/*','http://*/*']};
  const panel = $('music'), enabled = $('music-enabled'), seek = $('seek');
  $('music-options').hidden = false;
  enabled.checked = localRead('music-enabled') !== false;
  let preferred=null;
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
      const volume=document.querySelector('[data-testid="volume-bar"] input[type=range],input[data-testid="volume-bar"]');
      if(action==='volume' && volume){
        const max=Number(volume.max)||1;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(volume,value*max);
        for(const type of ['input','change'])volume.dispatchEvent(new Event(type,{bubbles:true}));
      }
      const controls = {toggle:play,previous:prev,next};
      if (action!=='read') {
        controls[action]?.click();
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      const image = document.querySelector('[data-testid="now-playing-widget"] img,footer img[data-testid="cover-art-image"],footer img') || find('cover-art-image');
      const title = find('context-item-link')?.textContent || meta?.title || document.title;
      const artist = find('context-item-info-artist')?.textContent || meta?.artist || 'Spotify';
      const label = (play.getAttribute('aria-label') || '').trim();
      const playback=navigator.mediaSession?.playbackState;
      const running=[...document.querySelectorAll('audio,video')].some(el=>!el.paused && !el.ended && !el.muted && el.volume>0 && el.readyState>=2);
      return {index:0,title,artist,art:meta?.artwork?.at(-1)?.src || image?.currentSrc || image?.src || '',
        paused:!running && playback!=='playing' && (/^play$/i.test(label) || (!/^pause$/i.test(label) && playback==='paused')),
        transport:true,volume:volume?Number(volume.value)/(Number(volume.max)||1):null,previous:!!prev && !prev.disabled,next:!!next && !next.disabled,time:0,duration:0};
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
    if(action==='volume'){m.volume=value;m.muted=false;}
    const duration = Number.isFinite(m.duration) ? m.duration : 0;
    if (action==='seek' && duration) m.currentTime = Math.min(duration,Math.max(0,value));
    return {index:items.indexOf(m),title:(meta?.title || m.title || document.title || location.hostname).slice(0,160),
      artist:(meta?.artist || location.hostname).slice(0,100),art:meta?.artwork?.at(-1)?.src || m.poster || '',
      volume:m.volume,paused:m.paused,time:m.currentTime,duration};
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
    $('record').firstElementChild.hidden=true;
    panel.classList.remove('with-art');
  }
  art.onerror = clearCover;
  art.onload = () => {
    if (!art.naturalWidth || !art.dataset.url) return;
    art.hidden=false;
    if($('stage').open)showRecord();
    // Downsample directly for display. No pixel readback or extra artwork request.
    if (!paint) return;
    paint.clearRect(0,0,wash.width,wash.height);
    paint.imageSmoothingQuality='high';
    paint.drawImage(art,0,0,wash.width,wash.height);
    panel.classList.add('with-art');
  };
  // Preserve mounted GlassButton surfaces while polling the same track.
  function caption(id,text) {
    const button=$(id);
    if(button.textContent!==text)button.textContent=text;
  }
  function render(track) {
    current = track;
    panel.hidden = !track;
    if (!track) {if($('stage').open)$('stage').close();return;}
    $('expand-player').hidden=!osPrefs.expanded;
    $('sound-row').hidden=!osPrefs.expanded&&!osPrefs.sound&&!osPrefs.sources;
    $('audio-source').hidden=!osPrefs.sources || $('audio-source').options.length<2;
    $('volume').hidden=!osPrefs.sound || !Number.isFinite(track.volume);
    if(!$('volume').hidden && document.activeElement!==$('volume'))$('volume').value=track.volume*100;
    caption('mute-audio',track.muted?'Unmute':'Mute');
    $('mute-audio').hidden=!osPrefs.sound || !!track.basic;
    $('stage').classList.toggle('stopped',!!track.paused);
    $('stage').querySelector('h2').textContent=track.title;
    $('stage').querySelector('p').textContent=track.artist;
    caption('stage-play',track.basic?track.muted?'Unmute':'Mute':track.paused?'Play':'Pause');
    caption('stage-back',track.transport?'Previous':'−10 s');
    caption('stage-next',track.transport?'Next':'+10 s');
    $('stage-back').disabled=track.transport?!track.previous:!track.duration;
    $('stage-next').disabled=track.transport?!track.next:!track.duration;
    $('music-connect').hidden = connected || !track.basic;
    panel.querySelector('.playback').hidden = !!track.basic;
    $('tab-controls').hidden = !track.basic;
    caption('tab-sound',track.muted ? 'Unmute tab' : 'Mute tab');
    $('transport').hidden = false;
    panel.classList.toggle('paused',track.paused===true);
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
    // A basic tab can have no paused property. Always refresh the label
    // when replacing that fallback with an actual media session.
    $('play-toggle').title=label;
    $('play-toggle').setAttribute('aria-label',label);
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
      tabs.sort((a,b)=>Number(b.id===preferred)-Number(a.id===preferred));
      const active = tabs[0];
      const sources=$('audio-source');
      const options=tabs.map(t=>[t.id,t.title||'Audio tab '+t.id]);
      if(current&&!tabs.some(t=>t.id===current.id))options.push([current.id,current.title]);
      sources.hidden=!osPrefs.sources || options.length<2;
      if(sources.dataset.items!==JSON.stringify(options)){
        sources.dataset.items=JSON.stringify(options);
        sources.replaceChildren(...options.map(([id,label])=>new Option(label,id)));
      }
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
      const ids=connected?tabs.map(t=>t.id):[];
      if(current && !current.basic && !ids.includes(current.id)) ids.push(current.id);
      const tracks=await Promise.all(ids.map(id=>Promise.race([
        inspect(id).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),950))
      ])));
      if(version===revision && enabled.checked) {
        for (const track of tracks) if (track) track.muted=!!tabs.find(t=>t.id===track.id)?.mutedInfo?.muted;
        const selected=active?.id===preferred ? tracks.find(t=>t?.id===preferred)||basic(active) :
          tracks.find(t=>t && !t.basic && !t.paused) || (active ? tracks.find(t=>t?.id===active.id) || basic(active) : tracks.find(Boolean));
        render(selected);
        if(selected)sources.value=String(selected.id);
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
    if (!current) return;
    const version=++revision;
    try {
      const tab=await api.tabs.update(current.id,{muted:!current.muted});
      if (version===revision) render({...current,muted:tab.mutedInfo.muted});
    } catch {notify('This tab is no longer available.');}
  };
  $('mute-audio').onclick=()=>$('tab-sound').click();
  document.addEventListener('looks-changed',()=>{
    if(!osPrefs.sources)preferred=null;
    if(current)render(current);
  });
  $('audio-source').onchange=e=>{preferred=Number(e.target.value);revision++;refresh();};
  $('volume').onchange=e=>command('volume',e.target.valueAsNumber/100);
  function showRecord(){
    const img=$('record').firstElementChild;
    if(!art.hidden)img.src=art.src;
    img.hidden=art.hidden;
  }
  $('expand-player').onclick=()=>{showRecord();openDialog('stage');};
  $('stage-close').onclick=()=>$('stage').close();
  $('stage-source').onclick=()=>$('cover').click();
  $('stage-play').onclick=()=>$(current.basic?'tab-sound':'play-toggle').click();
  $('stage-back').onclick=()=>$(current.transport?'previous-track':'back-ten').click();
  $('stage-next').onclick=()=>$(current.transport?'next-track':'next-ten').click();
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

(()=>{
  const stage=$('stage'),canvas=$('spectrum'),ctx=canvas.getContext('2d');
  let stream,context,frame;
  function stopSpectrum(){
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(t=>t.stop());
    context?.close();stream=context=null;
    ctx.clearRect(0,0,720,100);
    $('visualize').textContent='Visualize tab audio';
    $('viz-status').textContent='Select a tab and share tab audio for a live spectrum.';
  }
  $('visualize').onclick=async()=>{
    if(stream)return stopSpectrum();
    try{
      stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:false});
      stream.getVideoTracks().forEach(t=>t.stop());
      const [track]=stream.getAudioTracks();
      if(!track || !stage.open)throw Error();
      context=new AudioContext();
      const analyser=context.createAnalyser();
      context.createMediaStreamSource(new MediaStream([track])).connect(analyser);
      analyser.fftSize=256;
      const data=new Uint8Array(analyser.frequencyBinCount);
      track.onended=stopSpectrum;
      $('visualize').textContent='Stop visualizer';
      $('viz-status').textContent='Live spectrum · audio processed on this device';
      function draw(){
        analyser.getByteFrequencyData(data);ctx.clearRect(0,0,720,100);
        ctx.fillStyle=getComputedStyle(stage).getPropertyValue('--accent');
        for(let i=0;i<72;i++){
          const h=Math.max(3,data[i]*.38);
          ctx.beginPath();ctx.roundRect(i*10,50-h/2,6,h,3);ctx.fill();
        }
        frame=requestAnimationFrame(draw);
      }
      draw();
    }catch{stopSpectrum();$('viz-status').textContent='No shared audio. Select a browser tab with audio enabled.';}
  };
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{notify('Fullscreen unavailable.');}
  };
  stage.onclose=()=>{stopSpectrum();if(document.fullscreenElement)document.exitFullscreen();};
})();
