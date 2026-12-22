// Asynchrones Nachladen der CC0-Assets (Poly Haven). Lizenzmanifest:
// src/assets/assets.json, daraus erzeugt src/assets/LICENSES.md
// (tools/licenses.mjs), Pruefung tools/audit-assets.py.
// Fehlt oder laedt ein Asset fehl, bleibt die prozedurale Textur stehen:
// quiet() schluckt den Fehler, applyPBR wird dann nie aufgerufen.
// Holder statt reassignedem let: hdri.rt traegt das PMREM der HDRI, das
// applyLight in ui.js gegen das Sky-PMREM tauscht.
import * as THREE from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {pmrem,scene,aniso} from './scene.js';
import {mat} from './materials.js';
import {ground} from './forest.js';

// Fotorealismus: CC0-Assets asynchron nachladen. Lizenzmanifest: src/assets/assets.json,
// daraus erzeugt: src/assets/LICENSES.md (tools/licenses.mjs), Prüfung: tools/audit-assets.py.
// Fehlt oder lädt ein Asset fehl, bleibt die prozedurale Textur stehen:
// quiet() schluckt den Fehler, applyPBR wird dann nie aufgerufen.
const ASSETS='assets/';
const quiet=pr=>pr.catch(()=>{});
const tl=new THREE.TextureLoader();
const loadTex=(url,srgb)=>new Promise((res,rej)=>tl.load(url,t=>{t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;res(t)},undefined,rej));
const loadSet=dir=>Promise.all([loadTex(dir+'diffuse.jpg',1),loadTex(dir+'roughness.jpg'),loadTex(dir+'normal.jpg')]);
const applyPBR=(m,p,rx,ry)=>{m.map=p[0];m.roughnessMap=p[1];m.normalMap=p[2];if(rx)m.map.repeat.set(rx,ry??rx),m.roughnessMap.repeat.set(rx,ry??rx),m.normalMap.repeat.set(rx,ry??rx);m.needsUpdate=true};
const retiling=(p,rx,ry)=>p.map(t=>{const c=t.clone();c.repeat.set(rx,ry);c.needsUpdate=true;return c});
export const hdri={rt:null};
const hdriP=new Promise(res=>{new RGBELoader().load(ASSETS+'hdri/autumn_forest_02_2k.hdr',t=>{hdri.rt=pmrem.fromEquirectangular(t);t.dispose();scene.environment=hdri.rt.texture;res()},undefined,()=>res())});
// Abend-HDRI (CC0, Poly Haven): traegt den gedimmten Reflexions-Environment von
// Abend und Nacht (applyLight in ui.js); Holder, weil applyLight ihn ersetzen darf.
export const hdriEve={rt:null};
const hdriEveP=new Promise(res=>{new RGBELoader().load(ASSETS+'hdri/dark_autumn_forest_2k.hdr',t=>{hdriEve.rt=pmrem.fromEquirectangular(t);t.dispose();res()},undefined,()=>res())});
// Repeat-Werte spiegeln die bisherigen prozeduralen Texturen (Annahme, per Screenshot nachjustiert)
const loads=[hdriP,hdriEveP,
// Holz innen: Eiche (oak); aussen: dieselbe Eiche zu heller Lärche aufgehellt
// (diffuse-light.jpg, tools/lighten-wood.py). Decks drehen die Bretter um 90°.
quiet(loadSet(ASSETS+'tex/oak/').then(p=>{applyPBR(mat.floor,p,4,2);applyPBR(mat.floorX,retiling(p,.6,.6))})),
quiet(Promise.all([loadTex(ASSETS+'tex/oak/diffuse-light.jpg',1),loadTex(ASSETS+'tex/oak/roughness.jpg'),loadTex(ASSETS+'tex/oak/normal.jpg')]).then(p=>{
 applyPBR(mat.clad,retiling(p,2,1.5));
 const turn=(rx,ry)=>retiling(p,rx,ry).map(t=>{t.rotation=Math.PI/2;return t});
 applyPBR(mat.deck,turn(3,3));applyPBR(mat.deckRound,turn(.8,.8));
})),
quiet(loadSet(ASSETS+'tex/ground/').then(p=>applyPBR(ground.material,p,200))),
// Stahl und Rahmen behalten ihre Farbe, bekommen nur Oberflächendetail
quiet(Promise.all([loadTex(ASSETS+'tex/steel/roughness.jpg'),loadTex(ASSETS+'tex/steel/normal.jpg')]).then(([r,n])=>{r.repeat.set(3,3);n.repeat.set(3,3);for(const m of[mat.steel,mat.frame]){m.roughnessMap=r;m.normalMap=n;m.roughness=1;m.needsUpdate=true}}))];
// Settled auch bei Fehlern, damit der Testmodus nie hängt
export const assetsSettled=Promise.allSettled(loads);

