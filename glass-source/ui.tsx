import {createRoot} from 'react-dom/client'
import {GlassButton} from './src/components/liquid-glass/glass-button'
import {GlassTabs} from './src/components/liquid-glass/glass-tabs'

import Switch from './src/components/liquid-glass/controls/Switch'
import RangeSlider from './src/components/liquid-glass/controls/RangeSlider'
const group=document.querySelector('#appearance .group:last-child')
const controls=document.createElement('div')
controls.id='glass-controls'
group.append(controls)
const effects=createRoot(controls)
const choices=['Liquid','Frosted','Hybrid','Classic'].map(label=>({label,value:label.toLowerCase()}))
const slot=document.getElementById('glass-tabs')
const tools=document.getElementById('glass-tools')
const tabs=createRoot(slot), buttons=createRoot(tools)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
function render(){
 const value=document.documentElement.dataset.finish
 const surface=value==='classic'?'frosted':value
 const minimal=reduce.matches||!state.motion
 const visible=$('settings').open && !$('appearance').hidden
 const enhanced=!minimal && value!=='classic'
 const theme=document.documentElement.classList.contains('light-mode')?'light':'dark'
 const color=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
 const setRange=(key,n)=>{
   const slider=$(key)
   slider.value=n
   slider.dispatchEvent(new Event('input'))
   slider.dispatchEvent(new Event('change'))
 }
 group.classList.toggle('enhanced',enhanced)
 effects.render(visible&&enhanced?<>{[['backgroundBlur','Background blur (px)'],['transparency','Panel transparency (%)']].map(([key,label])=>
  <RangeSlider key={key} size="sm" theme={theme} color={color} startIcon="none" endIcon="none" label={label} value={Number($(key).value)} max={Number($(key).max)} onChange={n=>setRange(key,n)} showValue/>)}
  <div className="glass-flips">{[['gradients','Soft gradients'],['motion','Enable animations']].map(([key,label])=>
   <Switch key={key} label={label} checked={state[key]} theme={theme} color={color} labelSide="left" size="sm" onChange={on=>{if (on!==state[key]) $(key).click()}}/>)}</div></>:null)
 tools.hidden=!enhanced
 for(const b of document.querySelectorAll('.search-row>.tool')) b.hidden=enhanced
 buttons.render(enhanced?['help','settings'].map((key,i)=>{
   const label=i?'Customize':'Keyboard shortcuts'
   return <GlassButton key={key} surface={surface} className="crystal-btn" aria-label={label} title={label} onClick={()=>openDialog(key)}>
     <span aria-hidden="true" className="material-symbol">{i?'tune':'keyboard'}</span>
   </GlassButton>
 }):null)
 slot.hidden=minimal
 $('finish').hidden=!minimal
 tabs.render(visible&&!minimal?<GlassTabs aria-label="Surface style" className="finish-tabs" size="sm" surface={surface} options={choices} value={value} onValueChange={setFinish} />:null)
}
dashboardReady.then(()=>{
 render()
 new MutationObserver(render).observe($('settings'),{attributes:true,attributeFilter:['open']})
 new MutationObserver(render).observe($('appearance'),{attributes:true,attributeFilter:['hidden']})
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-finish','class']})
 new MutationObserver(render).observe($('palettes'),{attributes:true,subtree:true,attributeFilter:['aria-pressed']})
 reduce.addEventListener('change',render)
})
