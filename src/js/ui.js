// UI-Verdrahtung: Kamera-Tweens, Regler, Licht, Start und Testmodus.
// applyLight wohnt hier, weil es Szene, Assets, Haus und Materialien beruehrt -
// jeder andere Platz im Modulgraphen wuerde einen Zyklus erzeugen.
import * as THREE from 'three';
import {$,QS,TEST,LAYOUTS,DEF,P,VIEWS,state,reduce,LED_PRESETS,migrateParams} from './state.js';
import {renderer,scene,camera,labels,controls,sunL,hemi,sky,envScene,envSky,pmrem,env,sun,QUAL} from './scene.js';
import {mat,applyGlass} from './materials.js';
import {assetsSettled,hdri,hdriEve} from './assets.js';
import {build,updateRefl,applyLevels,lamps,leds,dims,house,kellerC,site} from './house.js';
import {upgradeTrees} from './forest.js';
import {carSettled} from './site.js';
import {tick} from './anim.js';
import {initSidebar,syncAll,sync,renderAreas,renderCost} from './sidebar.js';
import {initPlan,renderPlan,sunNow,walkStart,walkTick,walking,onBuild,badge,planExport,planImport,PLAN_DEF} from './plan.js';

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
 // Sonnenstudie (Planung): Sonnenstand aus Datum, Uhrzeit, Standort; daraus Tag/Abend/Nacht.
 let sv=null;if(state.plan?.sun){sv=sunNow();state.night=sv.elevation<=-1;state.eve=!state.night&&sv.elevation<10}
 const n=state.night,e=state.eve,el=n?-12:e?5:38,az=(e||n)?250:150;
 const moon=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(50),THREE.MathUtils.degToRad(250));
 sun.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-el),THREE.MathUtils.degToRad(az));
 if(sv&&!n)sun.copy(sv.v.y<.02?new THREE.Vector3(sv.v.x,.02,sv.v.z).normalize():sv.v);
 if(n)badge('nacht');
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
 mat.bollard.emissiveIntensity=n?6:e?3:0;mat.pool.opacity=n?.55:e?.3:0;
 // LED-Farbe und -Helligkeit aus state.led (A11); die Basis-Intensität kommt
 // vom Lichtmodus, state.led.int ist ein zusätzlicher Faktor.
 mat.led.emissive.set(state.led.color);mat.cove.color.set(state.led.color).multiplyScalar(1.4);mat.led.emissiveIntensity=(n?4:e?2:0)*(state.led.int??1);leds.list.forEach(o=>o.visible=e||n);if(e||n)ensureComposer();
 applyGlass();updateRefl();
 // Schatten erst NACH der Spiegelkamera neu berechnen (A16): updateRefl
 // blendet das Haus aus und würde die Schattenkarte sonst ohne Haus füllen.
 renderer.shadowMap.needsUpdate=true;
 dirty=true;
}


// Verdrahtung Seitenleiste und Planung (keine Importe zurück nach ui.js)
let rb=0;
function rebuildNow(){build();applyLight();renderAreas();renderCost();onBuild()}
const app={
 scene,camera,controls,renderer,
 sitePath:()=>site.path,
 rebuild:()=>{cancelAnimationFrame(rb);rb=requestAnimationFrame(rebuildNow)},rebuildNow,
 light:()=>applyLight(),
 lightChanged:manual=>{if(manual&&state.plan.sun){state.plan.sun=false;try{localStorage.setItem('th3d-plan',JSON.stringify(state.plan))}catch{}$('q_sun').checked=false}applyLight();sync()},
 glass:()=>{applyGlass();dirty=true},dims:()=>{dims.visible=state.dims;dirty=true},auto:()=>{controls.autoRotate=state.auto;dirty=true},
 levels:()=>{applyLevels();dirty=true},peek:k=>{applyLevels(k);dirty=true},
 setDims:v=>{dims.visible=v;dirty=true},stopTween:()=>{tw=null},invalidate:()=>{dirty=true},
 afterSync:()=>{controls.autoRotate=state.auto&&!walking();dims.visible=state.dims&&!walking()},afterWalk:()=>sync(),
 onCost:()=>renderPlan(),badge,
 planExport,planImport,
 rayTargets:()=>[house,...scene.children.filter(o=>o.isInstancedMesh)],
 snapshotPNG:()=>{renderNow();const b=atob(renderer.domElement.toDataURL('image/png').split(',')[1]);return Uint8Array.from(b,c=>c.charCodeAt(0))}
};
$('views').addEventListener('click',e=>{const v=e.target.closest('button')?.dataset.v;if(v==='walk')walkStart();else if(v)go(v)});
$('zIn').onclick=()=>zoom(.8);$('zOut').onclick=()=>zoom(1.25);
controls.addEventListener('start',()=>{tw=null});
controls.addEventListener('change',()=>{dirty=true});
let lastH='';
function scaleHint(){const t=$('scale').textContent;if(t===lastH)return;lastH=t;const r=+t.slice(2).replace(/\D/g,'');const h=`Massstab ${t}: 1 cm am Bildschirm entspricht etwa ${(r/100).toLocaleString('de-CH',{maximumFractionDigits:2})} m in echt, gemessen in der Bildmitte. Ändert sich beim Zoomen; genau nur bei 96 dpi.`;$('sclBox').title=h;$('sclNote').textContent=h}

function start(d){
 if(TEST)d=null;
 if(d&&typeof d==='object'){const{p,...r}=d;Object.assign(state,r);if(p)Object.assign(P,migrateParams(p))}
 state.p=P;
 if(!LAYOUTS[state.layout])state.layout='bridge';
 if(!['view','bau','cost','plan'].includes(state.tab))state.tab='view';
 try{const nm=localStorage.getItem('th3d-name');if(nm!==null&&!d?.name)state.name=nm}catch{}
 if(typeof state.name!=='string')state.name='Tiny House im Wald';
 if(TEST)Object.assign(state,{layout:'bridge',eve:false,night:false,mirror:true,dims:true,auto:false,motion:false,side:false,tab:'view',name:'Tiny House im Wald',plan:null}),Object.assign(P,DEF);
 // Test-Presets: ?s=<json> setzt state-Felder NACH dem harten Reset; cost:true öffnet die Kosten in der Seitenleiste.
 if(TEST){const s=QS.get('s');if(s){try{const o=JSON.parse(s);if(o.cost){state.side=true;state.tab='cost'}delete o.cost;Object.assign(state,o)}catch(e){}}}
 initSidebar(app);initPlan(app);
 if(TEST)state.plan={...PLAN_DEF,steps:{},badges:{},variants:[],seen:{}};
 resize();build();applyLight();renderAreas();renderCost();syncAll();
 // EZ-Bäume nachladen (4 MB, Texturen eingebettet); bei Fehler bleiben die Low-Poly-Bäume.
 const treesSettled=upgradeTrees().then(()=>{updateRefl();renderer.shadowMap.needsUpdate=true;dirty=true}).catch(e=>console.warn('EZ-Tree nicht geladen, Low-Poly-Bäume bleiben:',e?.message||e));

 if(TEST){
  // Genau ein Frame nach allen Assets und Fonts: kein Loop, kein Tween, keine Damping-Reste
  const k=VIEWS[QS.get('view')]?QS.get('view'):'ecke';
  go(k,true);$('load').remove();
  (async()=>{await assetsSettled;await treesSettled;await carSettled;await document.fonts.ready;updateRefl();renderer.shadowMap.needsUpdate=true;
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
 let first=true,lastA=0;
 // Gras und Wasser bewegen sich nur mit Schalter "Bewegung" und ohne
 // prefers-reduced-motion; reine Animations-Frames höchstens 30 pro Sekunde
 // (Strom sparen), Eingaben weiter 60. Ohne Bewegung bleibt Render-on-demand.
 const ANIM=!reduce;
 carSettled.then(ok=>{if(ok){updateRefl();renderer.shadowMap.needsUpdate=true;dirty=true}});
 // Alles nachgeladen (Texturen, Bäume, Fahrzeug): Signal für Smoke-Tests
 Promise.allSettled([assetsSettled,treesSettled,carSettled]).then(()=>{window.__settled=true});
 // Render-on-demand (A16): gerendert wird nur bei Tween, Damping-Reste,
 // Benutzereingabe oder dirty-Flag - im Stillstand bleibt die GPU idle.
 renderer.setAnimationLoop(now=>{
  if(tw){let t=Math.min(1,(now-tw.s)/900);t=t<.5?2*t*t:1-((-2*t+2)**2)/2;camera.position.lerpVectors(tw.p0,tw.p1,t);controls.target.lerpVectors(tw.t0,tw.t1,t);if(t>=1)tw=null;dirty=true}
  if(walking()&&walkTick(now))dirty=true;
  if(ANIM&&state.motion&&!document.hidden&&now-lastA>=33){lastA=now;tick(now/1000);dirty=true}
  const moved=walking()?false:controls.update();
  if(dirty||moved||(state.auto&&!walking())){dirty=false;renderNow();labels.render(scene,camera);scaleTxt();scaleHint()}
  if(first){first=false;window.__ok=1;const l=$('load');l.style.opacity=0;setTimeout(()=>l.remove(),500)}
 });
}
export {start};
