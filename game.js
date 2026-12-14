const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[<>&]/g,'');
let save=Object.assign({level:1,coins:0,name:'Soldier',blood:true,own:['ar','woodland'],gun:'ar',skin:'woodland',map:'outpost'},JSON.parse(localStorage.getItem('fz2')||'{}'));
const store=()=>localStorage.setItem('fz2',JSON.stringify(save));
const RK=[[90,'Colonel'],[70,'Major'],[50,'Captain'],[30,'Lieutenant'],[20,'Sergeant'],[10,'Corporal'],[0,'Private']],rank=l=>RK.find(r=>l>=r[0])[1];
const W={ar:{n:'M4 Carbine',p:0,dmg:22,rate:100,mag:30,sp:.012,pel:1,rl:1800,len:.55},smg:{n:'MP7 SMG',p:400,dmg:14,rate:65,mag:40,sp:.03,pel:1,rl:1500,len:.4},
 shotgun:{n:'M870 Shotgun',p:600,dmg:13,rate:800,mag:8,sp:.06,pel:8,rl:2400,len:.6},sniper:{n:'AWM Sniper',p:900,dmg:90,rate:1100,mag:5,sp:.001,pel:1,rl:2600,len:.85,sc:1},
 ak:{n:'AK-47',p:500,dmg:28,rate:120,mag:30,sp:.02,pel:1,rl:2000,len:.6},deagle:{n:'Desert Eagle',p:350,dmg:48,rate:380,mag:7,sp:.008,pel:1,rl:1600,len:.3},
 dmr:{n:'Mk14 DMR',p:750,dmg:45,rate:380,mag:12,sp:.004,pel:1,rl:2100,len:.7,sc:1},lmg:{n:'M249 LMG',p:1100,dmg:20,rate:75,mag:100,sp:.03,pel:1,rl:4200,len:.7}};
const U={woodland:{n:'Woodland',p:0,c:['#4b5232','#2f3a22','#6a6a45','#3b3326']},desert:{n:'Desert',p:200,c:['#a58f62','#8a7648','#c2b080','#6e5e3b']},
 urban:{n:'Urban',p:350,c:['#6b6f73','#4b4f53','#85898d','#3a3d40']},arctic:{n:'Arctic',p:300,c:['#cfd6d8','#aeb8bb','#e6eaeb','#8d999c']},black:{n:'Black Ops',p:500,c:['#1d1f1e','#101211','#2b2e2c','#0a0b0a']},
 jungle:{n:'Jungle',p:250,c:['#3a5a2a','#26401a','#566f36','#1d2e12']},navy:{n:'Navy Digital',p:400,c:['#233246','#16212f','#33475f','#0d151f']},gold:{n:'Gold Elite',p:1500,c:['#b08d2a','#8a6a18','#d4b04a','#6b5210']}};
const SK=Object.keys(U),NM=['Ghost','Viper','Raven','Anvil','Hawk','Cobra','Reaper','Titan'];
let scene,camera,renderer,clock,gunG,flash,ghost=[],P=[],pl,B=[],builds=[],parts=[],dec=[],ranked,lim,over,running,locked,inited;
let mode=0,yaw=0,pitch=0,ammo=0,reload=false,nextShot=0,nextBuild=0,stam=100,sLock=false,streak=0,earned=0,t=0,kick=0,aim=false,mL=false,fov=75,rn,hc=0;
const K={},R=50;
let hemi,sun,gr,tx,mt,world=[];

const PK={armor:{n:'Body Armor',p:800,d:'Start each life with 125 HP'},quick:{n:'Quick Hands',p:700,d:'Reload 30% faster'},cardio:{n:'Cardio',p:600,d:'Sprint stamina lasts longer'},scav:{n:'Scavenger',p:1000,d:'+25% coins from everything'}};
const MAPS={
 outpost:{n:'Dusty Outpost',d:'Desert base at sunset',sky:['#4d5663','#b08a6a','#d89b68'],fog:0x9a7f6a,fd:[18,115],sun:[0xffa860,1.5],hemi:[0xc9b09a,.75],w:0x34342d,g:['#5a5243',['#4a4435','#6d664f','#3d382c','#7b7360']],
  o:[['cont',-14,-12,2.6,6.4,2.7,0x8f3a2a],['cont',-10.8,-12,2.6,6.4,2.7,0x3a5f3a],['cont',22,20,6.4,2.6,2.7,0x2f5a7a],['cont',30,-16,2.6,6.4,2.7,0xa07a2a],['crate',8,6,2,2,2],['crate',10,6.2,2,2,2],['crate',-6,18,2,2,2],['crate',-4.2,19,1.5,1.5,1.5],['crate',32,8,2,2,2],['conc',0,-6,4,1,1.2],['conc',4,-8,1,4,1.2],['conc',-20,6,4,1,1.2],['conc',16,-30,5,1,1.2],['sand',-4,8,4.5,1.2,1.3],['sand',14,22,1.2,4.5,1.3],['sand',-28,-5,4.5,1.2,1.3],['sand',2,34,4.5,1.2,1.3],['conc',-30,24,10,.6,4],['conc',-35,28,.6,8,4],['conc',24,-36,8,.6,3.5],['conc',-6,-34,.6,8,4],['conc',38,32,.6,6,3]]},
 ruins:{n:'Dead City',d:'Bombed-out streets at night',sky:['#0b0f18','#1d2433','#3a3040'],fog:0x1a1f2b,fd:[8,75],sun:[0x7f93c0,.6],hemi:[0x40506e,.55],w:0x1c1d20,g:['#2f3033',['#262729','#3b3c40','#1d1e20','#46474b']],
  o:[['conc',-20,-20,14,.8,6],['conc',-27,-13,.8,14,6],['conc',20,-22,12,.8,6],['conc',26,-14,.8,12,6],['conc',-18,22,.8,14,6],['conc',-10,28,14,.8,6],['conc',18,18,10,.8,5],['conc',24,24,.8,10,5],['conc',0,0,6,.8,3],['conc',0,8,.8,6,3],['conc',36,0,.8,14,4],['conc',-38,0,.8,14,4],
   ['cont',-8,-6,2.6,6.4,2.7,0x4a4f55],['cont',10,-8,6.4,2.6,2.7,0x6a3a2a],['crate',-2,-18,2,2,2],['crate',3,16,2,2,2],['crate',33,-8,2,2,2],['sand',-12,10,4.5,1.2,1.3],['sand',14,2,1.2,4.5,1.3]]},
 frost:{n:'Frostbite Ridge',d:'Snowfield under a pale sun',sky:['#7d93aa','#c5d3df','#eef2f5'],fog:0xcfd9e2,fd:[20,100],sun:[0xfff1dd,1.3],hemi:[0xcfe0f0,.95],w:0x9aa6ae,g:['#e6ecef',['#d3dce1','#f4f8fa','#bfcad1']],
  o:[['cont',-10,-14,2.6,6.4,2.7,0x2f5a7a],['cont',14,12,6.4,2.6,2.7,0x8f3a2a],['cont',-34,14,2.6,6.4,2.7,0x3a5f3a],['crate',0,0,2,2,2],['crate',2.2,.4,2,2,2],['crate',1,2.5,2,2,2],['crate',36,-2,2,2,2],['sand',-18,6,4.5,1.2,1.3],['sand',-18,10,4.5,1.2,1.3],['sand',24,-8,1.2,4.5,1.3],
   ['sand',8,-22,4.5,1.2,1.3],['sand',-6,24,4.5,1.2,1.3],['conc',-30,-26,8,.6,3],['conc',30,28,8,.6,3],['conc',30,-26,.6,8,3],['conc',-30,28,.6,8,3]]},
 jungle:{n:'Viper Basin',d:'Humid jungle compound at dawn',sky:['#2f4a3a','#7c9a6a','#d8c988'],fog:0x5f7a5a,fd:[12,90],sun:[0xffe0a0,1.2],hemi:[0x9ab88a,.85],w:0x2e3a24,g:['#3e4a2a',['#2f3a1f','#51622f','#26301a','#5d4b30']],
  o:[['cont',-16,-6,2.6,6.4,2.7,0x3a5f3a],['cont',18,-12,6.4,2.6,2.7,0xa07a2a],['cont',2,16,6.4,2.6,2.7,0x2f5a7a],['sand',-4,-4,4.5,1.2,1.3],['sand',-4,4,4.5,1.2,1.3],['sand',6,0,1.2,4.5,1.3],['sand',12,28,4.5,1.2,1.3],['sand',-12,30,4.5,1.2,1.3],
   ['crate',-24,18,2,2,2],['crate',-21.8,18.4,2,2,2],['crate',26,22,2,2,2],['crate',-8,-26,1.5,1.5,1.5],['conc',0,-26,12,.6,3.5],['conc',-30,0,.6,12,3.5],['conc',32,6,.6,10,3.5]]}};
// ---------- menu / shop ----------
function menu(){const ok=save.level>=30;$('lvl').textContent=`LVL ${save.level}`;$('rk').textContent=rank(save.level).toUpperCase();$('coins').textContent=save.coins;
 $('ranked').disabled=!ok;$('ranked').checked=false;$('rlabel').textContent=ok?'Ranked (tougher bots, first to 20)':'Ranked unlocks at level 30';$('name').value=save.name;$('blood').checked=save.blood;
 $('maps').innerHTML=Object.keys(MAPS).map(k=>`<div class="it map${save.map==k?' sel':''}" data-m="${k}"><b>${MAPS[k].n}</b><small>${MAPS[k].d}</small></div>`).join('')}
$('maps').onclick=e=>{const c=e.target.closest('[data-m]');if(c){save.map=c.dataset.m;store();menu()}};
function shop(){const it=(k,o,ty,st)=>{const own=save.own.includes(k),eq=save[ty]==k,pk=ty=='perk';return `<div class="it"><b>${o.n}</b><small>${st}</small><button data-k="${k}" data-t="${ty}" ${eq||(pk&&own)?'disabled':''}>${pk&&own?'OWNED':eq?'EQUIPPED':own?'EQUIP':'BUY '+o.p}</button></div>`};
 let h=`<h2>ARMORY</h2><div style="color:#e8c34a;font-size:22px">COINS ${save.coins}</div><div class="sub">Earn coins: kill +10 · headshot +5 · 3-kill streak +10 · win +100 · loss +25</div><h2>WEAPONS</h2><div class="row">`;
 for(const k in W){const w=W[k];h+=it(k,w,'gun',`DMG ${w.dmg}${w.pel>1?'x'+w.pel:''} · ${Math.round(60000/w.rate)} RPM · ${w.mag} rds`)}
 h+='</div><h2>UNIFORMS</h2><div class="row">';for(const k in U)h+=it(k,U[k],'skin',U[k].p?'Premium camo':'Standard issue');
 h+='</div><h2>PERKS</h2><div class="row">';for(const k in PK)h+=it(k,PK[k],'perk',PK[k].d);
 const sc=$('shop').scrollTop;$('shop').innerHTML=h+'</div><button id="back">Back</button>';$('shop').style.display='flex';$('shop').scrollTop=sc;$('back').onclick=()=>{$('shop').style.display='none';menu()}}
$('shop').onclick=e=>{const b=e.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k,ty=b.dataset.t,o=ty=='gun'?W[k]:ty=='skin'?U[k]:PK[k];
 if(!save.own.includes(k)){if(save.coins<o.p)return alert('Not enough coins');save.coins-=o.p;save.own.push(k)}if(ty!='perk')save[ty]=k;store();shop()};
$('shopb').onclick=shop;$('play').onclick=start;$('resume').onclick=()=>renderer.domElement.requestPointerLock();$('quit').onclick=toMenu;$('cont').onclick=toMenu;
menu();

// ---------- textures / materials ----------
const cv=(f,rep=1)=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');f(x);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=4;return t};
const spk=(x,base,cols,n,s)=>{x.fillStyle=base;x.fillRect(0,0,256,256);for(let i=0;i<n;i++){x.fillStyle=cols[i%cols.length];x.beginPath();x.ellipse(Math.random()*256,Math.random()*256,1+Math.random()*s,1+Math.random()*s*.7,Math.random()*3,0,7);x.fill()}};
const M=(c,r,m,map,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m||0,map},o));
const skT={};const camoT=k=>skT[k]||(skT[k]=cv(x=>spk(x,U[k].c[0],U[k].c.slice(1),90,24)));

// ---------- soldier ----------
function soldier(k){
 const mc=M(0xffffff,.95,0,camoT(k)),dk=M(k=='black'?0x151515:0x23261c,.8),skin=M(0xc08a68,.6),blk=M(0x0e0e0e,.7),gm=M(0x141414,.35,.8),g=new THREE.Group();g.rotation.order='YXZ';
 const bx=(w,h,d,m,x,y,z,p=g)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
 const cy=(a,b,h,m,x,y,z,p=g)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,10),m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
 g.userData.legs=[];
 for(const s of[-1,1]){const l=new THREE.Group();l.position.set(s*.13,.95,0);g.add(l);cy(.1,.07,.9,mc,0,-.45,0,l);bx(.13,.11,.05,dk,0,-.52,-.08,l);bx(.14,.14,.3,blk,0,-.9,-.05,l);g.userData.legs.push(l);
  const a=cy(.05,.043,.4,mc,s*.31,1.3,-.1);a.rotation.x=-.55;const f=cy(.043,.04,.38,mc,s*.2,1.2,-.38);f.rotation.x=Math.PI/2;bx(.08,.08,.1,blk,s*.17,1.2,-.6)}
 bx(.5,.58,.27,mc,0,1.23,0);bx(.55,.46,.34,dk,0,1.27,0);for(let i=-1;i<2;i++)bx(.12,.15,.07,dk,i*.15,1.08,-.2);bx(.53,.07,.3,blk,0,.95,0);bx(.36,.4,.16,dk,0,1.28,.25);
 cy(.05,.055,.1,skin,0,1.57,0);const h=new THREE.Mesh(new THREE.SphereGeometry(.11,14,12),skin);h.position.y=1.68;h.scale.set(.95,1.1,1);h.castShadow=true;g.add(h);
 const hm=new THREE.Mesh(new THREE.SphereGeometry(.155,14,10,0,6.3,0,1.8),mc);hm.position.y=1.7;hm.scale.y=.9;hm.castShadow=true;g.add(hm);bx(.2,.045,.05,blk,0,1.69,-.11);bx(.03,.08,.1,dk,.15,1.7,-.02);
 bx(.06,.09,.7,gm,.05,1.24,-.5);bx(.07,.07,.3,gm,.05,1.23,-.85);bx(.05,.1,.25,gm,.05,1.22,-.05);bx(.04,.14,.07,gm,.05,1.14,-.45);bx(.05,.06,.14,blk,.05,1.31,-.5);
 return g}

// ---------- world ----------
const bx3=(x0,x1,y0,y1,z0,z1,s)=>{const b={x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0,y1,z0:Math.min(z0,z1),z1:Math.max(z0,z1),s};B.push(b);return b};
function ray(o,d,mx){let best=mx;rn=null;for(const b of B){const mn=[b.x0,b.y0,b.z0],hi=[b.x1,b.y1,b.z1];let t0=0,t1=best,ok=1,ax=-1,sg=0;
 for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-8){if(o[i]<mn[i]||o[i]>hi[i]){ok=0;break}continue}let a=(mn[i]-o[i])/d[i],c=(hi[i]-o[i])/d[i],s=-1;if(a>c){[a,c]=[c,a];s=1}
  if(a>t0){t0=a;ax=i;sg=s}t1=Math.min(t1,c);if(t0>t1){ok=0;break}}if(ok&&t0<best){best=t0;rn=[ax,sg]}}return best}
function pushOut(p){const r=.38;p.x=Math.max(-R+.5,Math.min(R-.5,p.x));p.z=Math.max(-R+.5,Math.min(R-.5,p.z));
 for(const b of B){if(p.y+1.7<=b.y0||p.y>=b.y1-.6)continue;const l=p.x-(b.x0-r),rr=b.x1+r-p.x,f=p.z-(b.z0-r),k=b.z1+r-p.z;
  if(l>0&&rr>0&&f>0&&k>0){const m=Math.min(l,rr,f,k);if(m==l)p.x-=l;else if(m==rr)p.x+=rr;else if(m==f)p.z-=f;else p.z+=k}}}
function ground(x,z,y){let g=0;for(const b of B)if(x>b.x0-.3&&x<b.x1+.3&&z>b.z0-.3&&z<b.z1+.3&&b.y1<=y+.6&&b.y1>g)g=b.y1;return g}

function init(){inited=1;
 scene=new THREE.Scene();scene.fog=new THREE.Fog(0x9a7f6a,18,115);camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,200);camera.rotation.order='YXZ';scene.add(camera);
 renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
 hemi=new THREE.HemisphereLight(0xc9b09a,0x2a2a22,.75);scene.add(hemi);sun=new THREE.DirectionalLight(0xffa860,1.5);sun.position.set(-40,45,30);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,far:160});sun.shadow.bias=-.0004;scene.add(sun);
 gr=new THREE.Mesh(new THREE.PlaneGeometry(100,100),M(0xffffff,1,0));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;scene.add(gr);
 tx={wood:cv(x=>{spk(x,'#8a6a3f',['#6b4f2c','#9c7b4c'],500,3);x.strokeStyle='#3b2a14';x.lineWidth=3;for(let i=0;i<=256;i+=64){x.strokeRect(0,i,256,2)}x.strokeRect(2,2,252,252)}),
  cor:cv(x=>{for(let i=0;i<256;i+=16){const g=x.createLinearGradient(i,0,i+16,0);g.addColorStop(0,'#999');g.addColorStop(.5,'#eee');g.addColorStop(1,'#777');x.fillStyle=g;x.fillRect(i,0,16,256)}spk(x,'rgba(0,0,0,0)',['#5a3a1a55'],200,6)}),
  conc:cv(x=>spk(x,'#7a7a72',['#66665f','#8b8b82','#55554e'],700,6)),sand:cv(x=>{x.fillStyle='#8c7b55';x.fillRect(0,0,256,256);x.strokeStyle='#5d5136';x.lineWidth=4;for(let r=0;r<4;r++)for(let c=0;c<3;c++)x.strokeRect(c*86+(r%2)*40,r*64,84,60)}),
  steel:cv(x=>{spk(x,'#5f7488',['#566a7c','#6c8296'],300,4);x.strokeStyle='#2a3640';x.lineWidth=5;x.strokeRect(0,0,256,256);x.strokeRect(0,126,256,4)})};
 mt={crate:M(0xffffff,.9,0,tx.wood),conc:M(0xffffff,.95,0,tx.conc),sand:M(0xffffff,1,0,tx.sand),build:M(0xffffff,.5,.3,tx.steel)};window.buildMat=mt.build;
 const dm=(f)=>new THREE.MeshBasicMaterial({map:cv(f),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 window.holeM=dm(x=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#000');g.addColorStop(.25,'#000d');g.addColorStop(.5,'#0004');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,256,256)});
 window.bloodM=dm(x=>{for(let i=0;i<14;i++){const r=10+Math.random()*50,px=128+(Math.random()-.5)*110,py=128+(Math.random()-.5)*110,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'#5a0505ee');g.addColorStop(.7,'#4a0303cc');g.addColorStop(1,'#3a000000');x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill()}});
 window.mistT=cv(x=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#7a0505cc');g.addColorStop(1,'#7a050500');x.fillStyle=g;x.fillRect(0,0,256,256)});
 for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x44ff88,transparent:true,opacity:.35,depthWrite:false}));m.visible=false;scene.add(m);ghost.push(m)}
 gunG=new THREE.Group();camera.add(gunG);flash=new THREE.PointLight(0xffaa55,0,10);flash.position.set(.2,-.15,-1);camera.add(flash);clock=new THREE.Clock();
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 addEventListener('keydown',e=>{K[e.code]=1;if(e.code=='KeyR')doReload();const n=+e.code.slice(5);if(e.code.startsWith('Digit')&&n>=1&&n<=4)mode=n-1});addEventListener('keyup',e=>K[e.code]=0);
 addEventListener('mousedown',e=>{if(e.button==0)mL=true;if(e.button==2)aim=true});addEventListener('mouseup',e=>{if(e.button==0)mL=false;if(e.button==2)aim=false});addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('mousemove',e=>{if(locked){const z=aim?.4:1;yaw-=e.movementX*.0022*z;pitch=Math.max(-1.45,Math.min(1.45,pitch-e.movementY*.0022*z))}});
 document.addEventListener('pointerlockchange',()=>{locked=!!document.pointerLockElement;if(running&&!over){$('pause').style.display=locked?'none':'flex';$('ptitle').textContent='PAUSED'}});
 loop()}

function buildMap(id){const m=MAPS[id]||MAPS.outpost;world.forEach(o=>scene.remove(o));world=[];B=[];
 scene.background=cv(x=>{const g=x.createLinearGradient(0,0,0,256);m.sky.forEach((c,i)=>g.addColorStop([0,.7,1][i],c));x.fillStyle=g;x.fillRect(0,0,256,256)});
 scene.fog=new THREE.Fog(m.fog,m.fd[0],m.fd[1]);sun.color.set(m.sun[0]);sun.intensity=m.sun[1];hemi.color.set(m.hemi[0]);hemi.intensity=m.hemi[1];
 const gt=cv(x=>{spk(x,m.g[0],m.g[1],1400,5);x.fillStyle='#222';x.globalAlpha=.2;for(let i=0;i<5;i++){x.beginPath();x.ellipse(Math.random()*256,Math.random()*256,30,18,Math.random()*3,0,7);x.fill()}},16);
 gr.material.map=gt;gr.material.bumpMap=gt;gr.material.bumpScale=2;gr.material.needsUpdate=true;
 for(const [ty,cx,cz,w,d,h,c] of m.o){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),ty=='cont'?M(c,.6,.4,tx.cor):ty=='crate'?M(0xffffff,.9,0,tx.wood):ty=='sand'?M(0xffffff,1,0,tx.sand):M(0xffffff,.95,0,tx.conc));
  o.position.set(cx,h/2,cz);o.castShadow=o.receiveShadow=true;scene.add(o);world.push(o);bx3(cx-w/2,cx+w/2,0,h,cz-d/2,cz+d/2,1)}
 const wm=M(m.w,1);for(const [x,z,w,d] of [[0,-50.5,102,1],[0,50.5,102,1],[-50.5,0,1,102],[50.5,0,1,102]]){const o=new THREE.Mesh(new THREE.BoxGeometry(w,7,d),wm);o.position.set(x,3.5,z);o.receiveShadow=true;scene.add(o);world.push(o)}}
function buildGun(){while(gunG.children.length)gunG.remove(gunG.children[0]);const w=W[save.gun],gm=M(0x181818,.35,.8),sl=M(0xffffff,.95,0,camoT(save.skin));
 const add=(a,b,c,x,y,z,m=gm)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);o.position.set(x,y,z);gunG.add(o)};
 add(.06,.09,w.len,0,0,0);add(.035,.035,w.len*.6,0,.01,-w.len*.8);add(.05,.15,.07,0,-.11,.02);add(.05,.1,.2,0,-.03,w.len*.5+.08);
 if(W[save.gun].sc)add(.045,.05,.3,0,.08,-.05,M(0x050505,.3));add(.075,.075,.38,.1,-.06,.05,sl);add(.075,.075,.34,-.05,-.1,-.28,sl);gunG.position.set(.22,-.22,-.45)}

// ---------- effects ----------
const sg=new THREE.SphereGeometry(.018,6,5),bm=[new THREE.MeshBasicMaterial({color:0x6a0707}),new THREE.MeshBasicMaterial({color:0x3d0303})],spm=new THREE.MeshBasicMaterial({color:0xffcc66});
function decal(x,y,z,n,mat,s){const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s),mat);m.position.set(x+n[0]*.012,y+n[1]*.012,z+n[2]*.012);m.lookAt(x+n[0],y+n[1],z+n[2]);m.rotateZ(Math.random()*6);scene.add(m);dec.push(m);if(dec.length>160){const o=dec.shift();scene.remove(o);o.geometry.dispose()}}
function gore(p,d,big){const bl=save.blood;if(!bl){for(let i=0;i<6;i++)part(p,d,spm,0);return}
 for(let i=0;i<(big?30:16);i++)part(p,d,bm[i&1],1);for(let i=0;i<3;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistT,transparent:true,depthWrite:false,opacity:.7}));s.position.set(...p);s.scale.setScalar(.2);scene.add(s);
  parts.push({m:s,v:new THREE.Vector3(d[0]*.8+(Math.random()-.5)*.6,Math.random()*.4,d[2]*.8+(Math.random()-.5)*.6),l:.7,mist:1})}}
function part(p,d,mat,b){const m=new THREE.Mesh(sg,mat);m.position.set(...p);m.scale.set(1,1,1).multiplyScalar(.7+Math.random()*1.6);scene.add(m);
 parts.push({m,v:new THREE.Vector3(d[0]*3+(Math.random()-.5)*4,Math.random()*3,d[2]*3+(Math.random()-.5)*4),l:1.4,b})}
function snd(v,f=1){if(v<.02)return;try{window.ac=window.ac||new AudioContext();const n=6000,b=ac.createBuffer(1,n,44100),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)*(i%f?.6:1);
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=v;s.connect(g).connect(ac.destination);s.start()}catch(e){}}
const msg=(s,ms)=>{$('msg').textContent=s;setTimeout(()=>{if($('msg').textContent==s)$('msg').textContent=''},ms)};
const feed=(s,c)=>{const f=document.createElement('div');f.textContent=s;if(c)f.className='c';$('feed').append(f);setTimeout(()=>f.remove(),5000)};
function coin(n,why){if(save.own.includes('scav'))n=Math.round(n*1.25);save.coins+=n;earned+=n;feed(`+${n} coins  ${why}`,1)}

// ---------- combat ----------
function shoot(a,o,d,dmg){const n=Math.hypot(...d);d=d.map(c=>c/n);let bt=150,bq=null,hd=0;
 for(const q of P){if(q===a||q.hp<=0)continue;for(const [cy,r,h] of [[1.68,.2,1],[1.2,.4,0],[.5,.38,0]]){const x=q.x-o[0],y=q.y+cy-o[1],z=q.z-o[2],tt=x*d[0]+y*d[1]+z*d[2];
  if(tt<0||tt>=bt)continue;if(x*x+y*y+z*z-tt*tt<r*r){bt=tt;bq=q;hd=h}}}
 const w=ray(o,d,bt);if(!bq||w<bt){if(w<bt&&rn){const nn=[0,0,0];nn[rn[0]]=rn[1];decal(o[0]+d[0]*w,o[1]+d[1]*w,o[2]+d[2]*w,nn,holeM,.14)}return}
 const pt=[o[0]+d[0]*bt,o[1]+d[1]*bt,o[2]+d[2]*bt];gore(pt,d,hd);bq.hp-=dmg*(hd?2.5:1);
 if(bq===pl){const e=$('dmg');e.className=save.blood?'b':'w';e.style.opacity=.9;setTimeout(()=>e.style.opacity=0,150)}
 if(a===pl){$('cross').classList.add('hit');setTimeout(()=>$('cross').classList.remove('hit'),120)}
 if(bq.hp<=0){a.k++;bq.d++;bq.rt=3;feed(`${a.name}  >  ${bq.name}${hd?'  (headshot)':''}`);if(save.blood)decal(bq.x,0,bq.z,[0,1,0],bloodM,1.8);
  if(a===pl){coin(10,'KILL');if(hd)coin(5,'HEADSHOT');if(++streak%3==0)coin(10,'STREAK')}if(bq===pl)streak=0}}
function spawn(a){let best,bd=-1;for(let i=0;i<14;i++){const c={x:(Math.random()-.5)*88,y:0,z:(Math.random()-.5)*88},ox=c.x,oz=c.z;pushOut(c);if(Math.hypot(c.x-ox,c.z-oz)>.01)continue;
 let md=1e9;for(const q of P)if(q!==a&&q.hp>0)md=Math.min(md,Math.hypot(q.x-c.x,q.z-c.z));if(md>bd){bd=md;best=c}}best=best||{x:40,z:40};a.hp=a===pl&&save.own.includes('armor')?125:100;a.x=best.x;a.z=best.z;a.y=0;a.vy=0}
function bot(a,dt){if(a.hp<=0)return;let q=null,bd=1e9;for(const o of P){if(o===a||o.hp<=0)continue;const d=Math.hypot(o.x-a.x,o.z-a.z);if(d<bd){bd=d;q=o}}if(!q)return;
 let da=Math.atan2(-(q.x-a.x),-(q.z-a.z))-a.ry;da=Math.atan2(Math.sin(da),Math.cos(da));a.ry+=da*Math.min(1,dt*(ranked?8:5));
 const mv=bd>12?1:bd<6?-.5:0,st=Math.sin(t*.8+a.ph),sp=ranked?4.5:3.5;a.px=a.x;a.pz=a.z;
 a.x+=(-Math.sin(a.ry)*mv+Math.cos(a.ry)*st*.8)*sp*dt;a.z+=(-Math.cos(a.ry)*mv-Math.sin(a.ry)*st*.8)*sp*dt;pushOut(a);
 if(t>a.nf&&bd<48){const o=[a.x,1.6,a.z],v=[q.x-a.x,q.y+1.2-1.6,q.z-a.z],L=Math.hypot(...v);if(ray(o,v.map(c=>c/L),L)>=L){const s=(ranked?.03:.07)*L;
  shoot(a,o,v.map(c=>c+(Math.random()-.5)*s),ranked?14:9);snd(.4*Math.max(0,1-Math.hypot(a.x-pl.x,a.z-pl.z)/70))}a.nf=t+(ranked?.18:.3)+Math.random()*.2}}
function doReload(){const w=W[save.gun];if(reload||ammo==w.mag)return;reload=true;setTimeout(()=>{ammo=w.mag;reload=false},w.rl*(save.own.includes('quick')?.7:1))}
function fire(now){const w=W[save.gun],mv=K.KeyW||K.KeyA||K.KeyS||K.KeyD;ammo--;nextShot=now+w.rate;const o=[camera.position.x,camera.position.y,camera.position.z],c=new THREE.Vector3();camera.getWorldDirection(c);
 const sp=w.sp*(aim?.35:1)*(mv?1.6:1);for(let i=0;i<w.pel;i++)shoot(pl,o,[c.x+(Math.random()-.5)*sp,c.y+(Math.random()-.5)*sp,c.z+(Math.random()-.5)*sp],w.dmg);
 flash.intensity=3;kick=.06;pitch+=W[save.gun].sc?.03:.006;snd(.5,W[save.gun].sc?3:1);if(ammo<=0)doReload()}

// ---------- building ----------
function piece(ty){const fx=-Math.sin(yaw),fz=-Math.cos(yaw),h=Math.abs(fx)>Math.abs(fz),sx=h?Math.sign(fx):0,sz=h?0:Math.sign(fz),gx=Math.round((pl.x+fx*3)/3)*3,gz=Math.round((pl.z+fz*3)/3)*3,by=Math.floor((pl.y+.3)/3)*3,r=[];
 if(ty==1)r.push(h?[gx-.15,gx+.15,by,by+3,gz-1.5,gz+1.5]:[gx-1.5,gx+1.5,by,by+3,gz-.15,gz+.15]);
 if(ty==2)r.push([gx-1.5,gx+1.5,by+2.7,by+3,gz-1.5,gz+1.5]);
 if(ty==3)for(let i=0;i<6;i++){const a=(h?gx:gz)-1.5*(h?sx:sz)+(h?sx:sz)*i*.5,b=a+(h?sx:sz)*.5,y1=by+(i+1)*.5;r.push(h?[a,b,by,y1,gz-1.5,gz+1.5]:[gx-1.5,gx+1.5,by,y1,a,b])}
 return {r,key:`${ty}:${gx},${gz},${by},${sx},${sz}`}}
function place(){const {r,key}=piece(mode);if(builds.some(b=>b.key==key))return;
 for(const b of r)if(pl.x+.4>Math.min(b[0],b[1])&&pl.x-.4<Math.max(b[0],b[1])&&pl.z+.4>Math.min(b[4],b[5])&&pl.z-.4<Math.max(b[4],b[5])&&pl.y+1.7>b[2]&&pl.y<b[3])return;
 const ms=[],bs=r.map(b=>{const m=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(b[1]-b[0]),b[3]-b[2],Math.abs(b[5]-b[4])),buildMat);m.position.set((b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2);m.castShadow=m.receiveShadow=true;scene.add(m);ms.push(m);return bx3(...b,0)});
 builds.push({key,ms,bs});if(builds.length>40)rmBuild(builds.shift());snd(.25,6)}
const rmBuild=o=>{o.ms.forEach(m=>scene.remove(m));B=B.filter(b=>!o.bs.includes(b))};

// ---------- match flow ----------
function start(){save.name=($('name').value||'Soldier').slice(0,14);save.blood=$('blood').checked;store();ranked=$('ranked').checked&&save.level>=30;lim=ranked?20:10;
 if(!inited)init();buildGun();clean();buildMap(save.map);P=[];pl={id:'me',name:save.name,x:0,y:0,z:0,vy:0,ry:0,hp:100,k:0,d:0,rt:0,nf:0};P.push(pl);
 for(let i=0;i<(ranked?7:5);i++){const a={id:'b'+i,name:NM[i],bot:1,x:0,y:0,z:0,vy:0,ry:0,hp:100,k:0,d:0,rt:0,nf:1+i*.2,ph:Math.random()*6};a.m=soldier(SK[(i+1)%SK.length]);scene.add(a.m);P.push(a)}
 P.forEach(spawn);ammo=W[save.gun].mag;stam=100;streak=0;earned=0;over=false;mode=0;running=true;$('menu').style.display='none';$('hud').style.display='block';$('pause').style.display='flex';$('ptitle').textContent='READY'}
function clean(){P.forEach(a=>a.m&&scene.remove(a.m));builds.forEach(rmBuild);builds=[];parts.forEach(p=>scene.remove(p.m));parts=[];dec.forEach(m=>scene.remove(m));dec=[];$('feed').innerHTML=''}
function toMenu(){running=false;over=false;document.exitPointerLock();clean();P=[];['pause','end','hud'].forEach(i=>$(i).style.display='none');$('menu').style.display='flex';menu()}
function endMatch(w){over=true;document.exitPointerLock();let lv='';if(w){save.level+=2;coin(100,'VICTORY');lv=`<br>LEVEL UP: ${save.level-2} to ${save.level} (+2 levels)`}else coin(25,'PARTICIPATION');store();
 $('etitle').textContent=w?'VICTORY':'DEFEAT';$('etext').innerHTML=`Kills ${pl.k} · Deaths ${pl.d}${lv}<br>Coins earned this match: ${earned}<br>Total coins: ${save.coins}`;$('pause').style.display='none';$('end').style.display='flex'}

// ---------- main loop ----------
function loop(){requestAnimationFrame(loop);const dt=Math.min(.05,clock.getDelta()),now=performance.now();t+=dt;if(running){tick(dt,now);}renderer.render(scene,camera)}
function tick(dt,now){const w=W[save.gun];
 if(!over){for(const a of P){if(a.bot)bot(a,dt);if(a.hp<=0&&(a.rt-=dt)<=0){spawn(a);if(a===pl){ammo=w.mag;reload=false}}}
  const top=P.reduce((m,a)=>a.k>m.k?a:m,P[0]);if(top.k>=lim)endMatch(top===pl)}
 const alive=pl.hp>0&&locked&&!over,f=(K.KeyW?1:0)-(K.KeyS?1:0),r=(K.KeyD?1:0)-(K.KeyA?1:0),mv=f||r;
 if(stam<=0)sLock=true;if(stam>25)sLock=false;const sprint=alive&&K.ShiftLeft&&f>0&&!sLock&&mode==0&&!aim;stam=sprint?Math.max(0,stam-(save.own.includes('cardio')?13:22)*dt):Math.min(100,stam+(mv?9:20)*dt);
 if(alive&&mv){const l=Math.hypot(f,r),s=sprint?8.6:aim?2.6:5.2;pl.x+=(-Math.sin(yaw)*f+Math.cos(yaw)*r)/l*s*dt;pl.z+=(-Math.cos(yaw)*f-Math.sin(yaw)*r)/l*s*dt;hc+=dt*(sprint?13:8)}pushOut(pl);
 const g=ground(pl.x,pl.z,pl.y);if(alive&&K.Space&&pl.y<=g+.05)pl.vy=7.5;pl.vy-=22*dt;pl.y+=pl.vy*dt;if(pl.y<=g){pl.y=g;pl.vy=0}pl.ry=yaw;
 if(alive&&mL){if(mode==0){if(!sprint&&!reload&&ammo>0&&now>nextShot)fire(now)}else if(now>nextBuild){nextBuild=now+220;place()}}
 // camera + viewmodel
 const tf=aim?(W[save.gun].sc?22:45):sprint?84:75;fov+=(tf-fov)*Math.min(1,dt*10);camera.fov=fov;camera.updateProjectionMatrix();
 camera.position.set(pl.x,pl.y+(pl.hp>0?1.65+Math.sin(hc)*.025*(mv?1:0):.4),pl.z);camera.rotation.set(pitch,yaw,pl.hp>0?0:.6);
 flash.intensity*=.6;kick*=.85;gunG.visible=mode==0&&!(aim&&W[save.gun].sc);const gp=aim?[0,-.12,-.35]:sprint?[.12,-.32,-.4]:[.22,-.22,-.45];
 gunG.position.x+=(gp[0]-gunG.position.x)*.2;gunG.position.y+=(gp[1]-gunG.position.y)*.2;gunG.position.z+=(gp[2]+kick-gunG.position.z)*.4;gunG.rotation.x+=((sprint?.5:0)-gunG.rotation.x)*.2;
 $('scope').style.display=aim&&W[save.gun].sc?'block':'none';
 // ghost
 ghost.forEach(m=>m.visible=false);if(mode>0&&alive){const {r:rs,key}=piece(mode),bad=builds.some(b=>b.key==key);rs.slice(0,4).forEach((b,i)=>{const m=ghost[i];m.visible=true;m.material.color.set(bad?0xff4444:0x44ff88);
  m.scale.set(Math.abs(b[1]-b[0]),b[3]-b[2],Math.abs(b[5]-b[4]));m.position.set((b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2)});if(mode==3)ghost[3].visible=ghost[3].visible}
 // bots meshes
 for(const a of P){if(!a.m)continue;const d=a.hp<=0,sp=Math.hypot(a.x-(a.px||a.x),a.z-(a.pz||a.z))/Math.max(dt,.001);a.m.position.set(a.x,d?.15:0,a.z);a.m.rotation.y=a.ry;a.m.rotation.x+=((d?-Math.PI/2:0)-a.m.rotation.x)*.2;
  const sw=Math.sin(t*9+a.ph)*Math.min(1,sp/3)*.7;a.m.userData.legs[0].rotation.x=sw;a.m.userData.legs[1].rotation.x=-sw}
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];if(p.mist){p.m.position.addScaledVector(p.v,dt);p.m.scale.addScalar(dt*1.6);p.m.material.opacity=Math.max(0,p.l*1.2)}
  else{p.v.y-=9.8*dt;p.m.position.addScaledVector(p.v,dt);if(p.b&&p.m.position.y<=.03){decal(p.m.position.x,0,p.m.position.z,[0,1,0],bloodM,.12+Math.random()*.35);p.l=0}}
  if((p.l-=dt)<=0){scene.remove(p.m);parts.splice(i,1)}}
 // HUD
 $('hpv').textContent=Math.max(0,Math.ceil(pl.hp));$('hpb').style.width=Math.min(100,Math.max(0,pl.hp))+'%';$('stb').style.width=stam+'%';$('dead').style.display=pl.hp<=0&&!over?'block':'none';
 $('ammo').textContent=reload?'RELOADING':`${ammo} / ${w.mag}`;$('mode').textContent=['1 GUN','2 WALL','3 FLOOR','4 RAMP'].map((s,i)=>i==mode?`[ ${s} ]`:s).join('   ');
 $('sb').innerHTML=`<div>FIRST TO ${lim}</div>`+[...P].sort((a,b)=>b.k-a.k).slice(0,6).map(a=>`<div ${a===pl?'class=me':''}>${esc(a.name)}<i>${a.k}</i></div>`).join('')}
