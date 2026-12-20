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
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
export {renderer};

export const scene=new THREE.Scene();
export const camera=new THREE.PerspectiveCamera(40,1,0.1,3000);
export const labels=new CSS2DRenderer();labels.domElement.className='labels';document.body.appendChild(labels.domElement);
export const controls=new OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,dampingFactor:.07,minDistance:3,maxDistance:170,maxPolarAngle:Math.PI*.495,autoRotateSpeed:.6});

// Licht und Himmel
export const sunL=new THREE.DirectionalLight(0xffffff,3);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);
Object.assign(sunL.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:220});
sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.03;scene.add(sunL);
export const hemi=new THREE.HemisphereLight(0xcfe3ff,0x3a3020,.6);scene.add(hemi);
export const sky=new Sky();sky.scale.setScalar(2000);scene.add(sky);
export const envScene=new THREE.Scene(),envSky=new Sky();envSky.scale.setScalar(2000);envScene.add(envSky);
export const pmrem=new THREE.PMREMGenerator(renderer);
export const env={rt:null};
export const sun=new THREE.Vector3();
export const aniso=renderer.capabilities.getMaxAnisotropy();

// Spiegelung: Würfelkamera sieht den Wald
export const cubeRT=new THREE.WebGLCubeRenderTarget(512,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
export const cubeCam=new THREE.CubeCamera(.5,1500,cubeRT);scene.add(cubeCam);