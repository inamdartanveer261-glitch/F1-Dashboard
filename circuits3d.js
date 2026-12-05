/* APEX Circuit Lab — real GeoJSON geometry + interactive Three.js track renders.
   Track centre-lines: bacinger/f1-circuits (MIT). Circuit metadata remains from Jolpica. */
(()=> {
 const DATA_URL="https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson";
 let features=[],renderer,scene,camera,raf,resizeObs;
 const $=id=>document.getElementById(id);
 const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
 const aliases={
  spa:"spa-francorchamps",catalunya:"barcelona",villeneuve:"gilles-villeneuve",
  rodriguez:"hermanos-rodriguez",americas:"circuit-of-the-americas",red_bull_ring:"red-bull-ring",
  marina_bay:"marina-bay",yas_marina:"yas-marina",losail:"lusail",albert_park:"albert-park",
  vegas:"las-vegas",shanghai:"shanghai",suzuka:"suzuka",monza:"monza",monaco:"monaco",
  bahrain:"sakhir",jeddah:"jeddah",miami:"miami",silverstone:"silverstone",hungaroring:"hungaroring",
  zandvoort:"zandvoort",baku:"baku",interlagos:"interlagos",imola:"imola"
 };
 function findFeature(c){
  const names=[c.circuitName,c.Location?.locality,c.circuitId,aliases[c.circuitId]].filter(Boolean).map(norm);
  return features.find(f=>{const p=f.properties||{},n=[p.Name,p.Location,p.id].map(norm);return names.some(x=>n.some(y=>y===x||y.includes(x)||x.includes(y)))})||null;
 }
 function coordsOf(f){
  let g=f?.geometry,arr=g?.coordinates;
  if(!arr)return [];
  if(g.type==="MultiLineString")arr=arr.sort((a,b)=>b.length-a.length)[0];
  return arr.filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])).map(p=>[p[0],p[1]]);
 }
 function project(coords,w=520,h=260){
  if(!coords.length)return "";
  const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const sx=(w-42)/Math.max(maxX-minX,1e-7),sy=(h-42)/Math.max(maxY-minY,1e-7),s=Math.min(sx,sy);
  const ox=(w-(maxX-minX)*s)/2,oy=(h-(maxY-minY)*s)/2;
  return coords.map((p,i)=>(i?"L":"M")+(ox+(p[0]-minX)*s).toFixed(1)+","+(h-oy-(p[1]-minY)*s).toFixed(1)).join(" ");
 }
 function injectStyles(){
  if($("circuitLabStyles"))return;
  const s=document.createElement("style");s.id="circuitLabStyles";s.textContent=`
  .circuits-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
  .circuit-card{position:relative;overflow:hidden;min-width:0;padding:14px;background:linear-gradient(145deg,#171e29,#0b0e14);border:1px solid #293342;border-radius:10px;transition:.2s}
  .circuit-card:hover{border-color:#ed1c24;transform:translateY(-3px)}
  .circuit-card .circuit-thumb{display:block;width:100%;height:150px;margin:8px 0 12px;background:radial-gradient(ellipse,#202b39,#0b0e14);border-radius:7px}
  .circuit-thumb path{fill:none;stroke:#ff3039;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 5px #ed1c2488)}
  .circuit-thumb .track-under{stroke:#f2f4f7;stroke-width:10;opacity:.18}
  .circuit-card strong{display:block;font:800 23px var(--display);line-height:1.1;margin:5px 0}
  .circuit-card .circuit-round{color:#ff626a;font:800 11px var(--font);letter-spacing:1px}
  .circuit-card .circuit-place{color:#9ca8b8;font-size:11px}
  .circuit-card .circuit-map-btn{margin-top:12px;width:100%;border:1px solid #ed1c24;background:#ed1c2418;color:#fff;padding:11px;font-weight:800;letter-spacing:1px;cursor:pointer}
  .circuit-card .geometry-tag{float:right;color:#62d9a4;font-size:9px;letter-spacing:1px}
  .circuit-detail-modal{width:min(1000px,96vw);max-height:92vh;overflow:auto;background:#0b1018;color:#fff;border:1px solid #303c4d;padding:24px}
  .circuit-detail-modal::backdrop{background:#02040bd9;backdrop-filter:blur(8px)}
  .circuit-detail-modal h2{font:900 clamp(30px,5vw,52px) var(--display);margin:0 0 5px}
  .circuit-detail-modal .circuit-subtitle{color:#9da9b8;margin:0 0 16px}
  .circuit-3d-wrap{height:420px;position:relative;overflow:hidden;border:1px solid #2a3545;border-radius:10px;background:radial-gradient(ellipse at 50% 42%,#1a2935,#080c13 70%)}
  .circuit-3d-wrap canvas{width:100%;height:100%;display:block;touch-action:pan-y}
  .circuit-3d-hud{position:absolute;left:14px;right:14px;top:12px;display:flex;justify-content:space-between;gap:8px;pointer-events:none}
  .circuit-3d-hud span{background:#070b12c9;border:1px solid #3a4859;padding:7px 10px;font-size:9px;letter-spacing:1px}
  .circuit-3d-hint{position:absolute;bottom:12px;left:14px;color:#aeb8c6;font-size:10px;pointer-events:none}
  .circuit-facts{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}
  .circuit-facts div{padding:13px;background:#141c27;border:1px solid #283444}
  .circuit-facts small{display:block;color:#8995a5;font-size:9px;letter-spacing:1px}
  .circuit-facts b{display:block;margin-top:6px;font:800 20px var(--display)}
  .circuit-source{font-size:10px;color:#8e9aaa;line-height:1.6}
  @media(max-width:850px){.circuits-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.circuit-3d-wrap{height:340px}}
  @media(max-width:560px){.circuits-grid{grid-template-columns:1fr}.circuit-card .circuit-thumb{height:170px}.circuit-detail-modal{padding:16px}.circuit-3d-wrap{height:290px}.circuit-facts{grid-template-columns:repeat(2,1fr)}}
  `;document.head.appendChild(s);
 }
 async function getThree(){
  if(window.THREE)return window.THREE;
  await new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  return window.THREE;
 }
 function dispose(){
  if(raf)cancelAnimationFrame(raf);if(resizeObs)resizeObs.disconnect();
  if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null}
  scene=null;camera=null;
 }
 async function show3D(c,feature){
  const modal=$("circuitDetailModal"),body=$("circuitDetailBody"),coords=coordsOf(feature),p=feature.properties||{};
  const length=c.length||p.length,turns=c.turns||p.turns;
  body.innerHTML='<p class="section-kicker">APEX CIRCUIT LAB · GEOGRAPHIC TRACK GEOMETRY</p><h2>'+c.circuitName+'</h2><p class="circuit-subtitle">'+[c.Location?.locality,c.Location?.country].filter(Boolean).join(" · ")+' · '+(coords.length?'REAL TRACK CENTRELINE':'GEOMETRY NOT FOUND')+'</p><div class="circuit-3d-wrap" id="circuit3D"><div class="circuit-3d-hud"><span>3D TRACK MODEL</span><span>DRAG TO ROTATE · PINCH TO ZOOM</span></div><div class="circuit-3d-hint">Interactive 3D ribbon · approximate flat elevation · geographic layout</div></div><div class="circuit-facts"><div><small>TRACK LENGTH</small><b>'+(length?(Number(length)>100? (Number(length)/1000).toFixed(3):Number(length).toFixed(3))+' km':'—')+'</b></div><div><small>GEOMETRY POINTS</small><b>'+coords.length+'</b></div><div><small>COUNTRY</small><b>'+((c.Location?.country||'—').slice(0,14))+'</b></div><div><small>LAYOUT SOURCE</small><b>GEOJSON</b></div></div><p class="circuit-source">Track centreline geometry: bacinger/f1-circuits (MIT). 3D elevation is intentionally shown flat because a verified elevation profile is not included in this source. This is an independent fan visualization, not an official FIA circuit model.</p>';
  modal.showModal();dispose();
  if(coords.length<10){$("circuit3D").insertAdjacentHTML("beforeend",'<p style="padding:30px;color:#ff9aa0">A verified track layout is not available for this venue in the current geometry dataset.</p>');return}
  try{
   const THREE=await getThree(),host=$("circuit3D"),w=host.clientWidth,h=host.clientHeight;
   scene=new THREE.Scene();scene.background=new THREE.Color(0x0b111a);
   camera=new THREE.PerspectiveCamera(42,w/h,.1,5000);camera.position.set(0,145,205);
   renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h);renderer.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(renderer.domElement);
   scene.add(new THREE.HemisphereLight(0xc5e8ff,0x18202b,2.2));
   const key=new THREE.DirectionalLight(0xffffff,2.6);key.position.set(-100,180,120);scene.add(key);
   const fill=new THREE.PointLight(0xff2433,100,400);fill.position.set(90,50,-60);scene.add(fill);
   const xs=coords.map(x=>x[0]),ys=coords.map(x=>x[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
   const latScale=Math.cos(cy*Math.PI/180),pts=coords.map(x=>new THREE.Vector3((x[0]-cx)*111320*latScale,0,-(x[1]-cy)*111320));
   const max=Math.max(...pts.map(v=>Math.max(Math.abs(v.x),Math.abs(v.z))),1),scale=125/max;pts.forEach(v=>v.multiplyScalar(scale));
   const curve=new THREE.CatmullRomCurve3(pts,true,"centripetal");
   const ground=new THREE.Mesh(new THREE.PlaneGeometry(380,300),new THREE.MeshStandardMaterial({color:0x101923,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-4;scene.add(ground);
   const grid=new THREE.GridHelper(380,38,0x263849,0x1a2835);grid.position.y=-3.8;scene.add(grid);
   const under=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(400,coords.length*2),4.8,10,true),new THREE.MeshStandardMaterial({color:0x05070b,roughness:.8}));under.position.y=0;scene.add(under);
   const track=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(400,coords.length*2),3.4,12,true),new THREE.MeshStandardMaterial({color:0xff303a,metalness:.35,roughness:.28,emissive:0x4d050a,emissiveIntensity:.55}));track.position.y=1.3;scene.add(track);
   const centre=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(400,coords.length*2),.18,5,true),new THREE.MeshBasicMaterial({color:0xffd5d7}));centre.position.y=4.1;scene.add(centre);
   const start=curve.getPointAt(0);const marker=new THREE.Mesh(new THREE.ConeGeometry(3,9,4),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xff303a,emissiveIntensity:.5}));marker.position.set(start.x,8,start.z);marker.rotation.x=Math.PI;scene.add(marker);
   const rig=new THREE.Group();scene.add(rig);while(scene.children.includes(track))break;
   let down=false,lastX=0,lastY=0,rot=0,tilt=.52,zoom=1;
   const el=renderer.domElement;
   el.addEventListener("pointerdown",e=>{down=true;lastX=e.clientX;lastY=e.clientY;el.setPointerCapture(e.pointerId)});
   el.addEventListener("pointerup",()=>down=false);el.addEventListener("pointercancel",()=>down=false);
   el.addEventListener("pointermove",e=>{if(!down)return;rot+=(e.clientX-lastX)*.009;tilt=Math.max(.12,Math.min(1.15,tilt+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY});
   el.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(.65,Math.min(1.8,zoom*(e.deltaY>0?.94:1.06)))},{passive:false});
   const render=()=>{if(!renderer)return;raf=requestAnimationFrame(render);const radius=230/zoom;camera.position.set(Math.sin(rot)*radius,Math.max(55,radius*Math.sin(tilt)),Math.cos(rot)*radius);camera.lookAt(0,0,0);renderer.render(scene,camera)};
   render();resizeObs=new ResizeObserver(()=>{if(!renderer||!host.clientWidth)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)});resizeObs.observe(host);
  }catch(e){$("circuit3D").insertAdjacentHTML("beforeend",'<p style="padding:24px;color:#ff9aa0">3D rendering is unavailable in this browser. The circuit geometry is still available in the circuit preview.</p>')}
 }
 async function load(){
  injectStyles();
  try{const r=await fetch(DATA_URL);if(!r.ok)throw Error("Circuit geometry feed unavailable");const json=await r.json();features=json.features||[]}
  catch(e){console.warn("APEX circuit geometry:",e);features=[]}
  const root=$("circuitCards");
  const decorate=()=>{
   const cards=[...root.querySelectorAll(".circuit-card")];
   cards.forEach((card,i)=>{
    const btn=card.querySelector(".circuit-map-btn");if(!btn)return;
    const c={circuitId:btn.dataset.id,circuitName:btn.dataset.name,Location:{locality:card.querySelector(".section-kicker")?.textContent,country:card.querySelector(".circuit-place")?.textContent||card.querySelector("span:not(.circuit-round)")?.textContent}};
    const f=findFeature(c),coords=coordsOf(f),path=project(coords);
    const round=card.querySelector(".circuit-round");if(round)round.textContent=String(i+1).padStart(2,"0");
    card.classList.add("circuit-card");
    const meta=card.querySelector("span:not(.circuit-round)");if(meta)meta.classList.add("circuit-place");
    if(!card.querySelector(".circuit-thumb")){
     const svg='<svg class="circuit-thumb" viewBox="0 0 520 260" role="img" aria-label="'+(f?"Geographic track layout":"Circuit layout unavailable")+'"><path class="track-under" d="'+path+'"/><path d="'+path+'"/></svg>';
     const title=card.querySelector("strong");if(title)title.insertAdjacentHTML("beforebegin",svg);
    }
    btn.innerHTML=f?'OPEN INTERACTIVE 3D ↗':'VIEW CIRCUIT INFO ↗';
    if(f)btn.dataset.geometry="yes";
   });
  };
  decorate();
  const observer=new MutationObserver(()=>decorate());
  observer.observe(root,{childList:true,subtree:true});
  root.addEventListener("click",e=>{const b=e.target.closest(".circuit-map-btn");if(!b)return;e.preventDefault();e.stopImmediatePropagation();const card=b.closest(".circuit-card");const c={circuitId:b.dataset.id,circuitName:b.dataset.name,Location:{locality:card.querySelector(".section-kicker")?.textContent,country:card.querySelector(".circuit-place")?.textContent}};const f=findFeature(c);if(f)show3D(c,f);else{$("circuitDetailBody").innerHTML='<h2>'+c.circuitName+'</h2><p>3D track geometry is not available in the open dataset for this circuit yet.</p>'; $("circuitDetailModal").showModal()}},true);
 }
 const close=()=>dispose();
 document.addEventListener("DOMContentLoaded",()=>{setTimeout(load,900);$("closeCircuitDetail")?.addEventListener("click",close);$("circuitDetailModal")?.addEventListener("close",close)});
})();
