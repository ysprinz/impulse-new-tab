'use strict';

const $ = (id) => document.getElementById(id);
const icons = {
  sliders: 'tune',
  grid: 'dashboard',
  keyboard: 'keyboard',
  calendar: 'calendar_today',
  search: 'search',
  arrow: 'arrow_forward',
  plus: 'add',
  edit: 'edit',
  globe: 'language'
};

function icon(name) {
  if(name.startsWith('tool-'))return element('span','os-glyph',toolSpecs[name.slice(5)][1]);
  const symbol = document.createElement('span');
  if (name==='equalizer') return element('span','os-glyph','♫');
  symbol.className = 'material-symbol';
  symbol.setAttribute('aria-hidden', 'true');
  symbol.textContent = icons[name] || name;
  return symbol;
}

document.querySelectorAll('[data-icon]').forEach((item) => {
  item.append(icon(item.dataset.icon));
});

const defaultSites = [
  ['YouTube', 'https://www.youtube.com', 'youtube'],
  ['Discord', 'https://discord.com/app', 'discord'],
  ['Instagram', 'https://www.instagram.com', 'instagram'],
  ['Pinterest', 'https://www.pinterest.com', 'pinterest'],
  ['Gmail', 'https://mail.google.com', 'gmail'],
  ['Reddit', 'https://www.reddit.com', 'reddit'],
  ['WhatsApp', 'https://web.whatsapp.com', 'whatsapp'],
  ['Spotify', 'https://open.spotify.com', 'spotify'],
  ['GitHub', 'https://github.com', 'github'],
  ['Drive', 'https://drive.google.com', 'google-drive'],
  ['Maps', 'https://maps.google.com', 'google-maps'],
  ['Wikipedia', 'https://www.wikipedia.org', 'wikipedia'],
  ['Notion', 'https://www.notion.so', 'notion'],
  ['Canva', 'https://www.canva.com', 'canva']
];

const allSites = [...defaultSites,
  ['ChatGPT','https://chatgpt.com','chatgpt'],
  ['Claude','https://claude.ai','claude'],
  ['Gemini','https://gemini.google.com','gemini'],
  ['Telegram','https://web.telegram.org','telegram'],
  ['Netflix','https://www.netflix.com','netflix'],
  ['X','https://x.com','x'],
  ['Twitch','https://www.twitch.tv','twitch'],
  ['LinkedIn','https://www.linkedin.com','linkedin'],
  ['Slack','https://app.slack.com','slack'],
  ['Figma','https://www.figma.com','figma'],
  ['Trello','https://trello.com','trello'],
  ['Docs','https://docs.google.com/document/','docs'],
  ['Sheets','https://sheets.google.com','sheets'],
  ['Meet','https://meet.google.com','meet'],
  ['Outlook','https://outlook.live.com','outlook'],
  ['YT Music','https://music.youtube.com','youtube-music'],
  ['Facebook','https://www.facebook.com','facebook'],
  ['Amazon','https://www.amazon.com','amazon'],
  ['Duolingo','https://www.duolingo.com','duolingo'],
  ['Dropbox','https://www.dropbox.com','dropbox'],
  ['SoundCloud','https://soundcloud.com','soundcloud'],
  ['Bluesky','https://bsky.app','bluesky'],
  ['Zoom','https://zoom.us','zoom']
];

function siteHost(url) {
  return new URL(url).hostname.replace(/^www\./, '');
}

const shortcutLogos = new Map(allSites.map(([, url, logo]) => [siteHost(url), logo]));
const addedLogos = new Set(['discord', 'instagram', 'pinterest', 'whatsapp', 'spotify', 'wikipedia', 'notion', 'canva']);

const engines = {
  'Brave Search': 'https://search.brave.com/search?q=',
  'DuckDuckGo': 'https://duckduckgo.com/?q=',
  'Bing': 'https://www.bing.com/search?q=',
  'Ecosia': 'https://www.ecosia.org/search?q=',
  'Startpage': 'https://www.startpage.com/sp/search?query=',
  'Google': 'https://www.google.com/search?q='
};
const palettes = {
  Tide: ['#a8d5d0', '#c3b7e6'],
  Orchid: ['#d4bdea', '#a8cbd7'],
  Apricot: ['#f4ca9b', '#b7d5cb'],
  Fern: ['#b6d9a3', '#d9c4ad'],
  Glacier: ['#a9d9fa', '#c0c5ef'],
  Petal: ['#f0bbd0', '#edc8ae'],
  Dusk: ['#bfc8ff', '#d8b7e7'],
  Mineral: ['#b9ccca', '#dbcfb5']
};
const defaults = {
  name: '', engine: 'Brave Search', format: '24', motion: true, wall: true,
  finish:'hybrid', deviceRevision: 0, palette: 'Tide', links: null, launcherVersion: 0, autoPalette: true, wallpaper: 'original',
  weatherLocation: null, calendarEvents: {}, colorMode: 'system', backgroundBlur: 0, transparency: 8,
  sunMode:false, stacks:{}, positions:null, playerLayout:false, wikiLayout:false, layout: [['hero','music','apps'],['weather','youtube','wiki','calendar']], locked: false, presets: [],
  width: '1140', spacing: '14', scale:'56', columns:'5', gradients:true, dim:8,
  showFilter:true, labels:true, showAdd:true, numbers:true, newTab:false, searchTab:false,
  digital:true, analog:true, secondsHand:true, units:'celsius', firstDay:'0', agenda:true,
  tasks:[], zones:['America/New_York','Europe/London','Asia/Tokyo'], targetDate:null
};

let state = structuredClone(defaults);
let editing = -1;
let toastTimeout;

function localRead(key) {
  try { return JSON.parse(localStorage.getItem('impulse-' + key)); }
  catch { return null; }
}

function notify(message) {
  document.dispatchEvent(new CustomEvent('impulse-notice',{detail:message}));
  $('toast').textContent = message;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { $('toast').textContent = ''; }, 2800);
}

async function save(key, value) {
  state[key] = value;
  try {
    if (storage) await storage.set({[key]: value});
    else localStorage.setItem('impulse-' + key, JSON.stringify(value));
    $('sync').textContent = 'Saved on this device';
    return true;
  } catch {
    $('sync').textContent = 'Could not save';
    notify('Could not save on this device.');
    return false;
  }
}

const wallpaperChoices = [
  ['original', 'Original'], ['01', 'Tidal Steel'], ['02', 'Amber Current'],
  ['03', 'Violet Alloy'], ['04', 'Ocean Glass'], ['05', 'Forest Enamel'],
  ['06', 'Coral Porcelain'], ['07', 'Petrol and Gold'], ['08', 'Cobalt Silver'],
  ['09', 'Plum Ribbons'], ['10', 'Vermilion'], ['11', 'Jade Sand'],
  ['12', 'Silver Mist'], ['13', 'Indigo Rose'], ['14', 'Bronze Wave'],
  ['15', 'Ice Blue'], ['16', 'Graphite'], ['17', 'Copper Emerald'],
  ['18', 'Sunset Glass'], ['19', 'Lilac Haze'], ['20', 'Midnight Navy']
];

function wallpaperPath(id) {
  return id === 'original' ? 'wallpaper.webp' : 'assets/wallpapers/' + id + '.webp';
}

let paletteVersion = 0;
let currentWallpaper;

function replayMotion(element, animation) {
  element.classList.remove(animation);
  void element.offsetWidth;
  element.classList.add(animation);
}

function setPalette(accent, soft) {
  const style = document.documentElement.style;
  style.setProperty('--accent', accent);
  style.setProperty('--soft', soft);

}

async function wallpaperPalette(path) {
  // Preselected teal and lilac tones for the original artwork's steel and enamel.
  if (path === 'wallpaper.webp') return palettes.Tide;
  const image = new Image();
  image.src = path;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d', {willReadFrequently: true});
  context.drawImage(image, 0, 0, 32, 32);
  const pixels = context.getImageData(0, 0, 32, 32).data;
  const buckets = Array(12).fill(0);
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const high = Math.max(r, g, b);
    const low = Math.min(r, g, b);
    const delta = high - low;
    if (delta < 18 || high < 45) continue;
    const sector = high === r ? (g - b) / delta : high === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    const bucket = Math.floor(((sector + 6) % 6) * 2);
    buckets[bucket] += delta;
  }
  const ranked = buckets.map((weight, index) => ({weight, index})).sort((a, b) => b.weight - a.weight);
  if (!ranked[0].weight) return ['#c7cfd2', '#b8c4cd'];
  const primary = ranked[0].index * 30 + 15;
  const secondary = ranked.find(({weight, index}) =>
    weight > ranked[0].weight * .25 && Math.min(Math.abs(index - ranked[0].index), 12 - Math.abs(index - ranked[0].index)) >= 3);
  const color = (hue, saturation) => {
    const component = (n) => {
      const k = (n + hue / 30) % 12;
      const light = .77;
      const a = saturation * Math.min(light, 1 - light);
      return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
    };
    return '#' + [0, 8, 4].map(component).join('');
  };
  return [color(primary, .52), color(secondary ? secondary.index * 30 + 15 : (primary + 54) % 360, .38)];
}

const systemDark = matchMedia('(prefers-color-scheme: dark)');

function applyAppearance() {
  const root = document.documentElement;
  const light = state.sunMode && state.weatherLocation ? daylight() : state.colorMode === 'light' || (state.colorMode === 'system' && !systemDark.matches);
  root.classList.toggle('light-mode', light);
  root.style.setProperty('--background-blur', state.backgroundBlur + 'px');
  root.style.setProperty('--panel-opacity', (100 - state.transparency) + '%');
  for (const mode of document.querySelectorAll('[data-mode]')) mode.setAttribute('aria-pressed', mode.dataset.mode === state.colorMode);
  $('backgroundBlur-value').value = state.backgroundBlur + ' px';
  $('transparency-value').value = state.transparency + '%';
}

const compactSearch = matchMedia('(max-width: 890px)');
const smallScreen = matchMedia('(max-width: 495px)');

function updateSearchLabels() {
  const label = 'Search with ' + state.engine + ' or enter an address';
  $('query').title = label;
  $('query').placeholder = smallScreen.matches ? 'Search or type URL' :
    compactSearch.matches ? 'Search with ' + state.engine : label;
  $('filter').placeholder = compactSearch.matches ? 'Filter' : 'Filter shortcuts';
}

let startupColors;
function applyTheme() {
  const version = ++paletteVersion;
  $('device-status').textContent='';
  const custom = state.wallpaper==='device' && deviceURL;
  $('device-use').setAttribute('aria-pressed',String(Boolean(custom)));
  const path = custom || wallpaperPath(wallpaperChoices.some(([id]) => id === state.wallpaper) ? state.wallpaper : 'original');
  const style = document.documentElement.style;
  style.setProperty('--wallpaper-image', 'url("' + path + '")');
  if (currentWallpaper && currentWallpaper !== path) {
    replayMotion(document.querySelector('.wallpaper'), 'wallpaper-reveal');
  }
  currentWallpaper = path;
  const key = custom ? 'device-' + state.deviceRevision : path;
  const cached = localRead('palette-cache');
  if (state.autoPalette && cached?.key === key) {
    setPalette(...cached.colors);
  } else if (state.autoPalette) {
    startupColors = wallpaperPalette(path).then(colors => {
      if (version !== paletteVersion) return;
      setPalette(...colors);
      try { localStorage.setItem('impulse-palette-cache', JSON.stringify({key, colors})); } catch {}
    }).catch(() => setPalette(...palettes.Tide));
  } else setPalette(...(palettes[state.palette] || palettes.Tide));
  document.documentElement.classList.toggle('no-wall', !state.wall);
  document.documentElement.classList.toggle('no-motion', !state.motion);
  $('wall-name').textContent = state.wall ? custom ? 'My wallpaper' : wallpaperChoices.find(([id]) => id === state.wallpaper)?.[1] : 'Wallpaper off';
  updateSearchLabels();
  $('autoPalette').checked = state.autoPalette;
  $('manualPalette').checked = !state.autoPalette;
  for (const button of $('palettes').children) {
    button.setAttribute('aria-pressed', !state.autoPalette && button.title === state.palette);
  }
  for (const button of $('wallpaper-grid').children) {
    button.setAttribute('aria-pressed', button.dataset.wallpaper === state.wallpaper);
  }
}

let deviceURL, deviceVersion=0;
function wallpaperStore(action,blob,key='device') {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('impulse-wallpapers',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('images');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction('images',action==='get'?'readonly':'readwrite');
      const store=tx.objectStore('images');
      const op=action==='put'?store.put(blob,key):store[action](key);
      tx.oncomplete=()=>{db.close();resolve(op.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}
async function loadDevice() {
  const version=++deviceVersion;
  let blob;
  try { if (state.deviceRevision) blob=await wallpaperStore('get'); }
  catch { $('device-status').textContent='Could not read the saved image.'; }
  if (version!==deviceVersion) return;
  if (deviceURL) URL.revokeObjectURL(deviceURL);
  deviceURL=blob?URL.createObjectURL(blob):null;
  $('device-saved').hidden=!blob;
  if (blob) $('device-preview').src=deviceURL;
  else $('device-preview').removeAttribute('src');
  $('device-pick').textContent=blob?'Replace image':'Choose image';
}
async function changeDevice(file) {
  const status=$('device-status');
  const pick=$('device-pick'), remove=$('device-remove');
  pick.disabled=remove.disabled=true;
  try {
    if (file) {
      status.textContent='Preparing wallpaper…';
      if (file.size>40*1024*1024 || !/^image\/(jpeg|png|webp|avif)$/i.test(file.type) && !/\.(jpe?g|png|webp|avif)$/i.test(file.name)) {
        status.textContent='Choose a JPG, PNG, WebP or AVIF image up to 40 MB.';
        return;
      }
      const bitmap=await createImageBitmap(file);
      const scale=Math.min(1,4096/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.94));
      if (!blob) throw Error();
      await wallpaperStore('put',blob);
    } else await wallpaperStore('delete');
    await save('deviceRevision',file?Date.now():0);
    await loadDevice();
    if (file) {
      await save('wallpaper','device');
      await save('wall',true);
      $('wall').checked=true;
    } else if (state.wallpaper==='device') await save('wallpaper','original');
    applyTheme();
    status.textContent=file?'Wallpaper saved on this device.':'Saved copy removed.';
  } catch {status.textContent='Could not save this change. Check the image and available storage.';}
  finally {pick.disabled=remove.disabled=false;}
}
async function setupDevice() {
  $('device-pick').onclick=()=>$('device-file').click();
  $('device-file').onchange=e=>{
    const file=e.target.files[0];
    e.target.value='';
    if (file) changeDevice(file);
  };
  $('device-remove').onclick=()=>changeDevice(null);
  $('device-use').onclick=()=>{
    save('wallpaper','device');
    save('wall',true);
    $('wall').checked=true;
    applyTheme();
  };
  if (state.wallpaper === 'device') await loadDevice();
  else if (state.deviceRevision) void loadDevice();
  const overlay=$('file-drop');
  function hideDrop() { overlay.hidden=true; }
  for (const name of ['dragenter','dragover']) document.addEventListener(name,event=>{
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    const host=document.querySelector('dialog:modal:last-of-type') || document.querySelector('dialog[open]') || document.body;
    if (overlay.parentNode!==host) host.append(overlay);
    overlay.hidden=false;
    event.dataTransfer.dropEffect='copy';
  });
  document.addEventListener('dragleave',e=>{if (!e.relatedTarget) hideDrop();});
  window.addEventListener('blur',hideDrop);
  document.addEventListener('drop',async event=>{
    hideDrop();
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    if ($('device-pick').disabled) return;
    const files=event.dataTransfer.files;
    if (files.length!==1) $('device-status').textContent='Drop one image at a time.';
    else if (files[0].type.startsWith('video/')) {await setMovie(files[0]);return;}
    else await changeDevice(files[0]);
    if (!$('settings').open) notify($('device-status').textContent);
    else showPage('background');
  });
}

function initWallpapers() {
  for (const [id, name] of wallpaperChoices) {
    const choice = button(name, () => {
      save('wallpaper', id);
      save('wall', true);
      $('wall').checked = true;
      applyTheme();
    });
    choice.dataset.wallpaper = id;
    const preview = new Image();
    preview.src = wallpaperPath(id);
    preview.loading = 'lazy';
    preview.alt = '';
    choice.prepend(preview);
    $('wallpaper-grid').append(choice);
  }
  $('open-wallpapers').addEventListener('click', () => {
    showPage('background');
  });
}

function buildClock() {
  const outline = [];
  for (let i = 0; i < 360; i++) {
    const angle = i * Math.PI / 180;
    const radius = 94 + 4 * Math.cos(angle * 12);
    outline.push([Math.cos(angle) * radius, Math.sin(angle) * radius].join(','));
  }
  $('face').setAttribute('d', 'M' + outline.join('L') + 'Z');
  for (let i = 0; i < 12; i++) {
    const tick = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tick.setAttribute('d', i % 3 ? 'M0 -77V-74' : 'M0 -78V-68');
    tick.setAttribute('transform', 'rotate(' + i * 30 + ')');
    $('marks').append(tick);
  }
}

function updateClock() {
  const now = new Date();
  const minute = now.getMinutes() + now.getSeconds() / 60;
  $('hours').setAttribute('transform', 'rotate(' + (now.getHours() * 30 + minute / 2) + ')');
  $('minutes').setAttribute('transform', 'rotate(' + minute * 6 + ')');
  $('seconds').setAttribute('transform', 'rotate(' + now.getSeconds() * 6 + ')');
  const clock = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit', minute: '2-digit', hourCycle: state.format === '12' ? 'h12' : 'h23'
  });
  const parts = clock.formatToParts(now);
  $('clock').replaceChildren();
  for (const part of parts) {
    if (part.type === 'dayPeriod') {
      const period = document.createElement('small');
      period.textContent = part.value;
      $('clock').append(period);
    } else $('clock').append(part.value);
  }
  $('date').textContent = now.toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric'});
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const heading = $('greeting');
  const text = state.name ? greeting + ', ' + state.name + '.' : greeting + '.';
  if (heading.textContent !== text) {
    if (state.name) {
      const name = document.createElement('em');
      name.textContent = state.name + '.';
      heading.replaceChildren(greeting + ', ', name);
    } else heading.textContent = text;
  }
}

function webAddress(value) {
  const input = value.trim();
  if (!input || /\s/.test(input)) return null;
  const candidate = /^(?:[a-z][a-z\d+.-]*:\/\/|[a-z][a-z\d+.-]*:(?!\d))/i.test(input) ? input : 'https://' + input;
  try {
    const url = new URL(candidate);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function searchTarget(query) {
  const address = /^(https?:\/\/|localhost(?=[:/]|$)|\[|[^/\s]+\.[^/\s]+)/i.test(query) && webAddress(query);
  return address || (engines[state.engine] || engines['Brave Search']) + encodeURIComponent(query);
}

function button(label, handler) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'pill';
  element.textContent = label;
  element.addEventListener('click', handler);
  return element;
}

function renderLinks() {
  const filter = $('filter').value.trim().toLocaleLowerCase();
  $('links').replaceChildren();
  state.links.forEach(([name, url], index) => {
    const host = siteHost(url);
    if (filter && !name.toLocaleLowerCase().includes(filter) && !host.includes(filter)) return;
    const tile = document.createElement('a');
    tile.className = 'tile';
    tile.href = url;
    tile.draggable = false;
    if (!filter) draggable(tile,'tile',index,from=>{
      const links=[...state.links];
      links.splice(index,0,links.splice(from,1)[0]);
      changeLinks(links);
    });
    tile.setAttribute('aria-label',name);
    if (state.newTab) { tile.target='_blank'; tile.rel='noopener'; }
    tile.title = name;
    if (state.numbers && index < 9) {
      const key = document.createElement('kbd');
      key.textContent = index + 1;
      key.setAttribute('aria-hidden', 'true');
      tile.append(key);
    }
    const badge = document.createElement('span');
    badge.className = 'tile-icon';
    const logo = shortcutLogos.get(host);
    if (logo) {
      const image = new Image();
      image.draggable=false;
      image.alt = '';
      image.src = 'assets/app-store/' + logo + '.webp';
      image.width = image.height = 56;
      badge.classList.add('brand-icon');
      // Apple's Mac files include more transparent space around the artwork.
      if (logo === 'whatsapp' || logo === 'canva') image.className = 'mac-artwork';
      badge.append(image);
    } else {
      badge.append(icon('globe'));
    }
    const label = document.createElement('span');
    label.textContent = name;
    tile.append(badge, label);
    $('links').append(tile);
  });
  $('empty-links').textContent = filter ? 'No matching shortcuts.' : 'No pinned sites yet.';
  $('empty-links').hidden = $('links').childElementCount > 0;
  $('add-site').hidden = state.locked || !state.showAdd || state.links.length>=48;
}

function resetEditor() {
  editing = -1;
  $('link-form').reset();
  $('link-url').setCustomValidity('');
  $('save-link').textContent = 'Add shortcut';
  $('cancel-edit').hidden = true;
  $('link-form').hidden = state.links.length >= 48;
}

function changeLinks(links) {
  if (state.locked) return;
  save('links', links);
  renderLinks();
  renderEditor();
  renderLibrary();
}

function renderEditor() {
  resetEditor();
  $('link-list').replaceChildren();
  state.links.forEach(([name, url], index) => {
    const row = document.createElement('div');
    row.className = 'link-row';
    const label = document.createElement('span');
    label.textContent = name;
    label.title = url;
    const move = to => {
      if (state.locked) return;
      const links = [...state.links];
      links.splice(to,0,links.splice(index,1)[0]);
      changeLinks(links);
      $('link-list').children[to].querySelector('button:not(:disabled)').focus();
    };
    draggable(row,'link',index,from => {
      const links = [...state.links];
      links.splice(index,0,links.splice(from,1)[0]);
      changeLinks(links);
    });
    const up = control('arrow_upward','Move ' + name + ' up', () => move(index-1), index===0);
    const down = control('arrow_downward','Move ' + name + ' down', () => move(index+1), index===state.links.length-1);
    const edit = control('edit','Edit ' + name, () => {
      editing = index;
      $('link-form').hidden = false;
      $('link-name').value = name;
      $('link-url').value = url;
      $('link-url').setCustomValidity('');
      $('save-link').textContent = 'Save shortcut';
      $('cancel-edit').hidden = false;
      $('link-name').focus();
    });
    const remove = control('delete_outline','Remove ' + name, () => {
      changeLinks(state.links.filter((_, position) => position !== index));
      $('link-name').focus();
    });
    row.append(icon('drag_indicator'), appImage(url), label, up, down, edit, remove);
    $('link-list').append(row);
  });
}

function openDialog(id) {
  if ($(id).open) return;
  if (id === 'editor' && state.locked) return openLayout();
  if (id === 'editor') renderEditor();
  $(id).showModal();
}

async function upgradeLauncher() {
  if (!state.links) {
    state.links = defaultSites.map(([name, url]) => [name, url]);
  } else if (!state.launcherVersion) {
    const pinnedHosts = new Set(state.links.map(([, url]) => siteHost(url)));
    const newSites = defaultSites.filter(([, url, logo]) => addedLogos.has(logo) && !pinnedHosts.has(siteHost(url)));
    state.links = [...state.links, ...newSites.map(([name, url]) => [name, url])].slice(0, 24);
  }
  if (state.launcherVersion < 2 && !state.locked) {
    if (state.links.length < 48 && !state.links.some(([,url])=>siteHost(url)==='chatgpt.com')) {
      state.links.push(['ChatGPT','https://chatgpt.com']);
    }
    if (await save('links',state.links)) await save('launcherVersion',2);
  }
}

async function init() {
  try {
    const saved = storage ? await startupPrefs ?? await storage.get(defaults) : Object.fromEntries(
      Object.keys(defaults).flatMap((key) => {
        const value = localRead(key);
        return value === null ? [] : [[key, value]];
      })
    );
    state = {...defaults, ...Object.fromEntries(Object.entries(saved).filter(([k])=>Object.hasOwn(defaults,k)))};
    if (!state.wikiLayout) {
      if (!state.locked && !state.layout.flat().includes('wiki')) {
        const lane = state.layout.find(col=>col.includes('youtube')) || state.layout[1];
        lane.splice(lane.indexOf('youtube')+1,0,'wiki');
        await save('layout',state.layout);
      }
      await save('wikiLayout',true);
    }
    if (!state.playerLayout) {
      if (!state.layout.flat().includes('music') && localRead('music-enabled') !== false) {
        const lane = state.layout.find(col=>col.includes('hero')) || state.layout.find(col=>col.length);
        lane.splice(lane.indexOf('hero')+1,0,'music');
      }
      await save('layout',state.layout);
      await save('playerLayout',true);
    }
  } catch { notify('Could not read saved preferences.'); }

  await upgradeLauncher();

  for (const [name, [accent, soft]] of Object.entries(palettes)) {
    const swatch = button(name, () => {
      save('palette', name);
      save('autoPalette', false);
      applyTheme();
    });
    swatch.className = 'swatch';
    swatch.title = name;
    swatch.setAttribute('aria-label', name);
    swatch.style.setProperty('--a', accent);
    swatch.style.setProperty('--b', soft);
    $('palettes').append(swatch);
  }

  initWallpapers();
  await setupDevice();
  compactSearch.addEventListener("change", updateSearchLabels);
  smallScreen.addEventListener("change", updateSearchLabels);
  applyAppearance();
  systemDark.addEventListener('change', applyAppearance);
  $('colorMode').value = state.colorMode;
  $('colorMode').addEventListener('change', () => {
    save('colorMode', $('colorMode').value);
    applyAppearance();
  });
  for (const key of ['backgroundBlur', 'transparency']) {
    const slider = $(key);
    slider.value = state[key];
    slider.addEventListener('input', () => {
      state[key] = slider.valueAsNumber;
      applyAppearance();
    });
    slider.addEventListener('change', () => save(key, slider.valueAsNumber));
  }

  for (const id of ['autoPalette', 'manualPalette']) {
    $(id).addEventListener('change', () => {
      save('autoPalette', id === 'autoPalette');
      applyTheme();
    });
  }
  for (const key of ['name', 'engine', 'format', 'motion', 'wall']) {
    const field = $(key);
    if (field.type === 'checkbox') field.checked = state[key];
    else field.value = state[key];
    field.addEventListener('change', () => {
      if (!field.checkValidity()) {
        field.value = state[key];
        return;
      }
      save(key, field.type === 'checkbox' ? field.checked : field.value.trim());
      applyTheme();
      updateClock();
    });
  }

  $('filter').addEventListener('input', renderLinks);
  for (const element of document.querySelectorAll('[data-open]')) {
    element.addEventListener('click', () => openDialog(element.dataset.open));
  }
  for (const element of document.querySelectorAll('[data-close]')) {
    element.addEventListener('click', () => $(element.dataset.close).close());
  }
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });

  $('search').addEventListener('submit', (event) => {
    event.preventDefault();
    const query = $('query').value.trim();
    if (!query) return;
    visit(searchTarget(query), state.searchTab);
  });
  $('youtube-form').addEventListener('submit', (event) => {
    const input = $('youtube-query');
    input.value = input.value.trim();
    if (!input.value) {
      event.preventDefault();
      input.reportValidity();
    }
  });
  $('edit-links').addEventListener('click', () => state.locked ? openLayout() : openDialog('editor'));
  $('cancel-edit').addEventListener('click', resetEditor);
  $('link-url').addEventListener('input', () => $('link-url').setCustomValidity(''));
  $('link-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('link-name').value.trim();
    const url = webAddress($('link-url').value);
    if (!name) {
      $('link-name').value = '';
      $('link-name').reportValidity();
      return;
    }
    if (!url) {
      $('link-url').setCustomValidity('Enter an HTTP or HTTPS address.');
      $('link-url').reportValidity();
      return;
    }
    const links = [...state.links];
    if (editing >= 0) links[editing] = [name, url];
    else if (links.length < 48) links.push([name, url]);
    changeLinks(links);
    $('link-name').focus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
        event.isComposing || event.repeat || document.querySelector('dialog[open]') ||
        event.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (event.key === '/' && $('query').getClientRects().length) {
      event.preventDefault();
      $('query').focus();
    } else if (event.key === '.' && $('filter').getClientRects().length) {
      event.preventDefault();
      $('filter').focus();
    } else if (event.key === '?') openDialog('help');
    else if (event.key === ',') openDialog('settings');
    else if (state.numbers && $('links').getClientRects().length && /^[1-9]$/.test(event.key)) {
      const link = state.links[Number(event.key) - 1];
      if (link) visit(link[1],state.newTab);
    }
  });

  buildClock();
  $('finish').onchange=()=>setFinish($('finish').value);
  setFinish(state.finish,false);
  initStudio();
  renderLinks();
  applyTheme();
  updateClock();
  setInterval(updateClock, 1000);
  try { localStorage.setItem('impulse-base', getComputedStyle(document.body).backgroundColor); } catch {}
  if (state.wall) {
    const image = new Image();
    image.src = currentWallpaper;
    await Promise.race([
      Promise.allSettled([image.decode(), startupColors]),
      new Promise(resolve => setTimeout(resolve, 180))
    ]);
  }
}
function setFinish(value,persist=true) {
  if (persist) save('finish',value);
  $('finish').value=value;
  document.documentElement.dataset.finish=value;
}
document.addEventListener('pointermove',e=>{
  if (!state.motion || state.finish!=='hybrid' || e.pointerType==='touch') return;
  const panel=e.target.closest('.shell .panel');
  if (!panel) return;
  const rect=panel.getBoundingClientRect();
  panel.style.setProperty('--beam-x', (e.clientX-rect.left)+'px');
  panel.style.setProperty('--beam-y', (e.clientY-rect.top)+'px');
},{passive:true});
function visit(address, newTab) {
  if (newTab) window.open(address,'_blank','noopener');
  else location.assign(address);
}
const dashboardReady = new Promise(resolve => document.addEventListener('DOMContentLoaded',resolve,{once:true})).then(init);

dashboardReady.then(revealDashboard, revealDashboard);
