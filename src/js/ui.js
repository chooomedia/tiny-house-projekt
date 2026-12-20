// UI-Verdrahtung: Kamera-Tweens, Regler, Licht, Start und Testmodus.
// applyLight wohnt hier, weil es Szene, Assets, Haus und Materialien beruehrt -
// jeder andere Platz im Modulgraphen wuerde einen Zyklus erzeugen.
import * as THREE from 'three';
import {$,QS,TEST,LAYOUTS,DEF,P,VIEWS,state,reduce} from './state.js';
import {renderer,scene,camera,labels,controls,sunL,hemi,sky,envScene,envSky,pmrem,env,sun} from './scene.js';
import {mat,applyGlass} from './materials.js';
import {assetsSettled,hdri} from './assets.js';
import {build,updateRefl,lamps,dims} from './house.js';

// Kamera
let tw=null;
function go(k,instant){const v=VIEWS[k],p1=new THREE.Vector3(...v),t1=new THREE.Vector3(0,k==='oben'?0:2,0);if(instant||reduce){camera.position.copy(p1);controls.target.copy(t1);return}tw={p0:camera.position.clone(),t0:controls.target.clone(),p1,t1,s:performance.now()};$('views').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===k))}
function zoom(f){camera.position.sub(controls.target).multiplyScalar(f).add(controls.target)}
let lastS='';
function scaleTxt(){const d=camera.position.distanceTo(controls.target),px=renderer.domElement.clientHeight/(2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))),x=3779.53/px,e=10**Math.floor(Math.log10(x)-1),t='1:'+(Math.round(x/e)*e).toLocaleString('de-CH');if(t!==lastS){$('scale').textContent=t;lastS=t}}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);labels.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);

function applyLight(){
 const e=state.eve,el=e?5:38,az=e?250:150;
 sun.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-el),THREE.MathUtils.degToRad(az));
 for(const s of[sky,envSky]){const u=s.material.uniforms;u.turbidity.value=e?8:4;u.rayleigh.value=e?2.6:1.2;u.mieCoefficient.value=e?.008:.004;u.mieDirectionalG.value=.85;u.sunPosition.value.copy(sun)}
 env.rt?.dispose();env.rt=hdri.rt?null:pmrem.fromScene(envScene);scene.environment=(hdri.rt||env.rt).texture;
 sunL.position.copy(sun).multiplyScalar(80);sunL.color.set(e?0xffa060:0xfff2dd);sunL.intensity=e?1.7:3.2;
 hemi.intensity=e?.22:.6;renderer.toneMappingExposure=e?.8:.62;
 scene.fog=new THREE.FogExp2(e?0xb98a6c:0xb5c3c6,e?.011:.009);
 lamps.list.forEach(l=>l.intensity=e?45:0);mat.panel.emissiveIntensity=e?2.5:0;
 applyGlass();updateRefl();
}


// UI
function sync(){
 $('lay').querySelectorAll('button').forEach(b=>{const on=b.dataset.l===state.layout;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 for(const [id,k] of[['bEve','eve'],['bMir','mirror'],['bDim','dims'],['bAuto','auto']]){$(id).classList.toggle('on',state[k]);$(id).setAttribute('aria-pressed',state[k])}
 controls.autoRotate=state.auto;dims.visible=state.dims;
}
$('lay').addEventListener('click',e=>{const l=e.target.closest('button')?.dataset.l;if(!l||l===state.layout)return;state.layout=l;build();applyLight();sync();syncPar()});
$('views').addEventListener('click',e=>{const v=e.target.closest('button')?.dataset.v;if(v)go(v)});
$('bEve').onclick=()=>{state.eve=!state.eve;applyLight();sync()};
$('bMir').onclick=()=>{state.mirror=!state.mirror;applyGlass();sync()};
$('bDim').onclick=()=>{state.dims=!state.dims;sync()};
$('bAuto').onclick=()=>{state.auto=!state.auto;sync()};
$('zIn').onclick=()=>zoom(.8);$('zOut').onclick=()=>zoom(1.25);
controls.addEventListener('start',()=>{tw=null});
const PF={h:v=>v.toFixed(2)+' m',kr:v=>(v==2?'0.50':'2.25')+' m',stair:v=>v.toFixed(2)+' m',rail:v=>v.toFixed(2)+' m',sag:v=>v.toFixed(2)+' m',mast:v=>v.toFixed(1)+' m'};
function syncPar(){for(const k in PF){$('p_'+k).value=P[k];const o=$('o_'+k);o.textContent=PF[k](+P[k]);o.classList.toggle('warn',k==='stair'&&P.stair<1.8);if(k==='stair')o.title=P.stair<1.8?'Unter 1.80 m: nur als Nebentreppe empfohlen':''}$('p_sail').checked=P.sail;const t=state.layout==='bridge';['p_kr','p_stair','p_rail','p_sag','p_mast','p_sail'].forEach(i=>$(i).disabled=!t)}
let rb=0;function rebuild(){cancelAnimationFrame(rb);rb=requestAnimationFrame(()=>{build();applyLight()})}
$('pp').addEventListener('input',e=>{const id=e.target.id.slice(2);if(id==='sail')P.sail=e.target.checked;else if(id in PF)P[id]=+e.target.value;syncPar();rebuild()});
$('pReset').onclick=()=>{Object.assign(P,DEF);syncPar();rebuild()};
$('bPar').onclick=()=>{const p=$('pp'),o=p.hidden;p.hidden=!o;$('bPar').classList.toggle('on',o);$('bPar').setAttribute('aria-expanded',o)};


function start(d){
 if(TEST)d=null;
 if(d&&typeof d==='object'){const{p,...r}=d;Object.assign(state,r);if(p)Object.assign(P,p)}
 state.p=P;
 if(!LAYOUTS[state.layout])state.layout='bridge';
 if(TEST)Object.assign(state,{layout:'bridge',eve:false,mirror:true,dims:true,auto:false}),Object.assign(P,DEF);
 syncPar();
 resize();build();applyLight();sync();
 if(TEST){
  // Genau ein Frame nach allen Assets und Fonts: kein Loop, kein Tween, keine Damping-Reste
  const k=VIEWS[QS.get('view')]?QS.get('view'):'ecke';
  go(k,true);$('load').remove();
  (async()=>{await assetsSettled;await document.fonts.ready;
   controls.update();renderer.render(scene,camera);labels.render(scene,camera);scaleTxt();
   window.__ok=1;window.__ready=true})();
  return;
 }
 go('ecke',true);
 let first=true;
 renderer.setAnimationLoop(now=>{
  if(tw){let t=Math.min(1,(now-tw.s)/900);t=t<.5?2*t*t:1-((-2*t+2)**2)/2;camera.position.lerpVectors(tw.p0,tw.p1,t);controls.target.lerpVectors(tw.t0,tw.t1,t);if(t>=1)tw=null}
  controls.update();renderer.render(scene,camera);labels.render(scene,camera);scaleTxt();
  if(first){first=false;window.__ok=1;const l=$('load');l.style.opacity=0;setTimeout(()=>l.remove(),500)}
 });
}
export {start};
