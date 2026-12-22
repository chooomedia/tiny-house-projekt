// Seitenleiste (Phase 4, Schritt 13): Tabs Ansicht / Gebäude / Kosten / Planung,
// Projektname, Flächenübersicht, Einstellungen, Kosten mit editierbaren Werten,
// JSON-Export/-Import. Keine three-Abhängigkeit; Aufrufe in die 3D-Szene laufen
// über das app-Objekt aus ui.js (verhindert Abhängigkeitskreise).
import {$,state,P,DEF,LED_PRESETS,LAYOUTS,migrateParams,reduce} from './state.js';
import {quantities} from './metrics.js';
import {D3D,calc3D,META,chf} from './costs.js';

const m2=v=>v.toFixed(0)+' m²';
const LEVELS=[['cellar','Keller und Studio','#c9cdd0'],['tech','Haustechnik','#f2c14e'],['pipes','Brunnen, PV, Leitungen','#4aa8ff'],['drain','Entwässerung','#48e0d0']];
const PF={rh:v=>v.toFixed(2)+' m',kr:v=>(v==2?'0.50':'2.25')+' m',stair:v=>v.toFixed(2)+' m',auf:v=>v.toFixed(2)+' m',rail:v=>v.toFixed(2)+' m',kel:v=>v.toFixed(2)+' m',sag:v=>v.toFixed(2)+' m'};
export const CV={...D3D};
let app=null,costBuilt=false,peek=null;
export const cost={tot:0,res:null,q:null};
// Zuletzt berechnete Mengen; path kommt aus der Geometrie (site.js).
export function qty(){return{...quantities(P,state),path:app.sitePath()}}

// Flächen und Kopf
export function renderAreas(){
 const q=qty(),br=state.layout==='bridge';
 const rows=[[`${q.n} ${q.n>1?'Module':'Modul'} (Aussenmass)`,q.n*21],['Wohnfläche netto',q.net],...(br?[['Keller mit Studio',q.kelA]]:[]),['Innen gesamt',q.inner,1],['Aussen: Terrasse, Balkon, Dach',q.outer,0,1],['Gesamt nutzbar',q.inner+q.outer,1]];
 $('areas').innerHTML=rows.map(([n,v,t,g])=>`<dt class="${t?'t':''} ${g?'gap':''}">${n}</dt><dd class="${t?'t':''} ${g?'gap':''}">${m2(v)}</dd>`).join('');
 $('area').textContent='Innen '+m2(q.inner);
}

// Kosten: Gruppen aufklappbar, Werte editierbar, Hover blendet die zugehörige Ebene ein
export function renderCost(){
 const q=qty(),r=calc3D(CV,q);cost.tot=r.tot;cost.res=r;cost.q=q;
 if(!costBuilt){costBuilt=true;
  $('cList').innerHTML=r.grp.map(([n,,,,keys],i)=>`<details data-i="${i}"><summary><b>${n}</b><em id="cg${i}"></em><small id="cq${i}"></small></summary><div class="ci">${keys.map(k=>`<label for="c_${k}">${META[k].l}<span class="tag ${META[k].s==='q'?'tq':'ta'}">${META[k].s==='q'?'Quelle':'Annahme'}</span></label><input type="number" id="c_${k}" value="${CV[k]}" min="0" step="any" inputmode="decimal">`).join('')}</div></details>`).join('');
 }
 r.grp.forEach(([,v,t],i)=>{$('cg'+i).textContent=chf(v);$('cq'+i).textContent=t});
 $('cTot').textContent=chf(r.tot);const k=Math.round(r.tot/1000).toLocaleString('de-CH')+'k';$('costMini').textContent=' '+k;$('costTop').textContent=k;
 $('cSplit').textContent=` · belegt ${chf(r.q)}, Rest Annahmen`;
 const cols=['#2bd17e','#4aa8ff','#f2c14e','#e07a5f','#9b8cff','#48e0d0','#c49466','#dcebea','#7fb2e6','#e0a83a','#5fd3c8','#ece6da','#555'];
 $('cBar').innerHTML=r.grp.map(([n,v],i)=>`<i style="width:${v/r.tot*100}%;background:${cols[i%cols.length]}" title="${n}"></i>`).join('');
 app.onCost?.();
}

function syncPar(){
 for(const k in PF){$('p_'+k).value=P[k];const o=$('o_'+k);o.textContent=PF[k](+P[k]);o.classList.toggle('warn',k==='stair'&&P.stair<1.8);if(k==='stair')o.title=P.stair<1.8?'Unter 1.80 m: nur als Nebentreppe empfohlen':''}
 $('p_sail').checked=P.sail;const t=state.layout==='bridge';['p_kr','p_stair','p_auf','p_rail','p_kel','p_sag','p_sail'].forEach(i=>$(i).disabled=!t);
 $('p_ledInt').value=state.led.int;$('o_ledInt').textContent=(+state.led.int).toFixed(2);
 $('ledPre').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.c.toLowerCase()===state.led.color.toLowerCase()));$('p_ledColor').value=state.led.color;
}
function syncLevels(){$('layers').innerHTML=LEVELS.map(([k,n,c])=>`<label><input type="checkbox" data-k="${k}" ${state.levels[k]?'checked':''} ${state.layout!=='bridge'&&k!=='drain'?'disabled':''}><span class="sw" style="background:${c}"></span>${n}</label>`).join('')}
const light=()=>state.night?'nacht':state.eve?'abend':'tag';
export function sync(){
 $('lay').querySelectorAll('button').forEach(b=>{const on=b.dataset.l===state.layout;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 $('lightSeg').querySelectorAll('button').forEach(b=>{const on=b.dataset.t===light()&&!state.plan?.sun;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 for(const [id,k] of[['bMir','mirror'],['bDim','dims'],['bAuto','auto'],['bMot','motion']]){$(id).classList.toggle('on',state[k]);$(id).setAttribute('aria-pressed',state[k])}
 const kb=document.querySelector('#views [data-v=keller]'),db=document.querySelector('#views [data-v=dach]');kb.disabled=db.disabled=state.layout!=='bridge';
 $('side').hidden=!state.side;document.body.classList.toggle('so',state.side);$('bSide').setAttribute('aria-expanded',state.side);
 for(const t of['view','bau','cost','plan']){const on=state.tab===t,b=$('t_'+t);b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;$('tp_'+t).hidden=!on}
 for(const id of['mods','pName'])if(document.activeElement!==$(id))$(id).value=state.name;
 syncLevels();app.afterSync?.();
}
export const syncAll=()=>{syncPar();sync()};

// Name: oben links oder in der Seitenleiste (Enter/Esc beendet)
function setName(v,src){state.name=v.trim().slice(0,40);for(const id of['mods','pName'])if(id!==src)$(id).value=state.name;try{localStorage.setItem('th3d-name',state.name)}catch{}}

// JSON: Format mit Version, nur bekannte Felder, Werte geprüft und begrenzt
const CFG_FORMAT='tiny-house-3d-konfiguration',CFG_VERSION=1;
const msg=(t,err)=>{const m=$('ioMsg');m.textContent=t;m.classList.toggle('err',!!err);clearTimeout(msg.t);msg.t=setTimeout(()=>m.textContent='',6000)};
export function exportData(){
 return{format:CFG_FORMAT,version:CFG_VERSION,exportedAt:new Date().toISOString(),name:state.name,
  view:{layout:state.layout,eve:state.eve,night:state.night,mirror:state.mirror,dims:state.dims,levels:{...state.levels},led:{...state.led}},
  params:Object.fromEntries(Object.keys(DEF).map(k=>[k,P[k]])),costs:{...CV},plan:app.planExport?.()};
}
export function importCfg(d){
 if(!d||typeof d!=='object'||d.format!==CFG_FORMAT)throw new Error('Keine Tiny-House-Konfiguration.');
 if(!(d.version>=1&&d.version<=CFG_VERSION))throw new Error(`Version ${d.version} wird nicht unterstützt.`);
 const num=v=>typeof v==='number'&&Number.isFinite(v),skipped=[],v=d.view||{};
 if(typeof d.name==='string')setName(d.name);
 if(LAYOUTS[v.layout])state.layout=v.layout;
 // Ältere Exporte aus claude.ai: light statt eve/night, layers statt levels
 if(['tag','abend','nacht'].includes(v.light)){state.eve=v.light==='abend';state.night=v.light==='nacht'}
 for(const k of['eve','night','mirror','dims'])if(typeof v[k]==='boolean')state[k]=v[k];
 const lv=v.levels||(v.layers&&{cellar:v.layers.keller,tech:v.layers.technik,pipes:v.layers.leitungen,drain:v.layers.entw})||{};
 for(const k in state.levels)if(typeof lv[k]==='boolean')state.levels[k]=lv[k];
 if(v.led&&/^#[0-9a-f]{6}$/i.test(v.led.color)){state.led.color=v.led.color;if(num(v.led.int))state.led.int=Math.min(1.5,Math.max(.2,v.led.int))}
 const p=migrateParams(d.params||{});
 for(const k in p){if(!(k in DEF)){skipped.push(k);continue}const val=p[k];
  if(k==='sail'){if(typeof val==='boolean')P.sail=val;else skipped.push(k);continue}
  if(!num(val)){skipped.push(k);continue}const el=$('p_'+k);P[k]=Math.min(el?+el.max:Infinity,Math.max(el?+el.min:-Infinity,val))}
 const c=d.costs||{};
 for(const k in c){if(k in CV&&num(c[k])&&c[k]>=0){CV[k]=c[k];const i=$('c_'+k);if(i)i.value=c[k]}else skipped.push(k)}
 if(d.plan)app.planImport?.(d.plan);
 app.rebuildNow();syncAll();
 msg('Geladen: '+(state.name||'Konfiguration')+(skipped.length?` (${skipped.length} unbekannte oder ungültige Werte übersprungen)`:''),skipped.length>0);
}
// Datei speichern: in claude.ai über die Plattform (downloads), lokal per Blob-Link
let dl=null;
window.claude?.use?.('downloads').then(d=>{dl=d}).catch(()=>{});
export function saveFile(filename,data){
 if(dl)return dl.save({filename,data});
 const blob=data instanceof Blob?data:new Blob([data]),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1e4);
 return Promise.resolve({status:'saved'});
}
export const fileBase=()=>(state.name||'Tiny House').replace(/[^\p{L}\p{N} ._-]+/gu,'-').replace(/\s+/g,' ').trim();

export function initSidebar(a){
 app=a;
 $('ledPre').innerHTML=Object.entries(LED_PRESETS).map(([k,c])=>`<button type="button" data-p="${k}" data-c="${c}" aria-label="LED ${k}"><i style="background:${c}"></i></button>`).join('')+'<input type="color" id="p_ledColor" aria-label="Eigene LED-Farbe">';
 $('lay').addEventListener('click',e=>{const l=e.target.closest('button')?.dataset.l;if(!l||l===state.layout)return;state.layout=l;app.rebuildNow();syncAll()});
 $('lightSeg').addEventListener('click',e=>{const t=e.target.closest('button')?.dataset.t;if(!t)return;state.eve=t==='abend';state.night=t==='nacht';app.lightChanged(true);sync()});
 $('bMir').onclick=()=>{state.mirror=!state.mirror;app.glass();sync()};
 $('bDim').onclick=()=>{state.dims=!state.dims;app.dims();sync()};
 $('bAuto').onclick=()=>{state.auto=!state.auto;app.auto();sync()};
 $('bMot').onclick=()=>{state.motion=!state.motion;app.invalidate();sync()};
 $('bMot').hidden=reduce; // bei reduzierter Bewegung gibt es nichts zu schalten
 $('layers').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;state.levels[k]=e.target.checked;app.levels();app.badge?.('roentgen')});
 $('ledPre').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;state.led.preset=b.dataset.p;state.led.color=b.dataset.c;syncPar();app.light()});
 $('side').addEventListener('input',e=>{const id=e.target.id||'';
  if(id==='p_ledColor'){state.led.color=e.target.value;state.led.preset='';syncPar();app.light();return}
  if(id==='p_ledInt'){state.led.int=+e.target.value;syncPar();app.light();return}
  if(!id.startsWith('p_'))return;const k=id.slice(2);
  if(k==='sail')P.sail=e.target.checked;else if(k in PF)P[k]=+e.target.value;else return;syncPar();app.rebuild()});
 $('pReset').onclick=()=>{Object.assign(P,DEF);syncPar();app.rebuild()};
 $('bSide').onclick=()=>{state.side=true;sync();$('t_'+state.tab).focus({preventScroll:true})};
 $('bClose').onclick=()=>{state.side=false;sync();$('bSide').focus()};
 const tabs=document.querySelector('.tabs'),K=['view','bau','cost','plan'];
 tabs.addEventListener('click',e=>{const t=e.target.closest('button')?.dataset.tab;if(t){state.tab=t;sync()}});
 tabs.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const i=K.indexOf(state.tab);state.tab=K[(i+(e.key==='ArrowRight'?1:3))%4];sync();$('t_'+state.tab).focus()});
 for(const id of['mods','pName']){const el=$(id);let before='';
  el.addEventListener('focus',()=>{before=state.name;el.select()});
  el.addEventListener('input',()=>setName(el.value,id));
  el.addEventListener('keydown',e=>{if(e.key==='Enter')el.blur();if(e.key==='Escape'){el.value=before;setName(before);el.blur()}});
  el.addEventListener('blur',()=>{if(!state.name)setName('Tiny House im Wald');el.value=state.name})}
 $('cList').addEventListener('input',e=>{const k=e.target.id?.slice(2);if(k in CV){CV[k]=+e.target.value||0;renderCost();app.badge?.('rechner')}});
 const peekOn=e=>{const d=e.target.closest('details');if(!d)return;const lv=cost.res?.grp[+d.dataset.i]?.[3];peek=lv&&(lv!=='cellar'||state.layout==='bridge')?lv:null;document.querySelectorAll('#cList summary').forEach(s=>s.classList.toggle('hl',s.parentElement===d&&!!peek));app.peek(peek)};
 const peekOff=()=>{peek=null;document.querySelectorAll('#cList summary.hl').forEach(s=>s.classList.remove('hl'));app.peek(null)};
 for(const [ev,f] of[['pointerover',peekOn],['pointerleave',peekOff],['focusin',peekOn],['focusout',peekOff]])$('cList').addEventListener(ev,f);
 $('bExp').onclick=()=>{const f=fileBase()+' Konfiguration.json';saveFile(f,JSON.stringify(exportData(),null,2)).then(()=>msg('Gespeichert: '+f)).catch(err=>msg(err?.code==='declined'?'Export abgebrochen.':'Export nicht möglich.',err?.code!=='declined'))};
 $('bImp').onclick=()=>$('fImp').click();
 $('fImp').addEventListener('change',async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;
  if(f.size>200000){msg('Datei zu gross (max. 200 KB).',true);return}
  try{importCfg(JSON.parse(await f.text()))}catch(err){msg('Import fehlgeschlagen: '+(err instanceof SyntaxError?'Die Datei ist kein gültiges JSON.':err.message),true)}});
 try{const n=localStorage.getItem('th3d-name');if(n!==null&&!state.name0)state.name=n}catch{}
}
