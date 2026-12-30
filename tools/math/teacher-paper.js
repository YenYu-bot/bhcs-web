/* Opt-in teacher-paper pilot. No account, storage, network or shared RNG state. */
(function(global){
  'use strict';
  const CONTRACT='teacher-paper-20261230-v1';
  const enabled=()=>new URLSearchParams(global.location.search).get('teacherPaper')==='1';
  const seedValue=value=>{const n=Number(value);return Number.isSafeInteger(n)&&n>=1&&n<=4294967295?n:null;};
  function rng(seed){
    let a=seed>>>0;
    return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  }
  function seeded(seed, fn) {
    const old=Math.random;
    Math.random=rng(seed);
    try{return fn();}finally{Math.random=old;}
  }
  function canonical(value){
    if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
    if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
    return JSON.stringify(value===undefined?null:value);
  }
  function fingerprint(value){
    // Human-readable content identifier, not an authentication token.
    let hash=14695981039346656037n;
    for(const c of canonical(value))hash=BigInt.asUintN(64,(hash^BigInt(c.codePointAt(0)))*1099511628211n);
    return hash.toString(16).padStart(16,'0').toUpperCase();
  }
  function freeze(value){
    if(value&&typeof value==='object'&&!Object.isFrozen(value)){
      Object.values(value).forEach(freeze);Object.freeze(value);
    }
    return value;
  }
  function distinctPlan(pools, requested, random, repeat=false){
    const usable=Object.keys(pools).filter(t=>pools[t].length);
    const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
    const order=shuffle(usable),banks={},bucket={};
    for(const t of usable){
      // Deduplicate by supplied item identity. Fraction/decimal items are canonical reduced fractions.
      const unique=new Map(pools[t].map(x=>[canonical(x),x]));
      banks[t]=shuffle([...unique.values()]);bucket[t]=[];
    }
    const capacity=usable.reduce((n,t)=>n+banks[t].length,0);
    const limit=repeat&&capacity?requested:Math.min(capacity,requested);
    let count=0,round=0;
    while(count<limit){
      for(const t of order){
        if(count>=limit)break;
        const bank=banks[t];
        if(round>=bank.length&&(!repeat||count<capacity))continue;
        bucket[t].push({...bank[bucket[t].length%bank.length],type:t});
        count++;
      }
      round++;
    }
    return {usable,bucket,capacity,count,repeated:Math.max(0,count-capacity),missing:requested-count};
  }
  function activateLink(panel){
    const url=new URL(global.location.href);const on=enabled();
    if(on)url.searchParams.delete('teacherPaper');else url.searchParams.set('teacherPaper','1');
    const link=document.createElement('a');link.className='tp-mode';link.href=url.pathname+url.search+url.hash;
    link.textContent=on?'返回原版出題器':'教師固定卷（試行）';
    link.style.cssText='display:inline-block;color:#16233A;background:#fff;padding:8px 12px;border:1px solid var(--bhcs-line,#C9D2DE);border-radius:7px;font-weight:700;font-size:13px;text-decoration:none;max-width:100%';
    panel.querySelector('.actions').appendChild(link);
    return on;
  }
  function mount(options){
    const panel=options.panel,output=options.output,print=options.print,generate=options.generate,actions=panel.querySelector('.actions');
    const box=document.createElement('div');
    box.className='tp-controls';
    box.innerHTML='<strong>教師固定卷（試行）</strong><span>學用、教用與解答共用同一份題序。修改出題或版面設定後，須重新產生才能列印。</span><div class="tp-meta" role="status" aria-live="polite"></div>';
    panel.insertBefore(box,actions.parentNode===panel?actions:panel.firstChild);
    const meta=box.querySelector('.tp-meta');
    const exit=panel.querySelector('a.tp-mode');if(exit)box.insertBefore(exit,meta);
    const seed=options.seed||document.createElement('input');
    if(!options.seed){
      seed.type='number';seed.min='1';seed.max='4294967295';seed.step='1';seed.id='teacherSeed';seed.value='1';
      const label=document.createElement('label');label.textContent='固定種子 ';label.appendChild(seed);box.insertBefore(label,meta);
      const next=document.createElement('button');next.type='button';next.textContent='換一份（種子 +1）';next.className='tp-next';box.insertBefore(next,meta);
      next.addEventListener('click',()=>{const n=seedValue(seed.value);seed.value=String(n===4294967295?1:(n||0)+1);run();});
    }else{
      seed.min='1';seed.max='4294967295';seed.step='1';
    }
    let repeat=null;
    if(options.allowRepeat){
      repeat=document.createElement('input');repeat.type='checkbox';repeat.id='teacherRepeat';
      const label=document.createElement('label');label.htmlFor=repeat.id;label.append(repeat,' 題庫用完才刻意重複練習');box.insertBefore(label,meta);
    }
    const css=document.createElement('style');
    css.textContent='.tp-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px;margin:8px 0;border:1px solid var(--bhcs-line,#C9D2DE);border-radius:8px;background:var(--bhcs-soft,#F2F4F7);color:#16233a;font:14px/1.5 "Noto Sans TC","Microsoft JhengHei",sans-serif}.tp-controls strong{font-size:15px}.tp-controls span{flex:1 1 250px}.tp-controls input[type=number]{max-width:118px;color:#16233a;background:#fff}.tp-controls button{background:#fff;border:1px solid var(--bhcs-line,#C9D2DE);color:#16233a;padding:6px 9px;border-radius:5px;cursor:pointer}.tp-meta{flex:1 1 100%;font-weight:700;overflow-wrap:anywhere}.tp-meta[data-stale="1"]{color:var(--bhcs-red,#C8352B)}.tp-stamp{font:700 9pt/1.25 "Noto Sans TC",sans-serif;text-align:right;color:#43516b;padding:2px 0}.tp-print-warning{display:none}#print:disabled{opacity:.6;cursor:not-allowed}@media print{.tp-mode,.tp-controls{display:none!important}body[data-tp-ready="0"] .tp-print-warning{display:block!important;color:#111;padding:12mm;font-size:14pt}body[data-tp-ready="0"] #book,body[data-tp-ready="0"] .preview{display:none!important}}';
    document.head.appendChild(css);
    const warning=document.createElement('p');warning.className='tp-print-warning';warning.textContent='這份練習卷尚未固定或設定已變更，請返回頁面重新出題後再列印。';document.body.appendChild(warning);
    let snapshot=null,renderedView=null;
    const view=()=>canonical((options.viewControls||[]).map(c=>[c.value,c.checked??null]));
    const settings=()=>({contract:CONTRACT,engine:options.engine,source:options.source,seed:seedValue(seed.value),repeat:!!repeat?.checked,...options.settings()});
    const isFresh=()=>snapshot!==null&&canonical(settings())===canonical(snapshot.settings);
    function sync(){
      let ready=isFresh();
      if(ready&&renderedView!==view()){
        try{options.render(snapshot);renderedView=view();stamp();}
        catch(err){console.error('固定卷預覽失敗',err);snapshot=null;ready=false;}
      }
      document.body.dataset.tpReady=ready?'1':'0';print.disabled=!ready;
      meta.dataset.stale=ready?'0':'1';
      meta.textContent=ready?('固定卷號 '+snapshot.id+' ｜ 種子 '+snapshot.settings.seed+' ｜ '+snapshot.count+' 題'+(snapshot.detail?' ｜ '+snapshot.detail:'')):
        (!seedValue(seed.value)?'種子必須是 1 至 4294967295 的整數。':'尚未固定目前設定；請按出題重新產生，舊卷不可列印。');
      return ready;
    }
    function stamp(){
      if(options.decorate){if(snapshot)options.decorate(snapshot);return;}
      output.querySelectorAll('.tp-stamp').forEach(x=>x.remove());
      if(!snapshot)return;
      const stampText='固定卷號 '+snapshot.id+' ｜ 種子 '+snapshot.settings.seed;
      for(const target of options.stampTargets()){
        const tag=document.createElement('div');tag.className='tp-stamp';tag.textContent=stampText;target.appendChild(tag);
      }
    }
    function run(){
      snapshot=null;renderedView=null;sync();
      const config=settings();
      if(!config.seed){meta.textContent='種子必須是 1 至 4294967295 的整數。';return;}
      try{
        const result=options.draw(config);
        if(!result||!Array.isArray(result.questions)||!result.questions.length){sync();return;}
        const payload={settings:config,questions:result.questions,count:result.questions.length,detail:result.detail||''};
        snapshot=freeze({...payload,id:'TP-'+fingerprint({settings:payload.settings,questions:payload.questions})});
        renderedView=view();stamp();sync();
      }catch(err){console.error('固定卷出題失敗',err);snapshot=null;sync();meta.textContent='出題失敗，請確認設定後重試。';}
    }
    function render(){
      if(!sync())return;
      try{options.render(snapshot);renderedView=view();stamp();}
      catch(err){console.error('固定卷預覽失敗',err);snapshot=null;}
      sync();
    }
    generate.addEventListener('click',run);
    print.addEventListener('click',()=>{if(sync())global.print();});
    for(const control of options.viewControls||[])control.addEventListener('change',render);
    panel.addEventListener('input',sync);
    panel.addEventListener('change',sync);
    panel.addEventListener('click',sync);
    global.addEventListener('beforeprint',sync);
    // Guard against an external browser print dialog reached by Ctrl/⌘+P.
    sync();
    run();
    return {run,render,snapshot:()=>snapshot,isFresh};
  }
  global.BHCSTeacherPaper=Object.freeze({CONTRACT,enabled,seedValue,rng,seeded,canonical,fingerprint,distinctPlan,activateLink,mount});
})(globalThis);
