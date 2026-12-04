// COUPLE QUEST: The Two Souls — starter prototype
// Firebase setup: replace PASTE_* values with your Firebase Web App config.
// Enable Realtime Database. Secure rules before public release (see README).
const firebaseConfig={apiKey:"PASTE_API_KEY",authDomain:"PASTE_PROJECT.firebaseapp.com",databaseURL:"https://PASTE_PROJECT-default-rtdb.firebaseio.com",projectId:"PASTE_PROJECT",storageBucket:"PASTE_PROJECT.appspot.com",messagingSenderId:"PASTE_SENDER_ID",appId:"PASTE_APP_ID"};
const firebaseReady=firebaseConfig.apiKey!=="PASTE_API_KEY";
let db=null,roomRef=null,roomId="",playerKey="",playerName="Adventurer",remoteRef=null,lastSync=0;
const mount=document.getElementById("game");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bb9d0);scene.fog=new THREE.Fog(0x9bb9d0,24,85);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,150);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xddeaff,0x24351d,2.0));
const sun=new THREE.DirectionalLight(0xffedcf,2.2);sun.position.set(-20,35,12);sun.castShadow=true;scene.add(sun);
const mat=(c,rough=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:rough});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(150,150),mat(0x345a3d));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const path=new THREE.Mesh(new THREE.PlaneGeometry(7,110),mat(0x87765a));path.rotation.x=-Math.PI/2;path.position.set(0,.015,-27);scene.add(path);
function tree(x,z,s=1){const g=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22*s,.36*s,2.5*s,7),mat(0x60412f));trunk.position.y=1.25*s;trunk.castShadow=true;g.add(trunk);for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((1.35-i*.12)*s,1),mat([0x285b49,0x347454,0x416e51][i]));crown.position.set((i-1)*.48*s,(2.7+i*.42)*s,0);crown.castShadow=true;g.add(crown)}g.position.set(x,0,z);scene.add(g)}
for(let i=0;i<105;i++){let x=(Math.random()-.5)*105,z=(Math.random()-.5)*105;if(Math.abs(x)<6&&z<8&&z>-65)continue;tree(x,z,.65+Math.random()*.9)}
function crystal(x,y,z){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.55),new THREE.MeshStandardMaterial({color:0x70eaff,emissive:0x1a9fc9,emissiveIntensity:1.8,metalness:.2,roughness:.2}));m.position.set(x,y,z);m.userData.crystal=true;m.castShadow=true;scene.add(m);return m}
const crystals=[];[[-4,0,-9],[5,0,-19],[-8,0,-31],[8,0,-43],[0,0,-55],[14,0,-12],[-15,0,-20]].forEach(p=>crystals.push(crystal(p[0],1.1,p[2])));
function ruin(x,z){const b=new THREE.Mesh(new THREE.BoxGeometry(2.2,5,.7),mat(0x777b89));b.position.set(x,2.5,z);b.rotation.z=(Math.random()-.5)*.12;b.castShadow=true;scene.add(b)}
ruin(-11,-37);ruin(-9,-39);ruin(11,-39);ruin(13,-37);
function slime(x,z){const group=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(.8,18,14),new THREE.MeshStandardMaterial({color:0x7de2a0,roughness:.45}));body.scale.y=.72;body.position.y=.65;body.castShadow=true;group.add(body);const eyeMat=mat(0x14252b,.3);for(const ex of [-.25,.25]){const e=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),eyeMat);e.position.set(ex,.78,.66);group.add(e)}group.position.set(x,0,z);group.userData={hp:3,alive:true,phase:Math.random()*6};scene.add(group);return group}
const mobs=[slime(-3,-14),slime(4,-25),slime(-7,-34),slime(7,-47),slime(1,-58)];
const player=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.85,4,8),mat(0x7656c9));body.position.y=.95;body.castShadow=true;player.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.3,14,12),mat(0xffd5bc));head.position.y=1.68;player.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.32,12,8),mat(0x332447));hair.scale.set(1,.65,1);hair.position.set(0,1.83,-.04);player.add(hair);const sword=new THREE.Mesh(new THREE.BoxGeometry(.09,.9,.13),new THREE.MeshStandardMaterial({color:0xc9e9ff,metalness:.8,roughness:.2}));sword.position.set(.48,1.05,.05);sword.rotation.z=-.4;player.add(sword);scene.add(player);
const remote=new THREE.Group();const rb=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.85,4,8),mat(0xe35b9a));rb.position.y=.95;remote.add(rb);const rh=new THREE.Mesh(new THREE.SphereGeometry(.3,14,12),mat(0xffd5bc));rh.position.y=1.68;remote.add(rh);remote.visible=false;scene.add(remote);
let hp=100,crystalCount=0,kills=0,third=true,started=false,attackUntil=0,move={x:0,y:0},joy=false,joyId=null,joyCenter={x:0,y:0},lastAttack=0;
const stats=document.getElementById("stats"),roomtag=document.getElementById("roomtag"),toastEl=document.getElementById("toast");
function toast(t){toastEl.textContent=t;toastEl.style.display="block";clearTimeout(toastEl._t);toastEl._t=setTimeout(()=>toastEl.style.display="none",2300)}
function updateStats(){stats.textContent=`HP ${hp} · Crystals ${crystalCount} · Slimes ${kills}`}
function start(){
 playerName=document.getElementById("playerName").value.trim()||"Adventurer";const requested=document.getElementById("roomCode").value.trim();
 document.getElementById("menu").style.display="none";started=true;toast("Welcome, "+playerName+"! Find the soul crystals.");
 if(firebaseReady){try{if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);db=firebase.database();roomId=requested||String(Math.floor(100000+Math.random()*900000));roomRef=db.ref("cqRooms/"+roomId);roomRef.get().then(s=>{const d=s.val()||{};playerKey=!d.players?.one?"one":!d.players?.two?"two":"";if(!playerKey){toast("Room is full. Try another code.");return}roomRef.child("players/"+playerKey).set({name:playerName,x:player.position.x,z:player.position.z,updatedAt:Date.now()});remoteRef=roomRef.child("players");remoteRef.on("value",snap=>{const v=snap.val()||{},other=v[playerKey==="one"?"two":"one"];if(other){remote.visible=true;remote.position.set(other.x||0,0,other.z||0);roomtag.textContent="ROOM "+roomId+" · CO-OP"}else{remote.visible=false;roomtag.textContent="ROOM "+roomId+" · WAITING"} });});}catch(e){toast("Firebase error. Solo mode remains available.")}}
 else {roomtag.textContent="SOLO MODE";if(requested)toast("Firebase not configured: room code is local only.");}
}
document.getElementById("start").onclick=start;
document.getElementById("cam").onclick=()=>{third=!third;toast(third?"Third-person camera":"First-person camera")};
document.getElementById("attack").onclick=()=>{if(!started)return;const now=performance.now();if(now-lastAttack<450)return;lastAttack=now;attackUntil=now+220;let target=null,best=3.4;for(const m of mobs){if(!m.userData.alive)continue;const d=player.position.distanceTo(m.position);if(d<best){best=d;target=m}}if(target){target.userData.hp--;target.scale.setScalar(1.12);setTimeout(()=>target.scale.setScalar(1),100);if(target.userData.hp<=0){target.userData.alive=false;scene.remove(target);kills++;toast("Slime defeated! +1 soul shard")}else toast("Hit! Keep attacking.");}else toast("No monster nearby. Move closer!");updateStats()};
const stick=document.getElementById("stick"),nub=document.getElementById("nub");
stick.addEventListener("pointerdown",e=>{joy=true;joyId=e.pointerId;stick.setPointerCapture(e.pointerId);const r=stick.getBoundingClientRect();joyCenter={x:r.left+r.width/2,y:r.top+r.height/2};joyMove(e)});
stick.addEventListener("pointermove",e=>{if(joy&&e.pointerId===joyId)joyMove(e)});
function joyMove(e){let dx=e.clientX-joyCenter.x,dy=e.clientY-joyCenter.y,len=Math.hypot(dx,dy),max=43;if(len>max){dx=dx/len*max;dy=dy/len*max}nub.style.transform=`translate(${dx}px,${dy}px)`;move={x:dx/max,y:dy/max}}
function joyEnd(e){if(e.pointerId===joyId){joy=false;move={x:0,y:0};nub.style.transform="translate(0,0)"}}
stick.addEventListener("pointerup",joyEnd);stick.addEventListener("pointercancel",joyEnd);
const keys={};addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),t=performance.now()/1000;
 if(started){let ix=move.x+(keys.d?1:0)-(keys.a?1:0),iz=move.y+(keys.s?1:0)-(keys.w?1:0);const len=Math.hypot(ix,iz);if(len>1){ix/=len;iz/=len}
 const speed=6;player.position.x+=ix*speed*dt;player.position.z+=iz*speed*dt;player.position.x=THREE.MathUtils.clamp(player.position.x,-48,48);player.position.z=THREE.MathUtils.clamp(player.position.z,-65,48);
 if(Math.abs(ix)+Math.abs(iz)>.05)player.rotation.y=Math.atan2(ix,iz);
 for(const c of crystals){if(c.visible){c.rotation.y+=dt*1.4;c.position.y=1.1+Math.sin(t*2+c.position.x)*.15;if(player.position.distanceTo(c.position)<1.5){c.visible=false;crystalCount++;toast("Soul crystal collected! ✨");updateStats()}}}
 for(const m of mobs){if(!m.userData.alive)continue;m.position.y=Math.abs(Math.sin(t*3+m.userData.phase))*.12;const d=m.position.distanceTo(player.position);if(d<8){const dir=player.position.clone().sub(m.position).normalize();m.position.addScaledVector(dir,dt*.75)}if(d<1.25&&Math.random()<.008){hp=Math.max(0,hp-5);updateStats();if(hp===0){toast("You were knocked out! Refresh to restart.");started=false}}}
 if(third){const desired=new THREE.Vector3(player.position.x+5,player.position.y+4.2,player.position.z+7);camera.position.lerp(desired,.12);camera.lookAt(player.position.x,1.1,player.position.z-2)}
 else {camera.position.set(player.position.x,1.62,player.position.z);const dir=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));camera.lookAt(camera.position.clone().add(dir))}
 if(roomRef&&playerKey&&Date.now()-lastSync>180){lastSync=Date.now();roomRef.child("players/"+playerKey).update({x:player.position.x,z:player.position.z,updatedAt:Date.now()}).catch(()=>{})}
 }else{camera.position.set(0,9,15);camera.lookAt(0,0,-15)}
 renderer.render(scene,camera)}
animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
