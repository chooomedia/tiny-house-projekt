// Planung-Tab (Phase 4, Schritt 15; Inhalt Phase 5): Score, Missionen, Abzeichen,
// Sonnenstudie, Energie, Bewilligungs-Check, Varianten, Bauherren-Reise, Exporte,
// Begehung und Einstieg ins Planungs-Modal (planung.js). Logik aus score.js,
// sun.js und planexport.js; Szene über das app-Objekt aus ui.js.
import * as THREE from 'three';
import {CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {$,state,P,M,SLAB,ORIGIN} from './state.js';
import {terrace,KEL_YF} from './metrics.js';
import {sunPosition,sunVector} from './sun.js';
import {zurichToUtc,energy,permit,score} from './score.js';
import {toSVG,toDXF,toPDF,zip} from './planexport.js';
import {CV,cost,qty,exportData,importCfg,saveFile,fileBase} from './sidebar.js';
import {calc3D,chf} from './costs.js';

const {L,W}=M,BAY=L/4;
// Beispielstandort Greppen LU (geo.admin SearchServer, geprüft 2026-12-21); Grundstück offen.
const SITE={lat:47.0566,lon:8.4305,name:'Greppen LU (Beispiel)'};
const nextJune=()=>{const d=new Date(),y=d.getMonth()>5||(d.getMonth()===5&&d.getDate()>21)?d.getFullYear()+1:d.getFullYear();return y+'-06-21'};
// Budget-Ziel und Verbrauch sind Annahmen (im UI so gekennzeichnet).
export const PLAN_DEF={sun:false,date:nextJune(),time:18,north:0,kwh:2500,budget:139500,zone:'unklar',maxH:null,maxA:null,steps:{},badges:{},variants:[],seen:{}};
// Vorgangsmodell: dieselben 14 Schritte wie kosten.html
const STEPS=[
 ['Nutzung festlegen','Hauptwohnsitz oder Ferien? In Gemeinden mit über 20 % Zweitwohnungen ist eine neue Zweitwohnung nicht bewilligungsfähig.'],
 ['Gemeinden vorfiltern','Bauzonen- und Gemeindetypen-Karte nutzen: ländlich, Bauzone vorhanden, kein Zweitwohnungs-Hotspot, Bahn- oder Postautoanschluss.'],
 ['Grundstücke suchen','Portale, Gemeindeverwaltung direkt anfragen, Bauern mit Restparzellen in der Bauzone, lokale Treuhänder und Makler.'],
 ['ÖREB-Auszug ziehen','Zone, Ausnützung, Grenz- und Waldabstand, Gewässerschutzbereich und Gefahrenzonen der Parzelle prüfen.'],
 ['Bauvoranfrage an die Gemeinde','Grundriss, Fotos, Datenblatt des Moduls und Plan für Wasser, Strom, Abwasser schicken. Kostet wenig, verhindert Fehlkauf.'],
 ['Hydrogeologie klären','Kantonale Fachstelle: Ist Grundwasser da, braucht es eine Bohr- und Nutzungsbewilligung, wie tief?'],
 ['Hersteller prüfen','Statik für Schnee- und Windlasten nach SIA, Dämmwerte, Elektroplan für die Schweiz, Brandschutz. Schriftlich bestätigen lassen.'],
 ['Kaufvertrag mit Vorbehalt','Kauf nur mit Bedingung «rechtskräftige Baubewilligung», wenn der Verkäufer mitmacht.'],
 ['Baugesuch einreichen','Über das kantonale eBau-Portal oder auf Papier. Unterschreiben und verantworten müsst ihr bzw. der Planer.'],
 ['Auflage und Einsprachen','Öffentliche Auflage abwarten, Einsprachen beantworten.'],
 ['Import und Verzollung','Spediteur mit Verzollung beauftragen, Einfuhr-MWST einplanen, Überbreite-Transport organisieren.'],
 ['Fundament, Brunnen, PV','Arbeiten erst nach rechtskräftiger Bewilligung starten.'],
 ['Elektro-Abnahme','Sicherheitsnachweis nach NIV durch kontrollberechtigte Person.'],
 ['Bauabnahme und Wohnsitz','Abnahme durch die Gemeinde, danach Anmeldung des Wohnsitzes.']];
const BADGES=[['nacht','Nachtschwärmer'],['roentgen','Röntgenblick'],['rechner','Rechenprofi'],['sonne','Sonnenanbeter'],['budget','Kostenbewusst'],['varianten','Vergleicher'],['export','Planprofi'],['begehung','Spaziergänger'],['entdecker','Entdecker'],['bauherr','Bauherr']];
let app=null,share=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const savePlan=()=>{try{localStorage.setItem('th3d-plan',JSON.stringify(state.plan))}catch{}};
const toast=t=>{const e=$('toast');e.textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>e.textContent='',4500)};
export function badge(k){if(state.plan.badges[k])return;state.plan.badges[k]=new Date().toISOString().slice(0,10);savePlan();toast('Abzeichen: '+BADGES.find(b=>b[0]===k)[1]);renderBadges()}

// Sonne: Richtung in Szenen-Koordinaten (Norden = -z, Drehung = Annahme)
export function sunNow(dateStr=state.plan.date,hours=state.plan.time){
 const p=sunPosition(zurichToUtc(dateStr,hours),SITE.lat,SITE.lon),v=sunVector(p.azimuth,p.elevation,state.plan.north);
 return{...p,v:new THREE.Vector3(v.x,v.y,v.z)};
}
// Besonnung der Terrasse: Strahlen von Messpunkten Richtung Sonne gegen Haus und Wald
const ray=new THREE.Raycaster(),vis=o=>{while(o){if(!o.visible)return false;o=o.parent}return true};
function terracePts(){
 const p=[];
 if(state.layout==='bridge'){const t=terrace(P);for(let x=0;x<t.kx+t.rk;x+=1.2)for(let z=0;z<t.kz+t.rk;z+=1.2){if(Math.hypot(x-t.kx,z-t.kz)>t.rk-.3)continue;if((x<L&&z<W)||(x<W&&z<10))continue;p.push([x,z])}}
 else if(state.layout==='l')for(let x=W+.5;x<W+4;x+=1.2)for(let z=3.5;z<10;z+=1.2)p.push([x,z]);
 return p;
}
function sunShare(v){
 if(v.y<=0)return 0;const pts=terracePts();if(!pts.length)return null;
 const tg=app.rayTargets();let lit=0;
 for(const [x,z] of pts){ray.set(new THREE.Vector3(x+ORIGIN.x,.34,z+ORIGIN.z),v);ray.far=250;if(!ray.intersectObjects(tg,true).some(h=>vis(h.object)))lit++}
 return lit/pts.length;
}
const fmtTime=h=>`${String(Math.floor(h)).padStart(2,'0')}:${String(Math.round(h%1*60)).padStart(2,'0')}`;

function metricsNow(){
 const q=cost.q||qty(),e=energy(CV.kwp,state.plan.kwh);
 return{q,tot:cost.tot,kwp:CV.kwp,prod:e.prod,share:e.share,pm:permit(state.plan,{height:q.height,footprint:q.footprint})};
}
function scoreOf(m){return score({total:m.tot,budget:state.plan.budget,share:m.share,inner:m.q.inner,outer:m.q.outer,comfortableStair:state.layout!=='bridge'||P.stair>=1.8,permitScore:m.pm.score})}
const PTXT={wald:'Wald: Rodungsverbot (WaG Art. 5), Bau nur mit Rodungsbewilligung.',zone:'ausserhalb Bauzone nur mit Ausnahmebewilligung (RPG Art. 24)',zoneT:'Bauzone klären',maxH:'max. Höhe eintragen',maxA:'max. Grundfläche eintragen'};
function permitText(m){
 const p=m.pm;if(p.issues.includes('wald'))return PTXT.wald;
 const iss=p.issues.map(k=>k==='zone'?PTXT.zone:k==='height'?`Höhe ${m.q.height.toFixed(2)} m über ${state.plan.maxH} m`:`Grundfläche ${m.q.footprint.toFixed(0)} m² über ${state.plan.maxA} m²`);
 if(iss.length)return'Konflikt: '+iss.join('; ')+'.';
 if(p.todo.length)return'Unvollständig: '+p.todo.map(k=>k==='zone'?PTXT.zoneT:PTXT[k]).join(', ')+'.';
 return'Innerhalb der Grenzwerte. Bauvoranfrage trotzdem nötig.';
}
const gauge=(n,v,txt,calc)=>`<div class="gauge ${v<40?'bad':v<70?'lo':''}"><span>${n}</span><b>${Math.round(v)}</b><div class="gb"><i style="width:${Math.max(2,v)}%"></i></div><small title="${esc(calc)}">${esc(txt)}</small></div>`;
function renderBadges(){$('badges').innerHTML=BADGES.map(([k,n])=>`<span class="${state.plan.badges[k]?'ok':''}" title="${state.plan.badges[k]?'erhalten '+state.plan.badges[k]:'noch offen'}">${n}</span>`).join('')}
function renderSteps(){
 const st=state.plan.steps,n=STEPS.filter((_,i)=>st[i]).length;
 $('steps').innerHTML=STEPS.map(([t,d],i)=>`<li class="${st[i]?'done':''}"><label title="${d}"><input type="checkbox" data-st="${i}" ${st[i]?'checked':''}><span><b>${i+1}. ${t}</b>${st[i]?'':`<small>${d}</small>`}</span></label></li>`).join('');
 $('stCnt').textContent=`${n}/${STEPS.length}`;$('stBar').style.width=n/STEPS.length*100+'%';if(n===STEPS.length)badge('bauherr');
}
function renderVariants(){
 const v=state.plan.variants;$('varNote').textContent=v.length?`${v.length}/8`:'';
 if(!v.length){$('varTab').innerHTML='';return}
 const m=metricsNow(),best=Math.max(...v.map(x=>x.m.score));
 $('varTab').innerHTML=`<table class="vt"><thead><tr><th>Variante</th><th>Kosten</th><th>Innen</th><th>Höhe</th><th>Score</th><th></th></tr></thead><tbody>${v.map((x,i)=>`<tr><td>${esc(x.name)}</td><td>${Math.round(x.m.tot/1000)}k</td><td>${Math.round(x.m.inn)} m²</td><td>${x.m.h.toFixed(1)} m</td><td${x.m.score===best?' style="color:var(--acc)"':''}>${x.m.score}</td><td><button type="button" data-vl="${i}" aria-label="Variante ${esc(x.name)} laden">Laden</button><button type="button" data-vd="${i}" aria-label="Variante ${esc(x.name)} löschen">✕</button></td></tr>`).join('')}<tr><td><i>aktuell</i></td><td>${Math.round(m.tot/1000)}k</td><td>${Math.round(m.q.inner)} m²</td><td>${m.q.height.toFixed(1)} m</td><td>${scoreOf(m).total}</td><td></td></tr></tbody></table>`;
}
let rpT=0;
export function renderPlan(){cancelAnimationFrame(rpT);rpT=requestAnimationFrame(renderNow)}
function renderNow(){
 const p=state.plan,m=metricsNow(),s=scoreOf(m);
 $('scTot').textContent=s.total;
 $('gauges').innerHTML=
  gauge('Budget',s.budget,`${chf(m.tot)} / Ziel ${chf(p.budget)}`,'Ziel geteilt durch Gesamtkosten, max. 100')+
  gauge('Autarkie Strom',s.autarky,`${Math.round(m.prod).toLocaleString('de-CH')} / ${p.kwh.toLocaleString('de-CH')} kWh pro Jahr`,'PV-Ertrag (kWp × 950) geteilt durch Verbrauch, max. 100')+
  gauge('Wohnqualität',s.quality,`innen ${Math.round(m.q.inner)} m², aussen ${Math.round(m.q.outer)} m²`,'Innen bis 60 m² = 50 P., aussen bis 40 m² = 30 P., Treppe ab Ø 1.80 m = 20 P. Zielwerte sind Annahmen')+
  gauge('Bewilligung',s.permit,m.pm.level==='gruen'?'eingehalten':m.pm.level==='gelb'?'Angaben fehlen':'Konflikt','Bauzone ja 100, unklar 55, nein 20; je Konflikt -30, je fehlende Angabe -10');
 share=sunShare(sunNow(p.date.slice(0,4)+'-06-21',18).v);
 const ms=[['budget','Budget-Ziel',m.tot>0&&m.tot<=p.budget],['aut','Strom ≥ 70 % selbst',s.autarky>=70],['sonne','Terrasse 21.6., 18 Uhr ≥ 50 % Sonne',share!=null&&share>=.5],['perm','Bewilligung grün',m.pm.level==='gruen'],['stair','Treppe Ø ≥ 1.80 m',state.layout==='bridge'&&P.stair>=1.8],['var','2 Varianten',p.variants.length>=2]];
 $('missions').innerHTML=ms.map(([k,n,ok])=>`<li class="${ok?'ok':''}"><i aria-hidden="true"></i><span>${n}${k==='sonne'&&share!=null?` <small class="note">(${Math.round(share*100)} %)</small>`:''}<span class="sr">${ok?' erfüllt':' offen'}</span></span></li>`).join('');
 $('msCnt').textContent=`${ms.filter(x=>x[2]).length}/${ms.length}`;
 if(ms[0][2])badge('budget');if(ms[2][2])badge('sonne');
 $('energy').innerHTML=`<dt>PV-Freifeld (Kostenwert)</dt><dd>${m.kwp} kWp</dd><dt>Ertrag</dt><dd>${Math.round(m.prod).toLocaleString('de-CH')} kWh/Jahr</dd><dt>Deckung</dt><dd>${Math.round(m.share*100)} %</dd>`;
 const pe=$('permit');pe.className='amp '+m.pm.level;pe.textContent=`Höhe ${m.q.height.toFixed(2)} m · Grundfläche ${m.q.footprint.toFixed(1)} m². ${permitText(m)}`;
 $('pmMini').textContent=m.pm.level==='gruen'?'grün':m.pm.level==='gelb'?'gelb':'rot';
 const sv=sunNow(),sh=sunShare(sv.v);
 $('o_time').textContent=fmtTime(p.time);
 $('sunTxt').textContent=`${SITE.name} · Sonne ${sv.elevation>0?`${sv.elevation.toFixed(0)}° hoch, ${sv.azimuth.toFixed(0)}°`:'unter Horizont'}`+(sh!=null&&sv.elevation>0?` · Terrasse ${Math.round(sh*100)} % besonnt`:'');
 renderVariants();
}
function syncPlanUi(){
 const p=state.plan;$('q_sun').checked=p.sun;$('q_date').value=p.date;$('q_time').value=p.time;$('q_north').value=p.north;$('q_kwh').value=p.kwh;$('q_budget').value=p.budget;$('q_zone').value=p.zone;$('q_maxH').value=p.maxH??'';$('q_maxA').value=p.maxA??'';
 renderSteps();renderBadges();renderPlan();
}
export function planExport(){const p=state.plan;return{sun:p.sun,date:p.date,time:p.time,north:p.north,kwh:p.kwh,budget:p.budget,zone:p.zone,maxH:p.maxH,maxA:p.maxA}}
export function planImport(pl){
 const q=state.plan,num=v=>typeof v==='number'&&Number.isFinite(v);
 if(typeof pl.sun==='boolean')q.sun=pl.sun;if(typeof pl.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(pl.date))q.date=pl.date;
 if(num(pl.time))q.time=Math.min(22,Math.max(4,pl.time));if(num(pl.north))q.north=((pl.north%360)+360)%360;
 for(const k of['kwh','budget'])if(num(pl[k])&&pl[k]>=0)q[k]=pl[k];for(const k of['maxH','maxA'])if(pl[k]===null||(num(pl[k])&&pl[k]>=0))q[k]=pl[k]??null;
 if(['unklar','ja','nein','wald'].includes(pl.zone))q.zone=pl.zone;savePlan();syncPlanUi();
}

// Grundriss als Primitive für planexport.js (Plan: x rechts, y = -z)
const PCOL={EG:'#1d2b22',OG:'#2b6cb0',Treppe:'#1d2b22',Keller:'#8a6a4a',Terrasse:'#a06a2c',Bodenfenster:'#2b8fb0'};
function planPrims(){
 const P2=(x,z)=>[x,-z],rect=(x0,z0,x1,z1)=>[P2(x0,z0),P2(x1,z0),P2(x1,z1),P2(x0,z1)],out=[];
 const poly=(layer,pts,dash)=>out.push({t:'poly',layer,pts,dash:!!dash}),circ=(layer,x,z,r,dash)=>out.push({t:'circle',layer,c:P2(x,z),r,dash:!!dash}),text=(layer,x,z,s,h=.28)=>out.push({t:'text',layer,p:P2(x,z),s,h});
 poly('EG',rect(0,0,L,W));text('EG',.3,W-.4,'Modul A');
 if(state.layout!=='one'){poly('EG',rect(0,3,W,10));text('EG',.3,9.5,'Modul B')}
 if(state.layout==='l'){poly('Terrasse',rect(W,3,W+4,10));text('Terrasse',W+.3,9.5,'Terrasse')}
 if(state.layout==='bridge'){const t=terrace(P),z0=3-BAY*P.kr,R=P.stair/2,sx=.2+R,sz=1.35+R;
  poly('OG',rect(0,z0,W,z0+L),true);text('OG',.3,z0+.6,'Modul C (OG)');
  circ('Treppe',sx,sz,R);circ('Treppe',sx,sz,R+.07,true);text('Treppe',sx+R+.2,sz,`Spindeltreppe Ø ${P.stair.toFixed(2)}`,.22);
  circ('Keller',t.kx,t.kz,t.rk,true);text('Keller',t.kx+t.rk*.55,t.kz+t.rk*.85,`Keller Ø ${P.kel.toFixed(2)} (Annahme)`);
  poly('Terrasse',t.seg.map(([x,z])=>P2(x,z)));for(const w of t.wins)circ('Bodenfenster',w.x,w.z,w.r)}
 return out;
}
const title=()=>`${state.name} · Grundriss 1:100 · Masse in m · Nordrichtung Annahme (${state.plan.north}°)`;
function quantCSV(){
 const r=calc3D(CV,cost.q||qty()),q=cost.q||qty(),e=energy(CV.kwp,state.plan.kwh),rows=[['Bereich','Menge','Betrag CHF']];
 for(const [n,v,t] of r.grp)rows.push([n,t,Math.round(v)]);rows.push(['Total inkl. Reserve','',Math.round(r.tot)],[]);
 rows.push(['Wohnfläche netto m²',q.net.toFixed(1)],['Innen gesamt m²',q.inner.toFixed(1)],['Aussen m²',q.outer.toFixed(1)],['Gesamthöhe m',q.height.toFixed(2)],['Grundfläche Projektion m²',q.footprint.toFixed(1)],['PV kWp (Annahme)',CV.kwp],['PV-Ertrag kWh/Jahr (950 kWh/kWp, BFE)',Math.round(e.prod)]);
 return'\ufeff'+rows.map(x=>x.map(v=>{const s=String(v??'');return/[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(';')).join('\r\n');
}

// Begehung: Ich-Perspektive mit Infopunkten (Texte nur mit Projektwissen, Annahmen markiert)
const walk={on:false,yaw:0,pitch:0,keys:{},last:0,saved:null,drag:null};
const hotG=new THREE.Group();hotG.visible=false;
function hotspots(){
 const H=P.rh+SLAB,br=state.layout==='bridge',h=[['tuer',[L/((1+Math.sqrt(5))/2),1.5,-.15],'Eingangstür im goldenen Schnitt. Kosten nach Offerte (Annahme CHF 7500).'],['laden',[3.05,1.3,-.45],'Ladestation: Elektroinstallationen brauchen einen Sicherheitsnachweis nach NIV (Vorgangsmodell Schritt 13).'],
  ['brunnen',[9,1.2,-5],'Brunnen: Lage und Tiefe sind Annahmen. Grundwassernutzung mit der kantonalen Fachstelle klären, meist bewilligungspflichtig.'],['klaer',[-6,1.3,9],'Kleinkläranlage: Lage und Grösse sind Annahmen.'],['pv',[12,1.4,3],`PV-Freifeld ${CV.kwp} kWp (Annahme), Ertrag 950 kWh pro kWp (BFE).`]];
 if(br){const t=terrace(P),z0=3-BAY*P.kr,R=P.stair/2,sx=.2+R,sz=1.35+R;
  h.push(['treppe',[sx,1.2,sz],`Spindeltreppe Ø ${P.stair.toFixed(2)} m vom Keller bis zum Dach. Unter 1.80 m nur als Nebentreppe empfohlen (Projektregel).`],
   ['gel',[L-.05,H+1.1,1.5],`Glasgeländer ${P.rail.toFixed(2)} m. SIA 358: mind. 1.00 m ab 1 m Absturzhöhe.`],
   ['glasb',[1.5,H+.5,z0+.6],'Glasboden in der Auskragung des OG. Kosten Annahme CHF 2500 pro m², Statik offen.'],
   ['aufbau',[sx,2*H+P.auf+.4,sz],`Glasaufbau über der Treppe mit gebogener Schiebetür. Höhe ${P.auf.toFixed(2)} m (Annahme).`],
   ['studio',[t.kx+2,KEL_YF+1.4,t.kz],`Keller Ø ${P.kel.toFixed(2)} m mit Mastering-Studio. Durchmesser und Tiefe sind Annahmen, Abdichtung mit dem Bauingenieur klären.`]);
  if(t.wins[0])h.push(['fenster',[t.wins[0].x,.6,t.wins[0].z],'Begehbares Bodenfenster zum Studio. Kosten Annahme CHF 3000 pro m².']);
  if(P.sail)h.push(['segel',[W,2*H+.3,z0+L],'Sonnensegel-Anker am Gebäude sind Annahmen. Statische Anbindung durch den Bauingenieur prüfen lassen.'])}
 return h;
}
function buildHot(){
 hotG.traverse(o=>o.element?.remove());hotG.clear();hotG.position.set(ORIGIN.x,0,ORIGIN.z);
 for(const [k,p,t] of hotspots()){const b=document.createElement('button');b.type='button';b.className='hs'+(state.plan.seen[k]?' seen':'');b.textContent='i';b.setAttribute('aria-label','Info: '+t.split('.')[0]);
  b.onclick=()=>{$('wInfo').textContent=t;b.classList.add('seen');state.plan.seen[k]=1;savePlan();if(Object.keys(state.plan.seen).length>=5)badge('entdecker')};
  const o=new CSS2DObject(b);o.position.set(...p);hotG.add(o)}
}
function walkLevels(){
 const H=P.rh+SLAB,v=[['Aussen',[L+3,1.6,-4],Math.PI*.8],['EG',[3.6,1.85,1.5],-Math.PI/2]];
 if(state.layout==='bridge'){const t=terrace(P),z0=3-BAY*P.kr;v.push(['OG',[1.5,H+1.85,z0+4],0],['Dach',[1.5,2*H+1.66,z0+5.5],0],['Keller',[t.kx+2.5,KEL_YF+1.6,t.kz+1],Math.PI*.75])}
 return v;
}
function walkTo(i){const[,p,yaw]=walkLevels()[i],c=app.camera;c.position.set(p[0]+ORIGIN.x,p[1],p[2]+ORIGIN.z);walk.yaw=yaw;walk.pitch=0;walkApply();$('wLv').querySelectorAll('button').forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',j===i)})}
function walkApply(){app.camera.rotation.set(walk.pitch,walk.yaw,0,'YXZ');app.invalidate()}
export function walkStart(){
 if(walk.on)return;const c=app.camera;walk.on=true;walk.saved={p:c.position.clone(),t:app.controls.target.clone(),auto:state.auto};
 state.auto=false;app.controls.enabled=false;app.controls.autoRotate=false;app.stopTween();c.near=.05;c.updateProjectionMatrix();
 document.body.classList.add('walk');$('walkUi').hidden=false;$('wInfo').textContent='';app.setDims(false);
 $('wPanel').hidden=true;$('wTog').setAttribute('aria-expanded',false);buildHot();hotG.visible=true;
 $('wLv').innerHTML=walkLevels().map(([n],i)=>`<button type="button" data-lv="${i}">${n}</button>`).join('');
 walkTo(1);badge('begehung');$('wTog').focus();
}
function walkEnd(){
 if(!walk.on)return;const c=app.camera;walk.on=false;walk.keys={};hotG.visible=false;
 c.near=.3;c.updateProjectionMatrix();app.controls.enabled=true;document.body.classList.remove('walk');$('walkUi').hidden=true;
 c.position.copy(walk.saved.p);app.controls.target.copy(walk.saved.t);state.auto=walk.saved.auto;c.lookAt(app.controls.target);app.setDims(state.dims);app.afterWalk();
 document.querySelector('#views [data-v=walk]')?.focus();
}
export const walking=()=>walk.on;
export function walkTick(now){
 const dt=Math.min(.05,(now-(walk.last||now))/1000);walk.last=now;const k=walk.keys,c=app.camera;
 const turn=(k.l?1:0)-(k.r?1:0),mv=(k.f?1:0)-(k.b?1:0),st=(k.sr?1:0)-(k.sl?1:0);
 if(!turn&&!mv&&!st)return false;
 walk.yaw+=turn*1.6*dt;const sp=2.2*dt,fx=-Math.sin(walk.yaw),fz=-Math.cos(walk.yaw);
 c.position.x+=fx*mv*sp+Math.cos(walk.yaw)*st*sp;c.position.z+=fz*mv*sp-Math.sin(walk.yaw)*st*sp;
 const d=Math.hypot(c.position.x,c.position.z);if(d>45){c.position.x*=45/d;c.position.z*=45/d}
 walkApply();return true;
}
export const onBuild=()=>{if(walk.on)buildHot()};

export function initPlan(a){
 app=a;a.scene.add(hotG);
 let lp=null;try{lp=JSON.parse(localStorage.getItem('th3d-plan'))}catch{}
 state.plan={...PLAN_DEF,...(state.plan||lp||{})};
 for(const k of['steps','badges','seen'])if(!state.plan[k]||typeof state.plan[k]!=='object')state.plan[k]={};
 if(!Array.isArray(state.plan.variants))state.plan.variants=[];
 $('tp_plan').addEventListener('input',e=>{
  const id=e.target.id,p=state.plan,num=v=>v===''?null:Math.max(0,+v);
  if(e.target.dataset.st!=null){p.steps[e.target.dataset.st]=e.target.checked;savePlan();renderSteps();return}
  if(id==='q_sun')p.sun=e.target.checked;
  else if(id==='q_date'){if(!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value))return;p.date=e.target.value}
  else if(id==='q_time')p.time=+e.target.value;
  else if(id==='q_north')p.north=((+e.target.value||0)%360+360)%360;
  else if(id==='q_kwh')p.kwh=num(e.target.value)??0;
  else if(id==='q_budget')p.budget=num(e.target.value)??0;
  else if(id==='q_zone')p.zone=e.target.value;
  else if(id==='q_maxH')p.maxH=num(e.target.value);
  else if(id==='q_maxA')p.maxA=num(e.target.value);
  else return;
  savePlan();if(['q_sun','q_date','q_time','q_north'].includes(id)&&(p.sun||id==='q_sun'))app.lightChanged(false);renderPlan();
 });
 $('tp_plan').addEventListener('change',e=>{if(e.target.id==='q_zone'){state.plan.zone=e.target.value;savePlan();renderPlan()}});
 $('vSave').onclick=()=>{
  const v=state.plan.variants;if(v.length>=8){toast('Max. 8 Varianten.');return}
  const m=metricsNow();v.push({name:`${v.length+1}: ${state.layout==='bridge'?'L + Brücke':state.layout==='l'?'L':'Einzel'}, ${P.rh.toFixed(2)} m`,data:exportData(),m:{tot:m.tot,inn:m.q.inner,h:m.q.height,score:scoreOf(m).total}});
  savePlan();if(v.length>=2)badge('varianten');renderVariants();
 };
 $('varTab').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const v=state.plan.variants;
  if(b.dataset.vd!=null){v.splice(+b.dataset.vd,1);savePlan();renderVariants();return}
  if(b.dataset.vl!=null){const x=v[+b.dataset.vl];try{importCfg(x.data);toast('Geladen: '+x.name)}catch(err){toast('Laden fehlgeschlagen: '+err.message)}}});
 $('tp_plan').querySelector('.exp').addEventListener('click',e=>{
  const x=e.target.closest('button')?.dataset.x;if(!x)return;const f=fileBase(),pr=planPrims(),xm=$('xMsg'),o={title:title(),colors:PCOL};
  const job={png:()=>[f+' Ansicht.png',app.snapshotPNG()],pdf:()=>[f+' Grundriss.pdf',toPDF(pr,o)],svg:()=>[f+' Grundriss.svg',toSVG(pr,o)],dxf:()=>[f+' Grundriss DXF.zip',zip([[f.replace(/[^\x20-\x7e]/g,'_')+' Grundriss.dxf',toDXF(pr)]])],csv:()=>[f+' Mengen und Kosten.csv',quantCSV()]}[x]();
  saveFile(job[0],job[1]).then(()=>{xm.textContent='Gespeichert: '+job[0];badge('export')}).catch(err=>{xm.textContent=err?.code==='declined'?'Abgebrochen.':'Export nicht möglich ('+(err?.code||'Fehler')+').'});
 });
 // Planungs-Modal (Finanzierung, Grundstück) lazy laden, Betrag aus den Gesamtkosten
 $('bPlanModal').onclick=e=>import('./planung.js').then(m=>m.openPlanning({tab:'fin',amount:cost.tot,trigger:e.currentTarget}));
 // Begehung
 $('walkUi').addEventListener('click',e=>{const i=e.target.closest('button')?.dataset.lv;if(i!=null)walkTo(+i)});
 $('wExit').onclick=walkEnd;$('wTog').onclick=()=>{const p=$('wPanel'),o=p.hidden;p.hidden=!o;$('wTog').setAttribute('aria-expanded',o)};$('wInfo').onclick=()=>{$('wInfo').textContent=''};
 for(const b of $('walkUi').querySelectorAll('[data-m]')){const m=b.dataset.m,on=v=>ev=>{ev.preventDefault();walk.keys[m]=v;app.invalidate()};
  b.addEventListener('pointerdown',on(true));for(const ev of['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,on(false))}
 const KEYMAP={ArrowUp:'f',KeyW:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',ArrowRight:'r',KeyA:'sl',KeyD:'sr'};
 addEventListener('keydown',e=>{if(!walk.on||e.target.closest('input,select,textarea'))return;if(e.key==='Escape'){if(!$('wPanel').hidden){$('wPanel').hidden=true;$('wTog').setAttribute('aria-expanded',false)}else walkEnd();return}const m=KEYMAP[e.code];if(m){walk.keys[m]=true;app.invalidate();e.preventDefault()}});
 addEventListener('keyup',e=>{const m=KEYMAP[e.code];if(m)walk.keys[m]=false});
 const cv=a.renderer.domElement;
 cv.addEventListener('pointerdown',e=>{if(!walk.on)return;walk.drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(!walk.on||!walk.drag)return;walk.yaw-=(e.clientX-walk.drag[0])*.004;walk.pitch=Math.max(-1.2,Math.min(1.2,walk.pitch-(e.clientY-walk.drag[1])*.004));walk.drag=[e.clientX,e.clientY];walkApply()});
 cv.addEventListener('pointerup',()=>{walk.drag=null});
 syncPlanUi();
}
