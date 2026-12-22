// Renderer, Szene, Kamera, Licht, Himmel und Spiegelkamera.
// Holder statt reassignedem let: env.rt traegt das Sky-PMREM, das applyLight
// in ui.js ersetzen oder wegwerfen darf. Importierte let sind von aussen nicht
// neu zu belegen, darum das Objekt.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {CSS2DRenderer} from 'three/addons/renderers/CSS2DRenderer.js';
import {$} from './state.js';

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}
catch(e){$('lt').textContent='WebGL ist in diesem Browser nicht verfügbar.';throw e}
// Qualitätsstufe (A16): einmal beim Laden bestimmt. dPR, Schattenkarte,
// Bloom-Abtastung und Baumzahl leiten sich davon ab; mobil runter, Desktop hoch.
export const MOB=matchMedia('(pointer:coarse)').matches||innerWidth<820;
export const QUAL={tier:MOB?'mittel':'hoch',dpr:MOB?1.5:2,shadow:MOB?1024:2048,bloomHalf:MOB,msaa:MOB?2:4,trees:MOB?.6:1};
renderer.setPixelRatio(Math.min(devicePixelRatio,QUAL.dpr));
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
// Schatten nur bei Licht-/Geometriewechsel neu berechnen (A16): Die
// DirectionalLight-Schatten haengen an Lichtposition und Geometrie, nicht an
// der Kameraposition - ein Dauer-Update ist Verschwendung und Flacker-Quelle.
// applyLight in ui.js setzt shadowMap.needsUpdate=true.
renderer.shadowMap.autoUpdate=false;
export {renderer};

export const scene=new THREE.Scene();
// near 0.3 (minDistance der Kamera ist 3, nichts naeher), far 1000 reicht
// fuer Boden (Radius 420) und Sky-Ecken (scale 900 -> 779 + Kameramarge).
export const camera=new THREE.PerspectiveCamera(40,1,0.3,1000);
export const labels=new CSS2DRenderer();labels.domElement.className='labels';document.body.appendChild(labels.domElement);
export const controls=new OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,dampingFactor:.07,minDistance:3,maxDistance:170,maxPolarAngle:Math.PI*.495,autoRotateSpeed:.6});

// Licht und Himmel
export const sunL=new THREE.DirectionalLight(0xffffff,3);sunL.castShadow=true;sunL.shadow.mapSize.set(QUAL.shadow,QUAL.shadow);
// Schattenkamera eng um das Haus (A16): ±30 statt ±36. Das Haus mit
// Schattenwurf braucht etwa ±14; der Rest deckt den nächsten Busch-Ring
// (ab 26 m) bis zum Lichtungsrand (36 m) ab. Texelmass: 2048/60 ≈ 34 px/m.
Object.assign(sunL.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:220});
sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.03;scene.add(sunL);
export const hemi=new THREE.HemisphereLight(0xcfe3ff,0x3a3020,.6);scene.add(hemi);
// Sky-Box knapp halten (A16): halbe Kante 450 > Bodenradius 420, Ecken bei
// 779 plus Kameramarge 170 bleiben unter far 1000. Der Sky-Shader färbt
// richtungsbasiert, die Skala ist darum optisch neutral.
export const sky=new Sky();sky.scale.setScalar(900);scene.add(sky);
export const envScene=new THREE.Scene(),envSky=new Sky();envSky.scale.setScalar(2000);envScene.add(envSky);
export const pmrem=new THREE.PMREMGenerator(renderer);
export const env={rt:null};
export const sun=new THREE.Vector3();
export const aniso=renderer.capabilities.getMaxAnisotropy();

// Spiegelung: Würfelkamera sieht den Wald
// HalfFloat hält helle Himmels- und Sonnenwerte in der Spiegelung (kein Clipping bei 1.0),
// Auflösung nach Qualitätsstufe.
const CUBE={generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,type:THREE.HalfFloatType};
export const cubeRT=new THREE.WebGLCubeRenderTarget(MOB?512:1024,CUBE);
export const cubeCam=new THREE.CubeCamera(.5,1500,cubeRT);scene.add(cubeCam);
// Zweite Würfelkamera im Glaszylinder auf dem Dach (Phase 4, Schritt 9): der
// Zylinder spiegelt seine Umgebung von dort, nicht vom Hauszentrum aus.
export const cubeRT2=new THREE.WebGLCubeRenderTarget(512,CUBE);
export const cubeCam2=new THREE.CubeCamera(.3,1500,cubeRT2);scene.add(cubeCam2);