import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {visualPropAt,gameCueAt} from './HeroBlocking';
const TAU=Math.PI*2;
function rounded(w:number,h:number,r:number){const s=new THREE.Shape();const x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function faceTexture(kind:string){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;x.clearRect(0,0,256,256);x.textAlign='center';x.textBaseline='middle';if(kind==='card'){x.fillStyle='#a92136';x.font='bold 50px serif';x.fillText('A',38,44);x.fillText('A',218,212);x.beginPath();x.moveTo(128,195);x.bezierCurveTo(8,119,80,52,128,108);x.bezierCurveTo(176,52,248,119,128,195);x.fill();}else{const gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#fff9d6');gr.addColorStop(.4,'#ffd36b');gr.addColorStop(1,'#ba681d');x.fillStyle=gr;x.font='900 198px sans-serif';x.fillText('7',128,139);}const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;}

export function HeroObjectCinema({getTime}:{getTime:()=>number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
 const canvas=ref.current,root=canvas?.parentElement;if(!canvas||!root)return;
 // Retain the complete SVG artwork on touch/mobile devices rather than stacking a second GPU scene.
 if(window.matchMedia('(pointer: coarse)').matches||root.clientWidth<960)return;
 let r:THREE.WebGLRenderer;try{r=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
 const gl=r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),device=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):'';
 if(/swiftshader|llvmpipe|software|softpipe/i.test(device)){r.dispose();return;}
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,5000);
 r.setClearColor(0,0);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.25;
 const pmrem=new THREE.PMREMGenerator(r),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();
 scene.add(new THREE.HemisphereLight(0xffedc5,0x31578d,2.3));const key=new THREE.DirectionalLight(0xffdf9c,4.5);key.position.set(-4,7,9);scene.add(key);const rim=new THREE.DirectionalLight(0x78caff,3.0);rim.position.set(5,1,-3);scene.add(rim);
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

 const rice=new THREE.Group();const tray=mesh(new THREE.CylinderGeometry(.52,.43,.1,40),gold,0,-.24,0);tray.rotation.x=.7;rice.add(tray);for(let j=0;j<3;j++){const o=mesh(new THREE.CapsuleGeometry(.135,.16,5,12),ivory,(j-1)*.28,-.02+(j%2)*.12,.12);o.rotation.z=(j-1)*.55;rice.add(o);}
 const xylo=new THREE.Group();const base=panel(.95,.54,gold);base.rotation.z=-.14;xylo.add(base);[0xd94f54,0xe6aa54,0xeacb70,0x4bafa8,0x457fc6].forEach((color,i)=>{const p=panel(.135,.48-i*.055,new THREE.MeshStandardMaterial({color,metalness:.4,roughness:.25}));p.position.set((i-2)*.17,.04-(i-2)*.022,.12);p.rotation.z=-.14;xylo.add(p);});const mallet=mesh(new THREE.CylinderGeometry(.022,.022,.6,10),gold,.34,.04,.26);mallet.rotation.z=-.53;xylo.add(mallet,mesh(new THREE.SphereGeometry(.075,16,12),ruby,.49,.30,.26));
 const objects=[rice,cards,clock,bull,xylo];objects.forEach(o=>scene.add(o));
 let w=1,h=1,raf=0,disposed=false,painted=false;
 const resize=()=>{w=Math.max(1,root.clientWidth);h=Math.max(1,root.clientHeight);camera.aspect=w/h;camera.position.z=h/(2*Math.tan(camera.fov*Math.PI/360));camera.far=camera.position.z+1500;camera.updateProjectionMatrix();r.setPixelRatio(Math.min(1.35,devicePixelRatio||1,Math.sqrt(1000000/(w*h))));r.setSize(w,h,false);};resize();
 const ro=new ResizeObserver(resize);ro.observe(root);
 const lost=(e:Event)=>{e.preventDefault();delete root.dataset.heroRenderer;cancelAnimationFrame(raf);};canvas.addEventListener('webglcontextlost',lost);
 const render=()=>{if(disposed)return;const t=getTime();if(t<=11.95||t>=19){if(painted){r.clear();painted=false;delete root.dataset.heroRenderer;}raf=requestAnimationFrame(render);return;}for(let i=0;i<objects.length;i++){const o=objects[i],q=visualPropAt(t,i,w,h),cue=gameCueAt(t,i),depth=q.size*(.30*q.z+.22*cue.focus),perspective=(camera.position.z-depth)/camera.position.z;o.visible=q.opacity>.008;o.position.set((q.x-w/2)*perspective,(h/2-q.y)*perspective,depth);o.scale.setScalar(Math.max(.001,q.size*Math.min(1,q.opacity*1.4)*.92*perspective));o.rotation.set(.17*Math.sin(t*1.6+i)+.20*cue.hit,.35*Math.sin(t*1.3+i)+.40*cue.focus,-q.roll*Math.PI/180);}
 const play=Math.max(0,Math.min(1,(13.4-t)/1.4));const ricePiece=rice.children[2];if(ricePiece)ricePiece.position.y=.12+play*.13*Math.max(0,Math.sin(t*4));backCard();function backCard(){const c=cards.children[0];if(c)c.rotation.z=-.18+play*.28*Math.sin(t*3.3);}minute.rotation.z=1.1+play*Math.sin(t*3.2)*.85;shaft.position.z=.35+play*.15*Math.max(0,Math.sin(t*4));mallet.rotation.z=-.53+play*.4*Math.sin(t*5);r.render(scene,camera);painted=true;if(t>=13.4&&root.dataset.heroRenderer!=='webgl')root.dataset.heroRenderer='webgl';raf=requestAnimationFrame(render);};raf=requestAnimationFrame(render);
 return()=>{disposed=true;cancelAnimationFrame(raf);ro.disconnect();canvas.removeEventListener('webglcontextlost',lost);delete root.dataset.heroRenderer;const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();[scene,seven,balloon].forEach(group=>group.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}}));gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());cardTex.dispose();numberTex.dispose();env.dispose();r.dispose();};
 },[getTime]);
 return <canvas ref={ref} className="hero-object-cinema" aria-hidden="true"/>;
}
