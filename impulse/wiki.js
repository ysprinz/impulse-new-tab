'use strict';
(()=>{
  const input=$('wiki-query'), output=$('wiki-output'), answer=$('wiki-answer');
  const more=$('wiki-more'), related=$('wiki-related');
  let request;
  function message(title,text) {
    output.hidden=false;
    $('wiki-title').textContent=title;
    answer.textContent=text;
    answer.scrollTop=0;
    related.replaceChildren();
    more.hidden=$('wiki-credit').hidden=true;
  }
  function show(page,pages) {
    const full=page.extract.trim();
    const first=full.split(/\n+/)[0];
    const sentences=[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(first)];
    const short=sentences.slice(0,2).map(s=>s.segment).join('').trim();
    message(page.title,short);
    $('wiki-source').href='https://en.wikipedia.org/?curid='+page.pageid;
    $('wiki-credit').hidden=false;
    more.hidden=short===full;
    more.textContent='Show more';
    more.onclick=()=>{
      const expand=more.textContent==='Show more';
      answer.textContent=expand?full:short;
      answer.scrollTop=0;
      more.textContent=expand?'Show less':'Show more';
    };
    for(const other of pages) if(other!==page) {
      const chip=button(other.title,()=>show(other,pages));
      chip.className='pill';
      related.append(chip);
    }
  }
  $('wiki-close').onclick=()=>{
    request?.abort();
    output.hidden=true;
    input.focus();
    input.select();
  };
  input.oninput=()=>{if(!input.value){request?.abort();output.hidden=true;}};
  $('wiki-search').onsubmit=async event=>{
    event.preventDefault();
    const raw=input.value.trim();
    if(!raw) return;
    const term=raw.replace(/^(?:(?:what|who|where) (?:is|are|was|were) |define |explain |what does (.+) mean\??$)/i,'$1').replace(/\?+$/,'').trim() || raw;
    request?.abort();
    const controller=request=new AbortController();
    const timer=setTimeout(()=>controller.abort('timeout'),12000);
    message('Wikipedia','Looking up “'+term+'”…');
    try {
      const params=new URLSearchParams({action:'query',format:'json',formatversion:2,generator:'search',
        gsrsearch:term,gsrlimit:4,prop:'extracts',exintro:1,explaintext:1,exlimit:4,exchars:1400,origin:'*'});
      const response=await fetch('https://en.wikipedia.org/w/api.php?'+params,{
        signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',
        headers:{'Api-User-Agent':'ImpulseNewTab/3.7.2 (https://github.com/ysprinz/impulse-new-tab)'}
      });
      if (!response.ok) throw Error();
      const data=await response.json();
      if (controller!==request || controller.signal.aborted) return;
      if (data.error) throw Error();
      const pages=(data.query?.pages || []).filter(p=>p.extract?.trim()).sort((a,b)=>a.index-b.index);
      if (!pages.length) return message('No results','Try a different spelling or a shorter topic.');
      show(pages[0],pages);
    } catch {
      if(controller===request && (!controller.signal.aborted || controller.signal.reason==='timeout'))
        message('Wikipedia unavailable','Check your connection and press Enter to retry.');
    } finally {clearTimeout(timer);}
  };
})();
