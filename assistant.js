(()=> {
 const $=id=>document.getElementById(id);
 const safe=(s)=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
 const storeKey="apex-watchlist-v1";
 let favourites=new Set();let onlyFavourites=false;let installPrompt=null;
 try{favourites=new Set(JSON.parse(localStorage.getItem(storeKey)||"[]"))}catch(e){}
 const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify([...favourites]))}catch(e){}};
 const cards=()=>[...$("driverCards").querySelectorAll(".profile-driver")];
 const updateCount=()=>{$("favouriteCount").textContent=String(favourites.size)};
 function decorateDrivers(){
  cards().forEach(card=>{
   const id=card.dataset.id;if(!id||card.querySelector(".watch-driver"))return;
   const btn=document.createElement("button");btn.type="button";btn.className="watch-driver";btn.dataset.driverId=id;
   btn.setAttribute("aria-label","Add "+(card.querySelector("h3")?.textContent||"driver")+" to watchlist");
   card.appendChild(btn);paintWatch(btn);
  });
  filterDrivers();updateCount();
 }
 function paintWatch(btn){const on=favourites.has(btn.dataset.driverId);btn.textContent=on?"★":"☆";btn.classList.toggle("is-saved",on);btn.setAttribute("aria-pressed",String(on))}
 function filterDrivers(){
  const q=safe($("driverSearch").value);
  cards().forEach(card=>{
   const match=(!q||safe(card.innerText).includes(q))&&(!onlyFavourites||favourites.has(card.dataset.id));
   card.hidden=!match;
  });
  if(onlyFavourites)$("showFavourites").classList.add("active-filter");else $("showFavourites").classList.remove("active-filter");
 }
 document.addEventListener("click",e=>{
  const btn=e.target.closest(".watch-driver");if(!btn)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  const id=btn.dataset.driverId;if(favourites.has(id))favourites.delete(id);else favourites.add(id);
  save();paintWatch(btn);updateCount();filterDrivers();
 },true);
 $("driverSearch").addEventListener("input",()=>{onlyFavourites=false;filterDrivers()});
 $("showFavourites").addEventListener("click",()=>{onlyFavourites=!onlyFavourites;filterDrivers()});
 $("clearDriverSearch").addEventListener("click",()=>{$("driverSearch").value="";onlyFavourites=false;filterDrivers()});
 const driverObserver=new MutationObserver(decorateDrivers);
 driverObserver.observe($("driverCards"),{childList:true,subtree:true});
 decorateDrivers();
 $("circuitSearch").addEventListener("input",()=>{
  const q=safe($("circuitSearch").value);let shown=0;
  [...$("circuitCards").querySelectorAll(".circuit-card")].forEach(card=>{const match=!q||safe(card.innerText).includes(q);card.hidden=!match;if(match)shown++});
  $("circuitCount").textContent=shown+" CIRCUITS SHOWN";
 });
 const sections={
  home:["overview","home"],pitwall:["pitwall","assistant"],assistant:["pitwall","assistant"],hub:["f1home","f1 hub"],race:["racehub","race hub","session"],timing:["live","live timing","leaderboard"],drivers:["drivers","driver"],teams:["teams","constructors","team"],compare:["compare","comparison"],results:["results","archive"],circuits:["circuits","circuit","tracks","track"],calendar:["calendar","schedule"],standings:["standings","championship"],news:["latest","news"],videos:["fan-zone","videos"],fan:["fan-zone","fan zone"]
 };
 function jump(id,msg){$(id)?.scrollIntoView({behavior:"smooth",block:"start"});$("assistantAnswer").textContent=msg}
 function submit(raw){
  const q=String(raw||"").trim();if(!q)return;
  const n=safe(q);$("assistantAnswer").textContent="APEX is checking the dashboard…";
  if(/^(help|commands|what can you do)$/.test(n)){ $("assistantAnswer").textContent="Try: “find Lando Norris”, “compare Max Verstappen vs Lewis Hamilton”, “show driver standings”, “open Spa circuit”, “next Grand Prix”, “race hub”, or search for any driver/team/circuit.";return}
  const compare=n.match(/compare\s+(.+?)\s+(?:vs|versus|and)\s+(.+)/);
  if(compare){
   const names=[compare[1].trim(),compare[2].trim()];
   const opts=[...$("compareOne").options];
   const matches=names.map(name=>opts.find(o=>safe(o.textContent).includes(name)||name.includes(safe(o.textContent))));
   if(matches.every(Boolean)&&matches[0].value!==matches[1].value){$("compareOne").value=matches[0].value;$("compareTwo").value=matches[1].value;jump("compare","Comparison ready: "+matches[0].textContent+" vs "+matches[1].textContent+". Press COMPARE to calculate their career records.");return}
   $("assistantAnswer").textContent="I couldn't match both names in the loaded comparison list. Try the full driver names or choose them in Driver Comparison.";return;
  }
  const driver=cards().find(c=>safe(c.innerText).includes(n.replace(/^(find|open|show|driver)\s+/,""))&&n.replace(/^(find|open|show|driver)\s+/,"").length>2);
  if(driver||/^(find|open|show|driver)\s+/.test(n)){
   const term=n.replace(/^(find|open|show|driver)\s+/,"").trim();
   $("driverSearch").value=term;onlyFavourites=false;filterDrivers();
   const found=cards().find(c=>safe(c.innerText).includes(term));
   if(found){jump("drivers","Found "+found.querySelector("h3")?.textContent+". Open the card for the full driver profile, or tap ☆ to add them to your watchlist.");found.scrollIntoView({behavior:"smooth",block:"center"});return}
   jump("drivers","No matching driver is loaded for this season. Change the season selector to explore historical grids.");return;
  }
  const circuitMatch=n.match(/(?:circuit|track|grand prix|gp)\s+(?:of\s+)?(.+)/)||n.match(/(?:open|show)\s+(.+?)\s+(?:circuit|track)/);
  if(circuitMatch){
   const term=circuitMatch[1].trim();$("circuitSearch").value=term;$("circuitSearch").dispatchEvent(new Event("input"));const found=[...$("circuitCards").querySelectorAll(".circuit-card")].find(c=>!c.hidden);
   jump("circuits",found?"Circuit results filtered for “"+term+"”. Choose OPEN INTERACTIVE 3D to rotate and inspect its track.":"No circuit matched that phrase. Try a city, country or official circuit name.");return;
  }
  if(/next (race|grand prix)|upcoming race|calendar|schedule/.test(n)){
   const name=$("nextRaceName").textContent;jump("calendar","Next event in the loaded calendar: "+name+". The full race schedule is below.");return;
  }
  for(const [key,values] of Object.entries(sections)){if(values.some(v=>n===v||n.includes(v))){jump(key==="home"?"overview":values[0],"Opening "+values[1]+".");return}}
  if(/watchlist|favourite|favorite/.test(n)){onlyFavourites=true;filterDrivers();jump("drivers",favourites.size?favourites.size+" saved driver(s) in your watchlist.":"Your watchlist is empty. Tap ☆ on a driver card to save one.");return}
  if(/refresh|update data/.test(n)){$("refreshBtn").click();$("assistantAnswer").textContent="Refreshing public Formula 1 data feeds. Values update when the data providers respond.";return}
  const searchable=[...document.querySelectorAll("h1,h2,h3,.driver-card,.circuit-card,.team-card,.calendar-row")];
  const hit=searchable.find(el=>safe(el.innerText).includes(n));
  if(hit){hit.scrollIntoView({behavior:"smooth",block:"center"});$("assistantAnswer").textContent="Found a matching item in the dashboard. Scroll position updated.";return}
  $("assistantAnswer").textContent="I couldn't map that request to a dashboard action yet. Type “help” for supported commands, or search a driver, team, circuit or section name.";
 }
 $("assistantForm").addEventListener("submit",e=>{e.preventDefault();submit($("assistantInput").value)});
 document.querySelectorAll(".pitwall-chips button").forEach(b=>b.addEventListener("click",()=>{$("assistantInput").value=b.dataset.prompt;submit(b.dataset.prompt)}));
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").hidden=false});
 $("installBtn").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").hidden=true});
 if("serviceWorker" in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
 updateCount();
})();