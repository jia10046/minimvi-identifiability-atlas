'use strict';
const {catalog:C,profiles:P,evidence:E}=window.FINAL_SITE;
const $=id=>document.getElementById(id), root=$('main');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pretty=x=>esc(x).replaceAll('_',' ');
const norm=x=>String(x??'').toLowerCase().replaceAll('_',' ').trim();
const nameMatch=(x,q)=>norm(q).split(/\s+/).every(k=>norm(x).includes(k));
const n=x=>Number(x).toLocaleString('en-US');
const f=(x,d=3)=>Number.isFinite(x)?x.toFixed(d):'—';
const routeTo=(page,...s)=>'#'+page+(s.length?'='+s.map(encodeURIComponent).join('/'):'');
const link=(href,txt)=>`<a href="${esc(href)}">${txt}</a>`;
const crumb=(...parts)=>`<div class="crumb">${[link('#atlases','Atlases'),...parts].join(' / ')}</div>`;
const hero=(tag,title,desc='')=>`<section class="hero"><div><p class="eyebrow">${tag}</p><h1>${title}</h1>${desc?'<p>'+desc+'</p>':''}</div></section>`;
const table=(cols,rows)=>`<div class="scroll"><table class="tbl"><thead><tr>${cols.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const empty='<p>No matches.</p>';
const symbol=(s)=>s==='score'?'Composite':`<span class="inline-metric"><i>I</i><sub>${s==='minimum'?'min':s}</sub></span>`;
const typeMetric='<span class="inline-metric"><i>I</i><sub>type</sub></span>';
const spectral=['gm','cond','minimum'];
const atlasName={HTA:'Human Tissue Atlas','3CA':'Curated Cancer Cell Atlas'};
const siteTitle='miniMVI Cell-Type Identifiability Atlas';
const atlasLink=a=>link(routeTo('atlas',a),a);
const tissueLink=(a,t)=>link(routeTo('tissue',a,t),pretty(t));
const sampleLink=(key,id)=>link(routeTo('sample',key),esc(id));
const indexedTypes=new Set(E.types.map(t=>t.key));
const rankScopes=new Map(window.RANK_INDEX.map(([a,t,c,id])=>[JSON.stringify([a,t,c]),id]));
const requests=new Map();
const labels={samples:'Samples',types:'Cell types',pairs:'Cell pairs'};
const scopeTab=(a,t,c,v,...more)=>{
 const suffix=v==='samples'?[]:[v,...more];
 return a==='HTA'?routeTo('tissue',a,t,...suffix):routeTo('group',a,t,c,...suffix);
};
function shard(a,t,c){
 const id=rankScopes.get(JSON.stringify([a,t,a==='HTA'?'':c]));
 if(!id)return Promise.reject(new Error('Ranks not found'));
 if(window.RANK_SHARDS[id])return Promise.resolve(window.RANK_SHARDS[id]);
 if(!requests.has(id))requests.set(id,new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='./ranks/'+id+'.js';
  script.onload=()=>{requests.delete(id);window.RANK_SHARDS[id]?resolve(window.RANK_SHARDS[id]):reject(new Error('Missing rank data'));};
  script.onerror=()=>{requests.delete(id);script.remove();reject(new Error('Could not load rank data'));};
  document.head.appendChild(script);
 }));
 return requests.get(id);
}
function withRanks(a,t,c,target,show){
 const original=$(target);
 shard(a,t,c).then(data=>{if($(target)===original)show(data,original);})
  .catch(e=>{if($(target)===original)original.textContent='Rank data could not be loaded.';console.error(e);});
}

const homeLevels=[
 {title:'Global identifiability',question:'How stable is cell-type identification within a sample?',
  figure:['overall.png',1553,725,'Two cell maps with a comparison of global identifiability metrics.']},
 {title:'Weak-direction composition',question:'Which cell types contribute most to the weakest direction?',
  figure:['Combined.png',1639,736,'Singular-value spectrum and absolute loadings alongside a cell map.']},
 {title:'Pairwise identifiability',question:'Which cell-type pairs are hardest to distinguish?',
  figure:['Pairwise.png',1132,499,'Lower-triangular heatmap of pairwise separation alongside a cell map.']},
 {title:'Type-specific identifiability',question:'How much unique information does each cell type contribute?',
  figure:['Single-type.png',1599,638,'Bar chart of type-specific identifiability scores alongside a cell map.']},
];
function homeFigure(file,w,h,alt,eager=false){
 const src='./assets/home/'+file;
 return `<figure class="home-figure"><a href="${src}" target="_blank" rel="noopener" aria-label="${esc(alt)} Open full-size image."><img src="${src}" width="${w}" height="${h}" alt="${esc(alt)}" loading="${eager?'eager':'lazy'}" decoding="async"></a></figure>`;
}
function setupHomeLevels(){
 const tabs=homeLevels.map((_,i)=>$('home-tab-'+i)), panels=homeLevels.map((_,i)=>$('home-panel-'+i));
 function select(index,focus=false){
  tabs.forEach((tab,i)=>{
   const active=i===index;
   tab.setAttribute('aria-selected',String(active));
   tab.tabIndex=active?0:-1;
   panels[i].hidden=!active;
  });
  if(focus)tabs[index].focus();
 }
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>select(i));
  tab.addEventListener('keydown',e=>{
   const last=tabs.length-1;
   const next={ArrowLeft:i===0?last:i-1,ArrowRight:i===last?0:i+1,Home:0,End:last}[e.key];
   if(next===undefined)return;
   e.preventDefault();select(next,true);
  });
 });
}
function home(){
 root.innerHTML=`<section class="hero home-hero"><div><p class="eyebrow">Human tissue and cancer atlases</p>
 <h1>${siteTitle}</h1>
 <p class="home-lead">Explore which cell types are difficult to distinguish across human tissue and cancer samples.</p>
 <div class="home-actions"><a class="btn home-primary" href="#atlas=HTA">Browse tissues</a>
 <a class="btn" href="#cancers=3CA">Browse cancer groups</a><a class="btn" href="#evidence">Search cell types</a></div></div></section>

 <section class="panel home-section" aria-labelledby="coverage-title">
 <h2 id="coverage-title">Atlas coverage</h2>
 <p>Browse cell-type identifiability across <strong>${n(C.HTA.n)} samples</strong> in the Human Tissue Atlas and <strong>${n(C['3CA'].n)} samples</strong> in the Curated Cancer Cell Atlas.</p>
 ${homeFigure('database.png',2325,634,'Coverage of the Human Tissue Atlas and the Curated Cancer Cell Atlas, with representative tissues and biological metadata.',true)}
 </section>

 <section class="panel home-section" aria-labelledby="home-levels-title">
 <h2 id="home-levels-title">Explore identifiability</h2>
 <div class="home-level-tabs" role="tablist" aria-label="Levels of identifiability">
 ${homeLevels.map(({title},i)=>`<button type="button" role="tab" id="home-tab-${i}" aria-selected="${i===0}" aria-controls="home-panel-${i}" tabindex="${i===0?0:-1}">${title}</button>`).join('')}
 </div>
 ${homeLevels.map(({question,figure},i)=>`<div id="home-panel-${i}" role="tabpanel" aria-labelledby="home-tab-${i}"${i===0?'':' hidden'}>
 <p class="home-question">${question}</p>${homeFigure(...figure)}</div>`).join('')}
 </section>

 <section class="panel home-section" aria-labelledby="home-method-title">
 <h2 id="home-method-title">How identifiability is measured</h2>
 <p>The framework uses cell-type expression profiles to assess identifiability at four complementary levels, from overall sample stability to the distinctiveness of individual cell types.</p>
 ${homeFigure('method.png',2123,840,'Four methods for measuring global, weak-direction, pairwise, and type-specific identifiability.')}
 <p class="note home-notation">The schematic defines squared Hellinger distance and squared loadings; sample pages display <i>H</i> and absolute loadings |<i>v</i>|.</p>
 </section>

 <section class="home-section home-sources" aria-labelledby="home-source-title">
 <h2 id="home-source-title">Data sources</h2>
 <div class="source-grid">
 <article class="panel source-card"><p class="eyebrow">HTA</p><h2>Human Tissue Atlas</h2>
 <p class="source-cite"><a href="https://doi.org/10.1038/s41586-024-08411-y" target="_blank" rel="noopener">A cell atlas foundation model for scalable search of similar human cells</a><br>Heimberg et al. · <i>Nature</i> (2025)</p>
 <div class="btnrow"><a class="btn" href="#atlas=HTA">Browse HTA</a></div></article>
 <article class="panel source-card"><p class="eyebrow">3CA</p><h2>Curated Cancer Cell Atlas</h2>
 <p class="source-cite"><a href="https://doi.org/10.1038/s43018-025-00957-8" target="_blank" rel="noopener">The Curated Cancer Cell Atlas provides a comprehensive characterization of tumors at single-cell resolution</a><br>Tyler et al. · <i>Nature Cancer</i> (2025)</p>
 <div class="btnrow"><a class="btn" href="#atlas=3CA">Browse 3CA</a></div></article>
 </div></section>`;
 setupHomeLevels();
}

function ranked(rows,heading,first,isGroup,tabs=''){
 const keys=['score',...spectral];
 const modes=keys.map(k=>[k,k==='score'?'Composite':'I_'+(k==='minimum'?'min':k)]);
 $('rankbox').innerHTML=`<section class="panel"><h2>${heading}</h2>${tabs}<p class="note">${isGroup?'Sample medians. ':''}Hardest first: lower composite, ${symbol('gm')} and ${symbol('minimum')}, or higher ${symbol('cond')}.</p>
 <div class="actions catalog-controls"><label>Sort by <select id="sort">${modes.map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label>Search <input type="search" id="filter" placeholder="Filter by name"></label></div><div id="results"></div><small id="count" class="result-meta" aria-live="polite"></small></section>`;
 const sort=$('sort'),filter=$('filter');
 function draw(){
  const k=sort.value||'score',dir=k==='cond'?-1:1;
  const ordered=rows.slice().sort((a,b)=>dir*(a[k]-b[k])||a.title.localeCompare(b.title));let rank=0;
  const visible=ordered.flatMap((r,i)=>{
   if(!i||r[k]!==ordered[i-1][k])rank=i+1;
   return nameMatch(r.title,filter.value||'')?[[rank,r.face,...(isGroup?[n(r.n)]:[]),f(r.score),...spectral.map(k=>f(r[k],2))]]:[];
  });
  $('results').innerHTML=visible.length?table(['Rank',first,...(isGroup?['Samples']:[]),'Composite',...spectral.map(symbol)],visible):empty;
  $('count').textContent=`${n(visible.length)} of ${n(rows.length)} ${isGroup?(first==='Tissue'?'tissues':'groups'):'samples'}`;
 }
 sort.addEventListener('change',draw);filter.addEventListener('input',draw);draw();
}

function browse(page,a,t,...tail){
 if(!Object.hasOwn(C,a))return missing();
 const A=C[a],T=A.tissues.find(z=>z.name===t);
 const cancerRow=(t,g,full)=>({...g,title:t+' '+g.name,face:link(routeTo('group',a,t,g.name),
  (full?pretty(t)+' / ':'')+pretty(g.name))});
 if(page==='atlas'){
  root.innerHTML=crumb(esc(a))+hero('ATLAS',atlasName[a],n(A.n)+' samples')+
    (a==='3CA'?'<p class="nudge">'+link('#cancers=3CA','Browse cancer groups')+'</p>':'<p></p>')+'<div id="rankbox"></div>';
  return ranked(A.tissues.map(z=>({...z,title:z.name,face:tissueLink(a,z.name)})),'Tissue rankings','Tissue',true);
 }
 if(page==='cancers'&&a==='3CA'){
  root.innerHTML=crumb(atlasLink(a),'Cancer groups')+hero('3CA','Cancer-group rankings')+'<p></p><div id="rankbox"></div>';
  return ranked(A.tissues.flatMap(z=>z.cancers.map(g=>cancerRow(z.name,g,true))),'Cancer groups','Tissue / cancer',true);
 }
 const isCancer=page==='group';
 const [c,v='samples',p1,p2]=isCancer?tail:[undefined,...tail];
 if(!T||(isCancer&&!T.cancers.some(z=>z.name===c))||!Object.hasOwn(labels,v))return missing();
 const rows=isCancer?T.samples.filter(z=>z.cancer===c):T.samples;
 const tabs=a==='HTA'||isCancer?`<nav class="tabs" aria-label="Rankings">${Object.entries(labels).map(([k,name])=>
  `<a href="${esc(scopeTab(a,t,c,k))}" ${k===v?'class="on" aria-current="page"':''}>${name}</a>`).join('')}</nav>`:'';
 root.innerHTML=crumb(atlasLink(a),isCancer?tissueLink(a,t):pretty(t),...(isCancer?[pretty(c)]:[]))+
 hero(esc(a),pretty(isCancer?c:t),n(rows.length)+' samples')+
 (!isCancer&&T.cancers.length?`<section class="panel cards"><h2>Cancer groups</h2><p class="note">Ordered by median composite, hardest first.</p>${
 table(['Cancer group','Samples','Median composite'],T.cancers.map(g=>[cancerRow(t,g,false).face,n(g.n),f(g.score)]))}</section>`:'<p></p>')+
 '<div id="rankbox"></div>';
 if(v!=='samples'&&tabs)return contextRanks(a,t,c,v,tabs,p1,p2);
 ranked(rows.map(z=>{
  const annotation=a==='3CA'?(z.cancer||'Unannotated'):'';
  return {...z,title:[z.id,z.study,annotation].join(' '),face:sampleLink(z.key,z.id)+
   (z.study?' <small>'+pretty(z.study)+'</small>':'')+(!isCancer&&annotation?' <small> · '+pretty(annotation)+'</small>':'')};
 }),
  'Sample rankings','Sample',false,tabs);
}

const median=v=>{const s=v.slice().sort((a,b)=>a-b),i=s.length>>1;return s.length%2?s[i]:(s[i-1]+s[i])/2;};
function summarize(set,types,names){
 const groups=new Map();
 for(const [id,s] of Object.entries(set))for(const [p,q,h,r] of s[types?0:1]){
  const key=types?String(p):p+'/'+q;
  if(!groups.has(key))groups.set(key,{p,q,items:[],name:types?names[p]:names[p]+' × '+names[q]});
  groups.get(key).items.push({id,score:h,rank:r,cells:types?q:undefined});
 }
 const rows=[...groups.values()].map(x=>({...x,n:x.items.length,hard:x.items.filter(i=>i.rank===1).length,
  mid:median(x.items.map(i=>i.score))}));
 return rows.sort((a,b)=>b.hard/b.n-a.hard/a.n||b.n-a.n||a.mid-b.mid||a.name.localeCompare(b.name));
}
function download(name,rows){
 const csv=rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const blob=new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'});
 const href=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function contextRanks(a,t,c,v,tabs,p1,p2){
 $('rankbox').innerHTML=`<section class="panel"><h2>Rankings</h2>${tabs}<div id="context-ranks" aria-live="polite">Loading rankings…</div></section>`;
 withRanks(a,t,c,'context-ranks',([names,samples],target)=>{
  const types=v==='types', rows=summarize(samples,types,names), met=types?typeMetric:'H';
  if(p1!==undefined){
   const picked=rows.find(r=>String(r.p)===p1&&(types||String(r.q)===p2));
   if(!picked){target.innerHTML=empty;return;}
   const sorted=picked.items.slice().sort((a,b)=>a.rank-b.rank||a.score-b.score||P[a.id][2].localeCompare(P[b.id][2]));
   target.innerHTML=`<h2>${pretty(picked.name)}</h2><p class="note">Ordered by within-sample rank.</p>${
    table(['Sample','Rank',met,...(types?['Cells']:[])],sorted.map(r=>[
     sampleLink(r.id,P[r.id][2]),r.rank,f(r.score),...(types?[n(r.cells)]:[])]))}
    <p class="nudge">${link(scopeTab(a,t,c,v),'Back to '+labels[v].toLowerCase())}</p>`;
   return;
  }
  target.innerHTML=`<p class="note">Highest frequency first. Only samples with a score are counted.</p>
  <div class="actions"><label>Search <input type="search" id="context-filter" placeholder="${types?'Cell type':'Cell pair'}"></label>
  <button class="btn" type="button" id="context-download">Download CSV</button></div><div id="context-results"></div>
  <small id="context-count" class="result-meta" aria-live="polite"></small>`;
  function draw(){
   const shown=rows.filter(r=>nameMatch(r.name,$('context-filter').value||''));
   $('context-results').innerHTML=shown.length?table([types?'Cell type':'Cell pair','Hardest / scored','Frequency','Median '+met],shown.map(r=>[
    link(scopeTab(a,t,c,v,r.p,...(types?[]:[r.q])),pretty(r.name)),n(r.hard)+' / '+n(r.n),f(100*r.hard/r.n,1)+'%',f(r.mid)])):empty;
   $('context-count').textContent=n(shown.length)+' of '+n(rows.length)+' '+labels[v].toLowerCase();
  }
  $('context-filter').addEventListener('input',draw);
  $('context-download').addEventListener('click',()=>download(`${a}-${t}-${c||'tissue'}-${v}.csv`,
   [[types?'Cell_Type':'Pair','Hardest','Samples','Frequency','Median_'+(types?'I_type':'H')],
    ...rows.map(r=>[r.name,r.hard,r.n,r.hard/r.n,r.mid])]));
  draw();
 });
}

function picture(path,alt){
 const base=(window.IMAGE_BASE||'').trim();
 const src=esc(base?base.replace(/\/+$/,'')+'/'+path:'./'+path);
 return `<a href="${src}" target="_blank" rel="noopener"><img class="feature" src="${src}" alt="${esc(alt)}" loading="lazy" decoding="async"></a>`;
}
function loadings(rows){
 const total=rows.reduce((s,r)=>s+r[1],0);
 if(!total)return '';
 return `<details><summary>Cell-type contributions</summary>${table(['Cell type','|v|','Contribution'],rows.map(([name,value])=>
  [indexedTypes.has(norm(name))?link(routeTo('evidence',norm(name)),pretty(name)):pretty(name),f(value),f(100*value/total,1)+'%']))}</details>`;
}
function profile(key){
 if(!Object.hasOwn(P,key))return missing();
 const [a,t,id,study,cancer,score,gm,cond,minimum,cells,types,imgs,abs]=P[key];
 const annotation=a==='3CA'&&!cancer?' · Unannotated':'';
 const contextLink=(v,text,...ids)=>a==='3CA'&&!cancer?text:link(scopeTab(a,t,cancer,v,...ids),text);
 const stats=[['score',score],['gm',gm],['cond',cond],['minimum',minimum]];
 root.innerHTML=crumb(atlasLink(a),tissueLink(a,t),...(cancer?[link(routeTo('group',a,t,cancer),pretty(cancer))]:[]),esc(id))+
 hero(esc(a)+' · '+pretty(t),esc(id),n(cells)+' cells · '+n(types)+' cell types'+annotation)+
 `<div class="stats">${stats.map(([label,val])=>`<div class="stat"><strong>${f(val,label==='score'?3:2)}</strong><small>${symbol(label)}</small></div>`).join('')}</div>
 <div class="gallery"><section class="panel map"><h2>Cell-type map</h2>${picture(imgs[0],id+' t-SNE')}</section>
 <section class="panel"><h2>Pairwise separation</h2>${picture(imgs[1],id+' Hellinger distance heatmap')}</section>
 <section class="panel"><h2>Weakest singular direction</h2>${picture(imgs[2],id+' singular values and absolute loadings')}${loadings(abs)}</section></div>
 <div id="sample-ranks" class="grid cards" aria-live="polite">Loading rankings…</div>`;
 withRanks(a,t,cancer,'sample-ranks',([names,samples],target)=>{
  const rec=samples[key];if(!rec)throw new Error('Sample ranks missing');
  const [ts,ps]=rec;
  target.innerHTML=`<section class="panel"><h2>Cell-type ranks</h2>${
   table(['Rank','Cell type',typeMetric,'Cells'],ts.map(([id,count,score,r])=>
    [r,contextLink('types',pretty(names[id]),id),f(score),n(count)]))}</section>
  <section class="panel"><h2>Cell-pair ranks</h2>${
   table(['Rank','Pair','H'],ps.map(([i,j,h,r])=>
    [r,contextLink('pairs',pretty(names[i])+' × '+pretty(names[j]),i,j),f(h)]))}</section>`;
 });
}

const bySample=new Map();
for(const [k,p] of Object.entries(P)){
 const id=p[2];
 if(!bySample.has(id))bySample.set(id,[]);
 bySample.get(id).push([k,p]);
}
function evidenceMatch(r){
 const [a,t,c]=r.context.split(' / ');
 let matches=(bySample.get(r.id)||[]).filter(([,p])=>p[0]===a&&norm(p[1])===norm(t));
 if(matches.length>1&&c)matches=matches.filter(([,p])=>norm(p[4])===norm(c));
 return matches.length===1?matches[0]:null;
}
function evidenceDirectory(){
 root.innerHTML=crumb('Cell types')+hero('CELL TYPES','Find a cell type',n(E.count)+' samples with indexed cell-type evidence.')+
 `<section class="panel cards"><div class="actions"><label>Cell type <input type="search" id="evquery" placeholder="e.g. Fibroblast"></label></div><div id="evlist"></div></section>`;
 function draw(){
  const rows=E.types.filter(t=>nameMatch(t.name,$('evquery').value||''));
  $('evlist').innerHTML=rows.length?table(['Cell type','Samples','Contexts'],rows.map(t=>
   [link(routeTo('evidence',t.key),pretty(t.name)),n(t.rows.length),n(t.contexts.length)])):empty;
 }
 $('evquery').addEventListener('input',draw);draw();
}
function evidenceProfile(k,partner){
 const t=E.types.find(z=>z.key===k),p=t&&partner?t.partners.find(z=>z.key===partner):null;
 if(!t||(partner&&!p))return missing();
 const label=key=>pretty(E.types.find(z=>z.key===key)?.name??key);
 root.innerHTML=crumb(link('#evidence','Cell types'),pretty(t.name))+hero('CELL TYPE',pretty(t.name),n(t.rows.length)+' samples')+
 `<section class="panel cards"><h2>Tissues and cancers</h2><p class="note">Hardest first by median ${typeMetric}.</p>
 ${table(['Atlas / tissue / cancer','Samples','Median '+typeMetric,'Median closest H'],t.contexts.map(x=>[esc(x.name),n(x.n),f(x.median),f(x.nearest)]))}</section>
 <section class="panel"><h2>Similar cell types</h2><p class="note">Ordered by median H, lowest first.</p>
 ${table(['Cell type','Median H','Samples'],t.partners.map(x=>[link(routeTo('evidence',t.key,x.key),pretty(x.name)),f(x.h),n(x.n)]))}</section>
 <section class="panel" id="evidence-samples"><h2>Sample evidence${p?' · '+pretty(p.name):''}</h2>
 <p class="note">Hardest first by ${typeMetric}.</p><div class="actions"><label>Context <select id="evcontext"><option value="">All contexts</option>${t.contexts.map(c=>`<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('')}</select></label>
 ${p?link(routeTo('evidence',k),'Show closest partners'):''}</div><div id="evsamples"></div><small id="evrows" class="result-meta" aria-live="polite"></small></section>`;
 function draw(){
  const ctx=$('evcontext').value||'';
  const rows=t.rows.filter(r=>(!ctx||r.context===ctx)&&(!p||r.partners.some(q=>q.key===p.key)));
  $('evsamples').innerHTML=rows.length?table(['Sample','Context',typeMetric+' (rank)',p?'Selected partner':'Closest partner','H','|v|','Top contributors'],rows.map(r=>{
   const q=p?r.partners.find(q=>q.key===p.key):r.partners[0];
   const fit=evidenceMatch(r), vs=fit?.[1][12]||[];
   const raw=vs.find(x=>norm(x[0])===t.key)?.[1];
   return [fit?sampleLink(fit[0],r.id):esc(r.id),esc(r.context),f(r.score)+' (#'+r.rank+')',
    p?label(q.key):r.partners.filter(z=>z.h===q.h).map(z=>label(z.key)).join(', '),f(q.h),f(raw),
    vs.slice(0,2).map(x=>pretty(x[0])).join(', ')||'—'];
  })):empty;
  $('evrows').textContent=n(rows.length)+' samples';
 }
 $('evcontext').addEventListener('change',draw);draw();
}
function missing(){root.innerHTML=crumb('Not found')+'<section class="panel"><h1>Sample or page not found</h1></section>';}
function methods(){root.innerHTML=crumb('Methods')+'<section class="panel method"><h1>Methods</h1><p>For detailed miniMVI methods, see the paper.</p></section>';}

function route(){
 const raw=location.hash.slice(1), i=raw.indexOf('=');const page=i<0?raw:raw.slice(0,i);let ids=[];
 try{if(i>=0)ids=raw.slice(i+1).split('/').map(decodeURIComponent);}catch{return missing();}
 if(page==='main')return;
 if(!page||page==='atlases')home();
 else if(['atlas','tissue','cancers','group'].includes(page))browse(page,...ids);
 else if(page==='evidence')ids.length?evidenceProfile(...ids):evidenceDirectory();
 else if(page==='methods')methods();
 else if(page==='sample'||page==='hta-sample'){
  const legacy=(bySample.get(ids[0])||[]).filter(([,r])=>r[0]===(page==='hta-sample'?'HTA':'3CA'));
  profile(Object.hasOwn(P,ids[0])?ids[0]:legacy.length===1?legacy[0][0]:'');
 }
 else if(page==='samples')browse('group','3CA','Sarcoma','Osteosarcoma');
 else missing();
 const heading=root.querySelector('h1')?.textContent;
 document.title=heading&&heading!==siteTitle?heading+' · '+siteTitle:siteTitle;
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
