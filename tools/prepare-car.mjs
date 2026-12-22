// Bereitet das Fahrzeugmodell "Car Concept" (Khronos glTF-Sample-Assets,
// CC-BY-4.0, Eric Chadwick / Darmstadt Graphics Group) für den Konfigurator auf:
// - Khronos- und 3D-Commerce-Logos entfernt (Markenzeichen, nicht Teil der CC-Lizenz):
//   Logo-Bild schwarz, Nummernschild leer, Reifenflanke ohne Schrift, Lenkrad-Emblem weg
// - Lackvariante "Pearly Swirly" fest gesetzt, Variants-Erweiterung entfernt
// - Texturen als WebP (max. 1024 px), Geometrie Meshopt-komprimiert (Decoder im Loader), ungenutzte Daten entfernt
// Einmalig ausführen (Pakete nicht im Projekt, darum --no-save):
//   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 sharp meshoptimizer
//   node tools/prepare-car.mjs <CarConcept.glb> src/assets/models/car.glb
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune,dedup,textureCompress,getBounds,meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import sharp from 'sharp';

const [src,out]=process.argv.slice(2);
if(!src||!out){console.error('Aufruf: node tools/prepare-car.mjs <in.glb> <out.glb>');process.exit(1)}
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptEncoder.ready;io.registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(src),root=doc.getRoot();
const png=async(w,h,rgb)=>new Uint8Array(await sharp({create:{width:w,height:h,channels:3,background:{r:rgb[0],g:rgb[1],b:rgb[2]}}}).png().toBuffer());

// Lackvariante fest setzen (Index aus KHR_materials_variants)
const VARIANT='Pearly Swirly';
for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
 const ext=p.getExtension('KHR_materials_variants');if(!ext)continue;
 for(const m of ext.listMappings())if(m.listVariants().some(v=>v.getName()===VARIANT))p.setMaterial(m.getMaterial());
 p.setExtension('KHR_materials_variants',null);
}
doc.getRoot().listExtensionsUsed().find(e=>e.extensionName==='KHR_materials_variants')?.dispose();

const mat=n=>root.listMaterials().find(m=>m.getName()===n);
// Nummernschild: leer, hell
const lic=mat('License');lic.setBaseColorTexture(null);lic.setBaseColorFactor([.86,.87,.86,1]);
// Logo-Bild (Emissive von Hardware/Spiegel, Basis des Schilds): schwarz
const logo=lic&&root.listTextures().find(t=>t.getImage()&&t.listParents().some(p=>p===mat('Hardware')));
if(logo)logo.setImage(await png(4,4,[0,0,0])).setMimeType('image/png');
// Reifenflanke: einfarbig dunkel, flache Normalen (Schrift und Logos weg)
const tire=mat('Tireside');
tire.getBaseColorTexture()?.setImage(await png(4,4,[30,30,30])).setMimeType('image/png');
tire.getNormalTexture()?.setImage(await png(4,4,[128,128,255])).setMimeType('image/png');
// Emblem im Lenkrad entfernen
for(const n of root.listNodes())if(n.getName()==='InteriorSteeringEmblem')n.dispose();

await doc.transform(prune(),dedup(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024]}),prune());
const b=getBounds(root.listScenes()[0]);
await MeshoptEncoder.ready;await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}));
console.log('Bounds min',b.min.map(v=>v.toFixed(3)).join(' '),'max',b.max.map(v=>v.toFixed(3)).join(' '));
await io.write(out,doc);
