import * as THREE from 'three';
import { buildPedestrian } from '../vehicleBuilder';
import { POLICE_STATION, UNDERGROUND_DEALER, POLICE_PATROLS } from '../interactions/security';

/** Models are fictional, deliberately not representations of identifiable local businesses. */
export function isSafetyDriveway(x: number, z: number): boolean {
  return [POLICE_STATION, UNDERGROUND_DEALER].some(place => Math.abs(x-place.x) < 10 && z >= place.z + 17 && z <= place.z + 50);
}
export function buildSafetyPlaces(world: THREE.Group, resources: Array<{dispose: () => void}>, colliders: Array<{minX:number;maxX:number;minZ:number;maxZ:number}>): void {
  for (const [place, police] of [[POLICE_STATION, true], [UNDERGROUND_DEALER, false]] as const) {
    const group = new THREE.Group(); group.name = police ? 'PoliceStation' : 'FictionalDealer'; group.position.set(place.x, .24, place.z); world.add(group);
    const wall = new THREE.MeshStandardMaterial({color: police ? '#d5dce4' : '#8e867d', roughness:.85});
    const accent = new THREE.MeshStandardMaterial({color: police ? '#1d4ed8' : '#352a2b', roughness:.7});
    const ground = new THREE.MeshStandardMaterial({color:'#78838c',roughness:.95});
    const glass = new THREE.MeshStandardMaterial({color:'#6098ad',transparent:true,opacity:.35,depthWrite:false});
    resources.push(wall,accent,ground,glass);
    function box(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material){ const geo=new THREE.BoxGeometry(w,h,d);resources.push(geo);const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=true;group.add(mesh); }
    box(50,.15,43,0,.08,0,ground); box(16,.12,30,0,.06,33,ground);
    box(38,.2,24,0,.2,-3,wall); box(38,6,.7,0,3.2,-15,wall);
    box(.7,6,24,-19,3.2,-3,wall);box(.7,6,24,19,3.2,-3,wall);
    box(15.5,6,.7,-11.25,3.2,9,wall);box(15.5,6,.7,11.25,3.2,9,wall);box(7,2,.7,0,5.2,9,wall);
    box(38,.5,24,0,6.4,-3,accent); box(5.8,2.5,.15,0,1.8,9.2,glass);
    box(7,1,2,-10,.8,0,accent); // desk inside
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');
    if(ctx){ctx.fillStyle=police?'#1741a6':'#312729';ctx.fillRect(0,0,512,128);ctx.fillStyle='#fff';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.fillText(police?'POLİS KARAKOLU':'ARKA SOKAK',256,55);ctx.font='bold 22px sans-serif';ctx.fillText(police?'DANIŞMA · GBT · RUHSAT':'KURGU MEKÂN',256,98);}
    const tex=new THREE.CanvasTexture(canvas);const sign=new THREE.MeshBasicMaterial({map:tex});resources.push(tex,sign);box(18,1.6,.3,0,5.5,9.5,sign);
    const x=place.x,z=place.z;
    colliders.push({minX:x-19,maxX:x+19,minZ:z-15.4,maxZ:z-14.6},{minX:x-19.4,maxX:x-18.6,minZ:z-15,maxZ:z+9},{minX:x+18.6,maxX:x+19.4,minZ:z-15,maxZ:z+9},{minX:x-19,maxX:x-3.5,minZ:z+8.6,maxZ:z+9.4},{minX:x+3.5,maxX:x+19,minZ:z+8.6,maxZ:z+9.4});
    if (!police) {
      const dealer=buildPedestrian('#3c3433','#17191d','#d9a077','#201c1b',{hasCap:true,capColor:'#292b31'});
      dealer.group.position.set(4,0,16); dealer.group.rotation.y=Math.PI; dealer.group.name='FictionalDealerNpc';group.add(dealer.group);
      dealer.group.traverse(obj=>{if(obj instanceof THREE.Mesh){ resources.push(obj.geometry); if(Array.isArray(obj.material)) resources.push(...obj.material);else resources.push(obj.material); }});
    }
  }
  for (const [index, pos] of POLICE_PATROLS.entries()) {
    const officer=buildPedestrian('#18346a','#132344','#e8b892','#1f2937',{hasCap:true,capColor:'#152f60'});
    officer.group.name=`PoliceOfficer-${index}`;officer.group.position.set(pos.x,.24,pos.z);officer.group.rotation.y=Math.PI;world.add(officer.group);
    officer.group.traverse(obj=>{if(obj instanceof THREE.Mesh){resources.push(obj.geometry);if(Array.isArray(obj.material)) resources.push(...obj.material);else resources.push(obj.material);}});
  }
}
