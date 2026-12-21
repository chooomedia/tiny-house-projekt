// UI-Verdrahtung: Kamera-Tweens, Regler, Licht, Start und Testmodus.
// applyLight wohnt hier, weil es Szene, Assets, Haus und Materialien beruehrt -
// jeder andere Platz im Modulgraphen wuerde einen Zyklus erzeugen.
import * as THREE from 'three';
import {$,QS,TEST,LAYOUTS,DEF,P,VIEWS,state,reduce,LED_PRESETS,migrateParams} from './state.js';
import {renderer,scene,camera,labels,controls,sunL,hemi,sky,envScene,envSky,pmrem,env,sun,QUAL} from './scene.js';
import {mat,applyGlass} from './materials.js';
import {assetsSettled,hdri,hdriEve} from './assets.js';
import {build,updateRefl,applyLevels,lamps,leds,dims,house,kellerC} from './house.js';
import {metrics} from './metrics.js';
// Kostenlogik ist shared mit kosten.html (Phase 3, Datenmodell): eine Quelle.
import {D,chf,calc as calcAll} from './costs.js';

// Kamera
let tw=null;
// Render-on-demand (A16): dirty=true erzwingt einen Frame bei Änderungen, die
// controls.update() nicht als Bewegung meldet (Licht, Aufbau, Resize, Zoom).
let dirty=true;
function go(k,instant){const v=VIEWS[k];let p1=new THREE.Vector3(...v.p),t1=new THREE.Vector3(...v.t);
 // Keller: Kamera aus dem Kellerzentrum und Ø ableiten (Ø bis 16 m), Ebene einschalten.
 if(k==='keller'&&state.layout==='bridge'){t1=kellerC.clone();p1=t1.clone().add(new THREE.Vector3(-.9,.8,1).multiplyScalar(P.kel*.9+4));if(!state.levels.cellar){state.levels.cellar=true;applyLevels();sync()}}if(instant||reduce){camera.position.copy(p1);controls.target.copy(t1);dirty=true;return}tw={p0:camera.position.clone(),t0:controls.target.clone(),p1,t1,s:performance.now()};$('views').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===k))}
function zoom(f){camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);dirty=true}
let lastS='';
function scaleTxt(){const d=camera.position.distanceTo(controls.target),px=renderer.domElement.clientHeight/(2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))),x=3779.53/px,e=10**Math.floor(Math.log10(x)-1),t='1:'+(Math.round(x/e)*e).toLocaleString('de-CH');if(t!==lastS){$('scale').textContent=t;lastS=t}}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);labels.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();if(comp){comp.setSize(w,h);bloomP&&bloomP.setSize(w*(QUAL.bloomHalf?.5:1),h*(QUAL.bloomHalf?.5:1))}dirty=true}
// Bloom ueber postprocessing (pmndrs): Peer-Range zu three 0.169 belegt,
// docs/research/led.md. Der Composer wird lazy beim ersten Abend/Nacht gebaut,
// Tag rendert direkt; ein Import-Fehlschlag faellt auf direktes Rendern zurueck.
let comp=null,compP=null,bloomP=null;
const bloomRes=()=>new THREE.Vector2(innerWidth*(QUAL.bloomHalf?.5:1),innerHeight*(QUAL.bloomHalf?.5:1));
function ensureComposer(){
 if(comp||compP)return compP;
 compP=import('postprocessing').then(m=>{
  // MSAA im Composer (A16): Canvas-antialias wirkt nur beim Direktrendern, im
  // Composer übernimmt die Multisampling des Render-Targets - kein doppeltes AA.
  comp=new m.EffectComposer(renderer,{multisampling:QUAL.msaa});
  comp.addPass(new m.RenderPass(scene,camera));
  bloomP=new m.UnrealBloomPass(bloomRes(),.55,.4,1);
  comp.addPass(bloomP);
  return comp}).catch(()=>{comp=null;compP=null;return null});
 return compP;
}
const useComp=()=>(state.eve||state.night)&&comp;
function renderNow(){useComp()?comp.render():renderer.render(scene,camera)}
addEventListener('resize',resize);

function applyLight(){
 // Drei Zustände: Tag, Abend, Nacht. Nacht folgt dem Lichtrezept aus
 // docs/research/hdri.md: Abend-HDRI nur gedimmt als Reflexions-Environment,
 // dunkler Himmel, kühles Mondlicht, dichter Fog, Innenlicht als Hauptlicht.
 // Alle Nacht-Werte sind Annahmen und per Screenshot nachjustiert.
 // Nacht: Sonnenstand für den Sky-Shader unter dem Horizon (dunkler Himmel),
 // das Mondlicht als DirectionalLight kommt separat von oben (kühl, schwach).
 const n=state.night,e=state.eve,el=n?-12:e?5:38,az=(e||n)?250:150;
 const moon=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(50),THREE.MathUtils.degToRad(250));
 sun.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-el),THREE.MathUtils.degToRad(az));
 for(const s of[sky,envSky]){const u=s.material.uniforms;u.turbidity.value=n?10:e?8:4;u.rayleigh.value=n?.6:e?2.6:1.2;u.mieCoefficient.value=n?.002:e?.008:.004;u.mieDirectionalG.value=.85;u.sunPosition.value.copy(sun)}
 // PMREM-Fallback (ohne HDRI, z.B. claude.ai-Vorschau): die envSky-Box liegt
 // bei halber Kante 1000, die Default-far 100 von fromScene schneide sie weg
 // - darum near/far 1/2000 übergeben (A16, Plan Schritt 4).
 env.rt?.dispose();env.rt=(hdri.rt||hdriEve.rt)?null:pmrem.fromScene(envScene,0,1,2000);
 const base=hdri.rt||env.rt,eve=hdriEve.rt||base;
 scene.environment=((e||n)?eve:base).texture;
 scene.environmentIntensity=n?.15:e?.35:1;
 sunL.position.copy(n?moon:sun).multiplyScalar(80);
 if(n){sunL.color.set(0x9fb8d8);sunL.intensity=.9}else{sunL.color.set(e?0xffa060:0xfff2dd);sunL.intensity=e?1.7:3.2}
 hemi.intensity=n?.12:e?.22:.6;renderer.toneMappingExposure=n?.9:e?.8:.62;
 scene.fog=new THREE.FogExp2(n?0x0a0f14:e?0xb98a6c:0xb5c3c6,n?.02:e?.011:.009);
 lamps.list.forEach(l=>l.intensity=n?60:e?45:0);mat.panel.emissiveIntensity=n?3.5:e?2.5:0;
 // LED-Farbe und -Helligkeit aus state.led (A11); die Basis-Intensität kommt
 // vom Lichtmodus, state.led.int ist ein zusätzlicher Faktor.
 mat.led.emissive.set(state.led.color);mat.cove.color.set(state.led.color).multiplyScalar(1.4);mat.led.emissiveIntensity=(n?4:e?2:0)*(state.led.int??1);leds.list.forEach(o=>o.visible=e||n);if(e||n)ensureComposer();
 applyGlass();updateRefl();
 // Schatten erst NACH der Spiegelkamera neu berechnen (A16): updateRefl
 // blendet das Haus aus und würde die Schattenkarte sonst ohne Haus füllen.
 renderer.shadowMap.needsUpdate=true;
 dirty=true;
}


// UI
function sync(){
 $('lay').querySelectorAll('button').forEach(b=>{const on=b.dataset.l===state.layout;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 for(const [id,k] of[['bEve','eve'],['bNight','night'],['bMir','mirror'],['bDim','dims'],['bAuto','auto']]){$(id).classList.toggle('on',state[k]);$(id).setAttribute('aria-pressed',state[k])}
 $('lev').querySelectorAll('button').forEach(b=>{const on=!!state.levels[b.dataset.k];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 controls.autoRotate=state.auto;dims.visible=state.dims;
}
// Ebenen (A12): Toggles ohne Rebuild - applyLevels() schaltet Sichtbarkeit
// und Ghost-Material direkt um.
$('lev').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;state.levels[k]=!state.levels[k];applyLevels();sync();dirty=true});
$('lay').addEventListener('click',e=>{const l=e.target.closest('button')?.dataset.l;if(!l||l===state.layout)return;state.layout=l;build();applyLight();sync();syncPar();if(!$('cost').hidden)renderCost()});
$('views').addEventListener('click',e=>{const v=e.target.closest('button')?.dataset.v;if(v)go(v)});
$('bEve').onclick=()=>{state.eve=!state.eve;if(state.eve)state.night=false;applyLight();sync()};
$('bNight').onclick=()=>{state.night=!state.night;if(state.night)state.eve=false;applyLight();sync()};
$('bMir').onclick=()=>{state.mirror=!state.mirror;applyGlass();sync()};
$('bDim').onclick=()=>{state.dims=!state.dims;sync()};
$('bAuto').onclick=()=>{state.auto=!state.auto;sync()};
$('zIn').onclick=()=>zoom(.8);$('zOut').onclick=()=>zoom(1.25);
controls.addEventListener('start',()=>{tw=null});
controls.addEventListener('change',()=>{dirty=true});
const PF={rh:v=>v.toFixed(2)+' m',kr:v=>(v==2?'0.50':'2.25')+' m',stair:v=>v.toFixed(2)+' m',auf:v=>v.toFixed(2)+' m',kel:v=>v.toFixed(2)+' m',rail:v=>v.toFixed(2)+' m',sag:v=>v.toFixed(2)+' m'};
function syncPar(){for(const k in PF){$('p_'+k).value=P[k];const o=$('o_'+k);o.textContent=PF[k](+P[k]);o.classList.toggle('warn',k==='stair'&&P.stair<1.8);if(k==='stair')o.title=P.stair<1.8?'Unter 1.80 m: nur als Nebentreppe empfohlen':''}$('p_sail').checked=P.sail;const t=state.layout==='bridge';['p_kr','p_stair','p_auf','p_rail','p_sag','p_sail'].forEach(i=>$(i).disabled=!t)}
let rb=0;function rebuild(){cancelAnimationFrame(rb);rb=requestAnimationFrame(()=>{build();applyLight();if(!$('cost').hidden)renderCost()})}
$('pp').addEventListener('input',e=>{const id=e.target.id.slice(2);if(id==='sail')P.sail=e.target.checked;else if(id in PF)P[id]=+e.target.value;syncPar();rebuild()});
$('pReset').onclick=()=>{Object.assign(P,DEF);syncPar();rebuild()};
$('bPar').onclick=()=>{const p=$('pp'),o=p.hidden;p.hidden=!o;$('bPar').classList.toggle('on',o);$('bPar').setAttribute('aria-expanded',o)};
// LED-Regler (A11): Presets, freier Farbwähler, Helligkeitsfaktor.
function syncLedUi(){$('p_ledColor').value=state.led.color;$('p_ledInt').value=state.led.int;$('o_ledInt').textContent=(+state.led.int).toFixed(2);$('ledPre').querySelectorAll('button').forEach(b=>b.classList.toggle('on',LED_PRESETS[b.dataset.p]===state.led.color))}
$('ledPre').addEventListener('click',e=>{const b=e.target.closest('button')?.dataset.p;if(!b)return;state.led.preset=b;state.led.color=LED_PRESETS[b];syncLedUi();applyLight()});
$('p_ledColor').addEventListener('input',e=>{state.led.color=e.target.value;state.led.preset='';syncLedUi();applyLight()});
$('p_ledInt').addEventListener('input',e=>{state.led.int=+e.target.value;syncLedUi();applyLight()});

// Kosten-Sidebar (A13): Gruppen und Total aus costs.js (calc ueber die
// Default-Werte D), Mengen aus metrics.js, Split Belegt/Annahmen. Editieren
// bleibt kosten.html; hier steht der Stand der Annahmen plus die Geometrie-
// mengen der aktuellen Konfiguration.
const CHL={'Wasser und Abwasser':'pipes','Strom (Insel)':'pipes'};
function renderCost(){
 const r=calcAll(D),mt=metrics(P,state);
 const rows=r.grp.map(([n,x])=>`<div class="crow"${CHL[n]?` data-hl="${CHL[n]}"`:''}><span>${n}</span><b>${chf(x)}</b></div>`).join('');
 const mrows=[['Grundfläche',mt.area+' m²'],['Glas (Näherung)',mt.glass.toFixed(1)+' m²'],['Dielen (Näherung)',mt.deck.toFixed(1)+' m²'],['Geländer (Näherung)',mt.rail.toFixed(1)+' m'],['Kellervolumen',mt.cellarVol.toFixed(1)+' m³']];
 $('cTot').textContent=chf(r.tot);
 $('cBody').innerHTML=rows+'<div class="csep"></div>'+mrows.map(([n,x])=>`<div class="crow"><span>${n}</span><b>${x}</b></div>`).join('')+'<div class="csep"></div><div class="crow"><span>Belegt: '+chf(r.q)+'</span><span>Annahmen: '+chf(r.ann)+'</span></div>';
}
// Hover/Auswahl (A13): Zeigen auf Wasser/Abwasser oder Strom blendet die
// Anlagenebene (Brunnen, Leitungen, PV) als Ghost ein; Verlassen schaltet
// zurueck auf den Toggle-Zustand. Fundamente sind nicht modelliert.
$('cBody').onpointerover=e=>{const g=e.target.closest('[data-hl]');if(!g||!g.dataset.hl)return;state.levels[g.dataset.hl]=true;applyLevels();sync();dirty=true};
$('cBody').onpointerout=e=>{const g=e.target.closest('[data-hl]');if(!g||!g.dataset.hl)return;state.levels[g.dataset.hl]=false;applyLevels();sync();dirty=true};
$('bCost').onclick=()=>{const c=$('cost'),o=c.hidden;c.hidden=!o;$('bCost').classList.toggle('on',o);$('bCost').setAttribute('aria-expanded',o);if(o)renderCost();else{state.levels.pipes=false;applyLevels();sync();dirty=true}};
$('cClose').onclick=()=>$('bCost').click();


function start(d){
 if(TEST)d=null;
 if(d&&typeof d==='object'){const{p,...r}=d;Object.assign(state,r);if(p)Object.assign(P,migrateParams(p))}
 state.p=P;
 if(!LAYOUTS[state.layout])state.layout='bridge';
 if(TEST)Object.assign(state,{layout:'bridge',eve:false,night:false,mirror:true,dims:true,auto:false}),Object.assign(P,DEF);
 // Test-Presets (Schritt 21): ?s=<json> setzt state-Felder NACH dem harten
 // Reset (night, levels); cost:true oeffnet zusaetzlich die Kosten-Sidebar.
 if(TEST){const s=QS.get('s');if(s){try{const o=JSON.parse(s);if(o.cost)$('bCost').click();delete o.cost;Object.assign(state,o)}catch(e){}}}
 syncPar();syncLedUi();
 resize();build();applyLight();sync();
 if(TEST){
  // Genau ein Frame nach allen Assets und Fonts: kein Loop, kein Tween, keine Damping-Reste
  const k=VIEWS[QS.get('view')]?QS.get('view'):'ecke';
  go(k,true);$('load').remove();
  (async()=>{await assetsSettled;await document.fonts.ready;
   controls.update();renderNow();labels.render(scene,camera);scaleTxt();
   // Flimmer-Gate-Hook (tools/shot.py, A16): minimal um das Ziel orbit,
   // erneut rendern und renderer.info auslesen - nur im Testmodus.
   window.__orbit=deg=>{const t=controls.target,o=camera.position.clone().sub(t),a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);camera.position.set(t.x+o.x*c+o.z*s,camera.position.y,t.z-o.x*s+o.z*c);camera.lookAt(t);controls.update()};
   // Freie Kamera/Ziel für Zusatz-Ansichten (Screenshots, kuenftige Test-Presets).
   window.__cam=camera;window.__ctrl=controls;
   // Szenen-Referenz fuer Debug-/Zusatztests (Level-Zaehlen, Geometrie-Checks).
   window.__scene=scene;window.__house=house;
   window.__render=()=>{renderNow();labels.render(scene,camera)};
   window.__info=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries});
   window.__ok=1;window.__ready=true})();
  return;
 }
 go('ecke',true);
 let first=true;
 // Render-on-demand (A16): gerendert wird nur bei Tween, Damping-Reste,
 // Benutzereingabe oder dirty-Flag - im Stillstand bleibt die GPU idle.
 renderer.setAnimationLoop(now=>{
  if(tw){let t=Math.min(1,(now-tw.s)/900);t=t<.5?2*t*t:1-((-2*t+2)**2)/2;camera.position.lerpVectors(tw.p0,tw.p1,t);controls.target.lerpVectors(tw.t0,tw.t1,t);if(t>=1)tw=null;dirty=true}
  const moved=controls.update();
  if(dirty||moved){dirty=false;renderNow();labels.render(scene,camera);scaleTxt()}
  if(first){first=false;window.__ok=1;const l=$('load');l.style.opacity=0;setTimeout(()=>l.remove(),500)}
 });
}
export {start};
