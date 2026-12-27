import {createRoot} from 'react-dom/client'
import {GlassButton} from './src/components/liquid-glass/glass-button'
const tools=document.getElementById('glass-tools')
const buttons=createRoot(tools)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const home=['.shell','#island','#floating-settings'].map(selector=>document.querySelector(selector))
function enabled(){
 return document.documentElement.classList.contains('glass-buttons') &&
   document.documentElement.dataset.finish!=='classic' && state.motion && !reduce.matches
}
let lastSurface=''
function render(){
 const enhanced=enabled()
 const surface=enhanced?document.documentElement.dataset.finish:'off'
 if(surface===lastSurface)return
 lastSurface=surface
 tools.hidden=!enhanced
 for(const b of document.querySelectorAll('.search-row>.tool')) b.hidden=enhanced
 buttons.render(enhanced?['help','settings'].map((key,i)=>{
   const label=i?'Customize':'Keyboard shortcuts'
   return <GlassButton key={key} surface={surface} className="crystal-btn" aria-label={label} title={label} onClick={()=>openDialog(key)}>
     <span aria-hidden="true" className="material-symbol">{i?'tune':'keyboard'}</span>
   </GlassButton>
 }):null)
}

// Observe only home page controls. Dialogs keep their native HTML controls.
const candidates = [
 'button.tool','button.pill','button.action','.search button','#youtube-form button',
 '.playback button','#tab-controls button','#sound-row button','#island button',
 '#calculator button','#music-connect','#links .tile-icon'
].join(',')
const mounted = new Map<HTMLElement,any>()
let pending = 0
function syncButtons(){
 pending=0
 const finish=document.documentElement.dataset.finish
 render()
 const active=enabled()
 const targets=new Set<HTMLElement>()
 if(active){
   for(const area of home)for(const node of area.matches(candidates)?[area]:area.querySelectorAll(candidates)){
     if(node.closest('#glass-tools,[hidden]'))continue
     if(!node.getClientRects().length)continue
     targets.add(node)
   }
 }
 for(const [node,entry] of mounted){
   if(targets.has(node)&&node.contains(entry.slot))continue
   entry.root.unmount()
   entry.slot.remove()
   node.classList.remove('kit-control')
   mounted.delete(node)
 }
 for(const node of targets){
   let entry=mounted.get(node)
   if(!entry){
     const slot=document.createElement('span')
     slot.className='kit-mount'
     slot.setAttribute('aria-hidden','true')
     node.prepend(slot)
     node.classList.add('kit-control')
     entry={slot,root:createRoot(slot)}
     mounted.set(node,entry)
   }
   const tinted=node.matches('.action,#play-toggle,#tab-open,[aria-current="true"],[aria-pressed="true"],.search button')
   const disabled=node.matches(':disabled')
   const key=finish+':'+tinted+':'+disabled
   if(entry.key===key)continue
   entry.key=key
   entry.root.render(
     <GlassButton asChild size="sm" surface={finish} material={tinted?'tinted':'clear'}
       className="kit-lens" aria-disabled={disabled} pull={false}>
       <span/>
     </GlassButton>
   )
 }
}
function scheduleButtons(){
 if(!pending)pending=requestAnimationFrame(syncButtons)
}
dashboardReady.then(()=>{
 scheduleButtons()
 const observer=new MutationObserver(changes=>{
   for(const change of changes){
     const el=change.target as Element
     if(el.closest?.('.kit-mount,#glass-tools'))continue
     if(change.type==='attributes'||[...change.addedNodes,...change.removedNodes].some(node=>node.nodeType===1)){
       scheduleButtons()
       return
     }
   }
 })
 for(const area of home)observer.observe(area,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','aria-pressed','disabled']})
 new MutationObserver(scheduleButtons).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-finish']})
 reduce.addEventListener('change',scheduleButtons)
 window.addEventListener('resize',scheduleButtons)
})
