import {useEffect,useRef} from 'react';
import type {RefObject} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {orbitCue,openingClock,PRELUDE_SECONDS} from './IntroChoreography';

const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
const TAU=Math.PI*2;
const rand=(i:number)=>{const v=Math.sin(i*127.1+81.7)*43758.5453;return v-Math.floor(v);};
function rounded(w:number,h:number,r:number){const s=new THREE.Shape();const x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function faceTexture(kind:string){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;x.clearRect(0,0,256,256);x.textAlign='center';x.textBaseline='middle';if(kind==='card'){x.fillStyle='#a92136';x.font='bold 50px serif';x.fillText('A',38,44);x.fillText('A',218,212);x.beginPath();x.moveTo(128,195);x.bezierCurveTo(8,119,80,52,128,108);x.bezierCurveTo(176,52,248,119,128,195);x.fill();}else{const gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#fff9d6');gr.addColorStop(.4,'#ffd36b');gr.addColorStop(1,'#ba681d');x.fillStyle=gr;x.font='900 198px sans-serif';x.fillText('7',128,139);}const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;}
export function OrbitShow3D({stage}:{stage:RefObject<HTMLElement|null>}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const target=canvas.current,el=stage.current;if(!target||!el)return;
 let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({canvas:target,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
 // CPU-only WebGL can block the main thread long enough to miss entire scenes. Keep the existing Canvas fallback on such devices.
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');const gpu=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):'';if(/swiftshader|llvmpipe|software|softpipe/i.test(gpu)){renderer.dispose();el.dataset.orbitRenderer='canvas';return;}
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.1,100);camera.position.set(0,0,10);camera.lookAt(0,0,0);
 renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();
 const ambient=new THREE.HemisphereLight(0xfff2d1,0x31466b,2.0);scene.add(ambient);
 const key=new THREE.DirectionalLight(0xffe6a0,4.0);key.position.set(-3,5,7);scene.add(key);
 const fill=new THREE.PointLight(0x91d9ff,45,20,2);fill.position.set(4,2,4);scene.add(fill);
 const rim=new THREE.PointLight(0xffb53a,50,20,2);rim.position.set(-2,-1,-2);scene.add(rim);
 const gold=new THREE.MeshStandardMaterial({color:0xe3ab48,metalness:.82,roughness:.22,envMapIntensity:1.25});
 const ivory=new THREE.MeshStandardMaterial({color:0xfff5dc,metalness:.07,roughness:.31});
 const jade=new THREE.MeshStandardMaterial({color:0x175ba5,metalness:.25,roughness:.24});
 const ruby=new THREE.MeshStandardMaterial({color:0xe8464d,metalness:.18,roughness:.22});
 const cream=new THREE.MeshStandardMaterial({color:0xffdf91,metalness:.32,roughness:.22});
 const cardTex=faceTexture('card'),numberTex=faceTexture('number');
 function mesh(geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);return m;}
 function disk(r:number,d:number,mat:THREE.Material,z:number){const m=mesh(new THREE.CylinderGeometry(r,r,d,48),mat,0,0,z);m.rotation.x=Math.PI/2;return m;}
 function panel(w:number,h:number,mat:THREE.Material){const geo=new THREE.ExtrudeGeometry(rounded(w,h,.11),{depth:.105,bevelEnabled:true,bevelThickness:.035,bevelSize:.04,bevelSegments:3,curveSegments:10,steps:1});geo.translate(0,0,-.052);return mesh(geo,mat);}
 function decal(tex:THREE.Texture,w:number,h:number,z:number){return mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),0,0,z);}
 const cards=new THREE.Group();const rear=panel(.70,1.00,gold);rear.rotation.z=-.17;rear.position.set(-.13,.03,-.15);cards.add(rear,panel(.72,1.03,ivory),decal(cardTex,.64,.89,.101));
 const seven=new THREE.Group();seven.add(panel(.86,.86,gold));const tile=panel(.75,.75,jade);tile.position.z=.07;seven.add(tile,decal(numberTex,.65,.65,.175));
 const clock=new THREE.Group();clock.add(disk(.46,.14,gold,0),disk(.40,.055,ivory,.10));for(let i=0;i<12;i++){const a=i*TAU/12;const bar=mesh(new THREE.BoxGeometry(.022,i%3===0?.085:.05,.028),jade,Math.sin(a)*.33,Math.cos(a)*.33,.148);bar.rotation.z=-a;clock.add(bar);}const hour=mesh(new THREE.BoxGeometry(.048,.23,.035),jade,0,.10,.17);hour.rotation.z=-.55;const minute=mesh(new THREE.BoxGeometry(.032,.30,.035),ruby,0,.13,.18);minute.rotation.z=1.1;clock.add(hour,minute,mesh(new THREE.SphereGeometry(.046,16,12),gold,0,0,.19));for(const sign of [-1,1]){const bell=mesh(new THREE.SphereGeometry(.16,20,14),gold,sign*.32,.43,0);bell.scale.set(1,.62,1);clock.add(bell,mesh(new THREE.BoxGeometry(.08,.16,.08),gold,sign*.28,-.44,0));}
 const balloon=new THREE.Group();const bmat=new THREE.MeshPhysicalMaterial({color:0xff525e,metalness:.06,roughness:.17,clearcoat:1,clearcoatRoughness:.15});const balloonBody=mesh(new THREE.SphereGeometry(.40,40,28),bmat,0,.08,0);balloonBody.scale.set(.86,1.15,.87);balloon.add(balloonBody,mesh(new THREE.ConeGeometry(.07,.13,16),ruby,0,-.38,0));const cord=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.43,0),new THREE.Vector3(.10,-.53,.03),new THREE.Vector3(-.06,-.65,.02),new THREE.Vector3(.01,-.74,0)]);balloon.add(mesh(new THREE.TubeGeometry(cord,20,.013,6,false),cream));
 const bull=new THREE.Group();bull.add(disk(.46,.14,gold,0));for(let i=0;i<5;i++)bull.add(disk(.395-i*.075,.032,i%2?ivory:ruby,.086+i*.018));const shaft=mesh(new THREE.CylinderGeometry(.019,.019,.48,12),gold,.17,.17,.35);shaft.rotation.z=-.75;shaft.rotation.x=.6;bull.add(shaft);
 const objects=[cards,seven,clock,balloon,bull];objects.forEach(o=>scene.add(o));
 const trailGeo=new THREE.BufferGeometry();const trailPositions=new Float32Array(5*25*3);trailGeo.setAttribute('position',new THREE.BufferAttribute(trailPositions,3));const trailMat=new THREE.PointsMaterial({color:0xffd77d,size:.055,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending});const trail=new THREE.Points(trailGeo,trailMat);scene.add(trail);
 const confettiCount=104,confetti=new THREE.InstancedMesh(new THREE.BoxGeometry(.065,.10,.017),new THREE.MeshStandardMaterial({color:0xffffff,metalness:.65,roughness:.24,transparent:true,opacity:.95}),confettiCount);const temp=new THREE.Object3D();for(let i=0;i<confettiCount;i++){confetti.setColorAt(i,new THREE.Color([0xffc34d,0xfff0bf,0x86d9ff,0xf7a04e][i%4]));}scene.add(confetti);
 const flareCanvas=document.createElement('canvas');flareCanvas.width=flareCanvas.height=128;const fc=flareCanvas.getContext('2d')!;const rg=fc.createRadialGradient(64,64,0,64,64,64);rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(.12,'rgba(255,237,158,.85)');rg.addColorStop(.32,'rgba(255,183,61,.30)');rg.addColorStop(1,'rgba(255,155,33,0)');fc.fillStyle=rg;fc.fillRect(0,0,128,128);const flareTex=new THREE.CanvasTexture(flareCanvas);
 const glints=Array.from({length:8},()=>{const m=new THREE.SpriteMaterial({map:flareTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});const sp=new THREE.Sprite(m);scene.add(sp);return sp;});
 let vw=1,vh=1,aspect=1,raf=0,disposed=false,origin=openingClock(el);let envelope:number[]=[];
 void fetch('/audio/bgm/intro-cues.json').then(r=>r.ok?r.json():null).then(v=>{if(!disposed&&Array.isArray(v?.energy))envelope=v.energy;}).catch(()=>{});
 const resize=()=>{const r=el.getBoundingClientRect();aspect=Math.max(.1,r.width/Math.max(1,r.height));camera.aspect=aspect;camera.updateProjectionMatrix();vh=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*10;vw=vh*aspect;renderer.setPixelRatio(Math.min(1.45,devicePixelRatio||1,Math.sqrt(1300000/Math.max(1,r.width*r.height))));renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);};
 resize();const ro=new ResizeObserver(resize);ro.observe(el);el.dataset.orbitRenderer='webgl';
 const lost=(e:Event)=>{e.preventDefault();el.dataset.orbitRenderer='canvas';cancelAnimationFrame(raf);};target.addEventListener('webglcontextlost',lost);
 const render=(now:number)=>{if(disposed)return;const t=(now-origin)/1000,amp=envelope[Math.min(envelope.length-1,Math.max(0,Math.floor((t+PRELUDE_SECONDS)*20)))]??.38;const cue=orbitCue(t),show=cue.lift,spread=.82+.18*smooth((t-4.12)/.55);const span=Math.min(vw*.37,vh*.43),height=Math.min(vh*.20,vw*.29);const centerY=vh*.19;
 key.intensity=3.4+amp*2.2;fill.position.x=Math.sin(t*1.8)*4;fill.intensity=28+amp*28;rim.intensity=40+amp*25;
 for(let i=0;i<5;i++){const a=cue.angle+i*TAU/5,o=objects[i];o.visible=show>.012;o.position.set(Math.cos(a)*span*spread,centerY+Math.sin(a)*height*spread,Math.sin(a)*.8);o.rotation.set(.10*Math.sin(a*1.3), .19*Math.cos(a),-.09*Math.sin(a));const size=Math.min(vw,vh)*.205*show;o.scale.setScalar(Math.max(.001,size));for(let j=0;j<25;j++){const b=a-j*.025,k=(i*25+j)*3;trailPositions[k]=Math.cos(b)*span*spread;trailPositions[k+1]=centerY+Math.sin(b)*height*spread;trailPositions[k+2]=Math.sin(b)*.8-.20;}}
 trail.visible=show>.02;trailMat.opacity=show*(.40+amp*.42);trailGeo.attributes.position.needsUpdate=true;
 const ft=t-8.83;confetti.visible=ft>0&&ft<1.96;if(confetti.visible){for(let i=0;i<confettiCount;i++){const a=i*2.399963,r=rand(i+12),vel=1.7+r*2.8,dir=i%2?-1:1;temp.position.set(dir*vw*.22+Math.cos(a)*vel*ft*.70, vh*.05+Math.abs(Math.sin(a))*vel*ft*.85-ft*ft*1.30,-.2+rand(i+900)*1.25);temp.rotation.set(a+ft*4,ft*(2+r*4),a-ft*3);const sc=smooth(ft/.1)*(1-smooth((ft-1.25)/.7));temp.scale.setScalar(Math.max(.001,sc));temp.updateMatrix();confetti.setMatrixAt(i,temp.matrix);}confetti.instanceMatrix.needsUpdate=true;}
 for(let i=0;i<glints.length;i++){const sp=glints[i],at=[4.26,4.78,5.32,5.86,7.62,8.85,9.20,9.48][i],dt=t-at,alpha=dt>0&&dt<.64?Math.sin(Math.PI*dt/.64)**2:0;sp.visible=alpha>.01;sp.material.opacity=alpha*.9;sp.position.set(i<4?Math.cos(i*2.05)*span*.85:Math.cos(i*2.3)*vw*.38, i<4?centerY+Math.sin(i*2.05)*height:vh*.27*Math.sin(i*2.3),1.2);sp.scale.setScalar(Math.min(vw,vh)*(.10+alpha*.13));}
 if(t>=4.0&&t<10.9)renderer.render(scene,camera);if(t<10.9)raf=requestAnimationFrame(render);
 };raf=requestAnimationFrame(render);
 return()=>{disposed=true;cancelAnimationFrame(raf);ro.disconnect();target.removeEventListener('webglcontextlost',lost);delete el.dataset.orbitRenderer;const materials=new Set<THREE.Material>();const geos=new Set<THREE.BufferGeometry>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}else if(o instanceof THREE.Sprite)materials.add(o.material);});geos.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());cardTex.dispose();numberTex.dispose();flareTex.dispose();env.dispose();renderer.dispose();};
 },[stage]);
 return <canvas ref={canvas} className="cinema-orbit-3d" aria-hidden="true"/>;
}
