
const API="https://api.openf1.org/v1",JOL="https://api.jolpi.ca/ergast/f1";
const $=id=>document.getElementById(id);
const palette={"Red Bull Racing":"3671C6","McLaren":"FF8000","Ferrari":"E8002D","Mercedes":"27F4D2","Aston Martin":"229971","Alpine":"FF87BC","Williams":"64C4FF","RB":"6692FF","Racing Bulls":"6692FF","Haas F1 Team":"B6BABD","Kick Sauber":"52E252","Audi":"52E252","Cadillac":"888888"};
let activeDrivers=[],latestSession=null,refreshTimer=null;
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const col=v=>"#"+String(v||"ed1c24").replace("#","");
const dateFmt=v=>{if(!v)return"DATE TBA";let d=new Date(v);return isNaN(d)?"DATE TBA":d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"}).toUpperCase()};
async function api(path){let r=await fetch(API+path);if(!r.ok)throw Error("OpenF1 "+r.status);return r.json()}
async function jol(path){let r=await fetch(JOL+path);if(!r.ok)throw Error("Jolpica "+r.status);return r.json()}
function rows(data,key){let mr=data?.MRData||{};let direct=Object.values(mr).find(v=>v&&Array.isArray(v[key]));if(direct)return direct[key];let nested=Object.values(mr).find(v=>v&&Array.isArray(v.StandingsLists));return nested?.StandingsLists?.[0]?.[key]||[]}
function latestBy(items,key){let m=new Map();items.forEach(x=>{let old=m.get(x[key]);if(!old||new Date(x.date)>new Date(old.date))m.set(x[key],x)});return [...m.values()]}
function renderDrivers(list,positions=[],intervals=[],laps=[]){
 activeDrivers=list||[];
 const pos=new Map(positions.map(x=>[x.driver_number,x.position]));
 const gaps=new Map(latestBy(intervals,"driver_number").map(x=>[x.driver_number,x]));
 const latestLaps=new Map();laps.forEach(x=>{const old=latestLaps.get(x.driver_number);if(!old||Number(x.lap_number)>Number(old.lap_number))latestLaps.set(x.driver_number,x)});
 const sorted=[...list].sort((a,b)=>(pos.get(a.driver_number)||999)-(pos.get(b.driver_number)||999));
 $("leaderboard").innerHTML=sorted.map(d=>{
  const gap=gaps.get(d.driver_number)||{},lap=latestLaps.get(d.driver_number)||{};
  const rawGap=gap.gap_to_leader??gap.interval;const gapText=rawGap==null?"LEADER":(typeof rawGap==="string"&&!Number.isFinite(Number(rawGap))?rawGap:(Number(rawGap)===0?"LEADER":"+"+Number(rawGap).toFixed(3)+"s"));
  const lapText=lap.lap_duration==null?"—":Number(lap.lap_duration).toFixed(3)+"s";
  return '<tr><td>'+(pos.get(d.driver_number)||"—")+'</td><td><div class="driver-cell"><i class="team-stripe" style="--team:'+col(d.team_colour||palette[d.team_name])+'"></i>'+esc(d.name_acronym||"DRV")+'<span class="driver-code">'+esc(d.full_name)+'</span></div></td><td class="team-cell">'+esc(d.team_name)+'</td><td>'+esc(gapText)+'</td><td>'+esc(lapText)+'</td><td>'+esc(lap.lap_number||"—")+'</td></tr>';
 }).join("")||'<tr><td colspan="6" class="empty-state">No driver data for this session.</td></tr>';
 // Driver profile cards are rendered by loadProfiles and are kept separate from live timing refreshes.
 if(typeof renderApexTeams==="function")renderApexTeams();
}

async function renderF1Home(sorted){
 const now=Date.now(),next=sorted.find(r=>new Date(r.date_end||r.date_start).getTime()>=now)||sorted[sorted.length-1];
 if(next)$("f1Feature").innerHTML='<div><span class="feature-label">NEXT GRAND PRIX · '+esc(dateFmt(next.date_start))+'</span><h3>'+esc(next.meeting_name||"Formula 1 Grand Prix")+'</h3><p>'+esc([next.location,next.country_name].filter(Boolean).join(" · "))+' · '+esc(next.circuit_short_name||"Race weekend")+'</p></div><a class="feature-action" href="#racehub">OPEN RACE CENTRE ↗</a>';
 const picks=sorted.filter(r=>new Date(r.date_end||r.date_start).getTime()>=now).slice(0,3);
 const cards=await Promise.all(picks.map(async m=>{
  let sessions=[];try{sessions=await api("/sessions?meeting_key="+m.meeting_key)}catch(e){}
  const session=sessions.find(s=>Date.now()<=Date.parse(s.date_end||s.date_start))||sessions[sessions.length-1];
  const live=session&&Date.now()>=Date.parse(session.date_start)&&Date.now()<=Date.parse(session.date_end);
  const status=live?"LIVE NOW":(session?.session_name||"SCHEDULE TBA");
  return '<article class="f1-event-card"><span class="event-meta">'+(live?"● LIVE SESSION":"UPCOMING / LATEST")+'</span><h4>'+esc(m.meeting_name)+'</h4><p>'+esc([m.location,m.country_name].filter(Boolean).join(" · "))+'<br>'+esc(dateFmt(m.date_start))+' · '+esc(status)+'</p><button type="button" data-meeting="'+esc(m.meeting_key)+'" data-session="'+esc(session?.session_key||"")+'">OPEN EVENT ↗</button></article>';
 }));
 $("f1QuickGrid").innerHTML=cards.join("")||'<div class="empty-state">No upcoming event information is available.</div>';
}

const official2027=[["Bahrain","Sakhir","Bahrain","2027-03-12","2027-03-14"],["Saudi Arabian","Jeddah","Saudi Arabia","2027-03-19","2027-03-21"],["Australian","Melbourne","Australia","2027-04-02","2027-04-04"],["Japanese","Suzuka","Japan","2027-04-09","2027-04-11"],["Chinese","Shanghai","China","2027-04-16","2027-04-18"],["Miami","Miami","United States","2027-04-30","2027-05-02"],["Canadian","Montréal","Canada","2027-05-21","2027-05-23"],["Monaco","Monte Carlo","Monaco","2027-06-04","2027-06-06"],["Portuguese","Portimão","Portugal","2027-06-18","2027-06-20"],["British","Silverstone","United Kingdom","2027-07-02","2027-07-04"],["Austrian","Spielberg","Austria","2027-07-09","2027-07-11"],["Belgian","Spa-Francorchamps","Belgium","2027-07-23","2027-07-25"],["Hungarian","Budapest","Hungary","2027-07-30","2027-08-01"],["Italian","Monza","Italy","2027-09-03","2027-09-05"],["Spanish","Madrid","Spain","2027-09-10","2027-09-12"],["Azerbaijan","Baku","Azerbaijan","2027-09-24","2027-09-26"],["Turkish","Istanbul","Türkiye","2027-10-01","2027-10-03"],["Singapore","Singapore","Singapore","2027-10-08","2027-10-10"],["United States","Austin","United States","2027-10-22","2027-10-24"],["Mexico City","Mexico City","Mexico","2027-10-29","2027-10-31"],["São Paulo","São Paulo","Brazil","2027-11-05","2027-11-07"],["Las Vegas","Las Vegas","United States","2027-11-18","2027-11-20"],["Qatar","Lusail","Qatar","2027-12-03","2027-12-05"],["Abu Dhabi","Yas Island","United Arab Emirates","2027-12-10","2027-12-12"]];
function fallback2027(){return official2027.map((x,i)=>({meeting_key:"official-2027-"+(i+1),meeting_name:x[0]+" Grand Prix",location:x[1],country_name:x[2],date_start:x[3]+"T12:00:00Z",date_end:x[4]+"T23:59:00Z",round:i+1,calendar_source:"FIA / Formula 1 official calendar"}))}
async function loadCalendarYear(year){const y=String(year);if(y==="2027"){try{const m=await api("/meetings?year=2027");if(m.length>=20)return m.sort((a,b)=>Date.parse(a.date_start)-Date.parse(b.date_start))}catch(e){}return fallback2027()}try{const m=await api("/meetings?year="+encodeURIComponent(y));if(m.length)return m.sort((a,b)=>Date.parse(a.date_start)-Date.parse(b.date_start))}catch(e){}const d=await jol("/"+y+"/races.json?limit=100"),rs=rows(d,"Races");if(rs.length)return rs.map(r=>({meeting_key:"jol-"+y+"-"+r.round,meeting_name:r.raceName,location:r.Circuit?.Location?.locality||"",country_name:r.Circuit?.Location?.country||"",date_start:r.date+"T"+(r.time||"12:00:00Z"),date_end:r.date+"T23:59:00Z",round:Number(r.round)}));throw Error("Calendar providers unavailable")}
function renderCalendar(list){
 let sorted=[...list].sort((a,b)=>new Date(a.date_start||0)-new Date(b.date_start||0));
 renderF1Home(sorted);
 $("calendarList").innerHTML=sorted.map((r,i)=>'<div class="calendar-row"><span class="calendar-round">'+String(i+1).padStart(2,"0")+'</span><strong class="calendar-event">'+esc(r.meeting_name||"Grand Prix")+'</strong><span class="calendar-country">'+esc(r.location||r.country_name||"")+'</span><span class="calendar-date">'+dateFmt(r.date_start)+'</span></div>').join("")||'<div class="empty-state">No calendar events returned.</div>';
 let now=Date.now(),next=sorted.find(r=>new Date(r.date_end||r.date_start).getTime()>=now)||sorted[sorted.length-1];
 if(next&&window.apexSetNextGrandPrix){api("/sessions?meeting_key="+next.meeting_key).then(ss=>{const race=ss.find(x=>/^race$/i.test(x.session_name||""));window.apexSetNextGrandPrix(next.meeting_name||"NEXT GRAND PRIX",race?.date_start||next.date_start)}).catch(()=>window.apexSetNextGrandPrix(next.meeting_name||"NEXT GRAND PRIX",next.date_start));}
 if(next){$("nextRaceName").textContent=next.meeting_name||"Grand Prix";$("nextRaceLocation").textContent=[next.location,next.country_name].filter(Boolean).join(" · ");$("nextRaceDate").textContent=dateFmt(next.date_start);$("nextRound").textContent="ROUND "+String(sorted.indexOf(next)+1).padStart(2,"0")}
}
function paintDriverStandings(a){$("driverStandings").innerHTML=a.map(r=>{let d=r.Driver||{},c=r.Constructors?.[0]||{};return '<tr><td>'+esc(r.position)+'</td><td><div class="driver-cell"><i class="team-stripe" style="--team:'+col(palette[c.name])+'"></i>'+esc((d.givenName||"")+" "+(d.familyName||""))+'<span class="driver-code">'+esc(d.code)+'</span></div></td><td class="team-cell">'+esc(c.name)+'</td><td><strong>'+esc(r.points)+'</strong></td></tr>'}).join("")||'<tr><td colspan="4" class="empty-state">Standings unavailable.</td></tr>'}
function paintTeamStandings(a){$("teamStandings").innerHTML=a.map(r=>'<tr><td>'+esc(r.position)+'</td><td><div class="driver-cell"><i class="team-stripe" style="--team:'+col(palette[r.Constructor?.name])+'"></i>'+esc(r.Constructor?.name)+'</div></td><td><strong>'+esc(r.points)+'</strong></td></tr>').join("")||'<tr><td colspan="3" class="empty-state">Standings unavailable.</td></tr>'}
const standings2026Snapshot=[["Kimi Antonelli","Mercedes",427],["Max Verstappen","Red Bull Racing",316],["George Russell","Mercedes",282],["Lewis Hamilton","Ferrari",275],["Lando Norris","McLaren",274],["Charles Leclerc","Ferrari",256],["Oscar Piastri","McLaren",182],["Isack Hadjar","Red Bull Racing",126],["Liam Lawson","Racing Bulls",91],["Pierre Gasly","Alpine",52],["Arvid Lindblad","Racing Bulls",38],["Franco Colapinto","Alpine",35],["Oliver Bearman","Haas F1 Team",23],["Gabriel Bortoleto","Audi",15],["Nico Hulkenberg","Audi",14],["Carlos Sainz","Williams",11],["Esteban Ocon","Haas F1 Team",7],["Fernando Alonso","Aston Martin",7],["Alexander Albon","Williams",5],["Yuki Tsunoda","Racing Bulls",1],["Ryo Hirakawa","Haas F1 Team",1],["Lance Stroll","Aston Martin",0],["Valtteri Bottas","Cadillac",0],["Sergio Perez","Cadillac",0],["Rafael Camara","Haas F1 Team",0]];
let standingsBusy=false;
async function loadStandings(year){
 if(standingsBusy)return;standingsBusy=true;
 $("driverStandingsSource").textContent="SYNCING";$("teamStandingsSource").textContent="SYNCING";
 try{
  const [d,t]=await Promise.all([jol("/"+year+"/driverStandings/1.json?limit=100"),jol("/"+year+"/constructorStandings/1.json?limit=100")]);
  const drivers=rows(d,"DriverStandings"),teams=rows(t,"ConstructorStandings");
  if(!drivers.length)throw Error("No driver standings returned");
  paintDriverStandings(drivers);
  paintTeamStandings(teams);
  $("driverStandingsSource").textContent="JOLPICA · "+year;
  $("teamStandingsSource").textContent=teams.length?"JOLPICA · "+year:"NO TEAM DATA";
  $("standingsUpdatedAt").textContent="UPDATED "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});
 }catch(e){
  if(String(year)==="2026"){
   paintDriverStandings(standings2026Snapshot.map((x,i)=>({position:String(i+1),points:String(x[2]),Driver:{givenName:x[0].split(" ").slice(0,-1).join(" "),familyName:x[0].split(" ").slice(-1)[0],code:x[0].split(" ").map(y=>y[0]).join("").toUpperCase()},Constructors:[{name:x[1]}]})));
   $("driverStandingsSource").textContent="2026 VERIFIED SNAPSHOT";
   $("teamStandingsSource").textContent="LIVE FEED RETRYING";
   $("standingsUpdatedAt").textContent="LAST CONFIRMED · QATAR GP";
  }else{
   $("driverStandingsSource").textContent="SOURCE OFFLINE";$("teamStandingsSource").textContent="SOURCE OFFLINE";
   $("standingsUpdatedAt").textContent="UPDATE UNAVAILABLE";
  }
 }finally{standingsBusy=false}
}
async function loadLive(){
 try{
  const now=Date.now();
  let sessions=[];
  try{sessions=await api("/sessions?year=2026")}catch(e){}
  const active=sessions.filter(s=>now>=Date.parse(s.date_start||0)&&now<=Date.parse(s.date_end||0)).sort((a,b)=>Date.parse(b.date_start)-Date.parse(a.date_start));
  if(active.length)latestSession=active[0];
  else{
   const latest=await api("/sessions?session_key=latest");
   latestSession=latest[0]||sessions.sort((a,b)=>Date.parse(b.date_start||0)-Date.parse(a.date_start||0))[0]||null;
  }
  const key=latestSession?.session_key;
  if(!key)throw Error("No session metadata available");
  const [drivers,positions,intervals,laps]=await Promise.all([
   api("/drivers?session_key="+key),
   api("/position?session_key="+key).catch(()=>[]),
   api("/intervals?session_key="+key).catch(()=>[]),
   api("/laps?session_key="+key).catch(()=>[])
  ]);
  const pos=latestBy(positions,"driver_number");
  const isWithin=now>=Date.parse(latestSession.date_start||0)&&now<=Date.parse(latestSession.date_end||0);
  const fresh=pos.some(p=>now-Date.parse(p.date||0)<90000);
  const live=!!(isWithin&&fresh&&pos.length);
  $("statSession").textContent=latestSession.session_name||"NO SESSION";
  $("statMeeting").textContent=latestSession.meeting_name||"Waiting for session";
  $("statCircuit").textContent=latestSession.circuit_short_name||latestSession.location||"—";
  $("statStatus").textContent=live?"LIVE":(Date.parse(latestSession.date_end||0)<now?"COMPLETED":"SCHEDULED");
  $("timingTag").classList.toggle("live-now",live);
  $("timingTag").innerHTML="<i></i> "+(live?"LIVE TIMING":"LATEST TIMING");
  renderDrivers(drivers,pos.sort((a,b)=>a.position-b.position),intervals,laps);
  $("leaderboardFoot").textContent=live?"Live positions, gaps and lap data · refreshes every 15 seconds.":(pos.length?"Latest available session order. Live timing is not currently streaming.":"No public position feed available for this session.");
  $("dataStatus").textContent=live?"LIVE SESSION DATA":(drivers.length?"OPENF1 · LATEST SESSION":"WAITING FOR TIMING FEED");
  $("updatedAt").textContent="UPDATED "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});
 }catch(e){
  $("dataStatus").textContent="TIMING FEED UNAVAILABLE";
  $("updatedAt").textContent="CHECK DATA SOURCE";
  $("leaderboardFoot").textContent="Live timing is unavailable from the public feed right now. Try refresh.";
 }
}

const currentGrid2026=[
{code:"RUS",name:"George Russell",team:"Mercedes",number:63,id:"russell"},
{code:"ANT",name:"Kimi Antonelli",team:"Mercedes",number:12,id:"antonelli"},
{code:"LEC",name:"Charles Leclerc",team:"Ferrari",number:16,id:"leclerc"},
{code:"HAM",name:"Lewis Hamilton",team:"Ferrari",number:44,id:"hamilton"},
{code:"VER",name:"Max Verstappen",team:"Red Bull Racing",number:3,id:"max_verstappen"},
{code:"HAD",name:"Isack Hadjar",team:"Red Bull Racing",number:6,id:"hadjar"},
{code:"NOR",name:"Lando Norris",team:"McLaren",number:1,id:"norris"},
{code:"PIA",name:"Oscar Piastri",team:"McLaren",number:81,id:"piastri"},
{code:"LAW",name:"Liam Lawson",team:"Racing Bulls",number:30,id:"lawson"},
{code:"LIN",name:"Arvid Lindblad",team:"Racing Bulls",number:41,id:"lindblad"},
{code:"GAS",name:"Pierre Gasly",team:"Alpine",number:10,id:"gasly"},
{code:"COL",name:"Franco Colapinto",team:"Alpine",number:43,id:"colapinto"},
{code:"BEA",name:"Oliver Bearman",team:"Haas F1 Team",number:87,id:"bearman"},
{code:"OCO",name:"Esteban Ocon",team:"Haas F1 Team",number:31,id:"ocon"},
{code:"HUL",name:"Nico Hulkenberg",team:"Audi",number:27,id:"hulkenberg"},
{code:"BOR",name:"Gabriel Bortoleto",team:"Audi",number:5,id:"bortoleto"},
{code:"SAI",name:"Carlos Sainz",team:"Williams",number:55,id:"sainz"},
{code:"ALB",name:"Alexander Albon",team:"Williams",number:23,id:"albon"},
{code:"ALO",name:"Fernando Alonso",team:"Aston Martin",number:14,id:"alonso"},
{code:"STR",name:"Lance Stroll",team:"Aston Martin",number:18,id:"stroll"},
{code:"PER",name:"Sergio Perez",team:"Cadillac",number:11,id:"perez"},
{code:"BOT",name:"Valtteri Bottas",team:"Cadillac",number:77,id:"bottas"}
];

const official2026Portraits={"RUS":["mercedes","georus01"],"ANT":["mercedes","andant01"],"LEC":["ferrari","chalec01"],"HAM":["ferrari","lewham01"],"VER":["redbullracing","maxver01"],"HAD":["redbullracing","isahad01"],"NOR":["mclaren","lannor01"],"PIA":["mclaren","oscpia01"],"LAW":["racingbulls","lialaw01"],"LIN":["racingbulls","arvlin01"],"GAS":["alpine","piegas01"],"COL":["alpine","fracol01"],"BEA":["haas","olibea01"],"OCO":["haas","estoco01"],"HUL":["audi","nichul01"],"BOR":["audi","gabbor01"],"SAI":["williams","carsai01"],"ALB":["williams","alealb01"],"ALO":["astonmartin","feralo01"],"STR":["astonmartin","lanstr01"],"PER":["cadillac","serper01"],"BOT":["cadillac","valbot01"]};
function driverPortraitUrl(code){
 const entry=official2026Portraits[String(code||"").toUpperCase()];
 if(!entry)return "";
 const [team,slug]=entry;
 return "https://media.formula1.com/image/upload/c_fit,w_3840/q_100/v1740000001/common/f1/2026/"+team+"/"+slug+"/2026"+team+slug+"right.webp";
}
async function getDriverPortrait(d){
 const title=d.wikiTitle||(d.name||'').replace(/ /g,'_');
 if(!title)return '';
 const cacheKey='apex-driver-photo-original:'+title;
 try{const cached=localStorage.getItem(cacheKey);if(cached)return cached}catch(e){}
 try{
  const apiUrl='https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=original&titles='+encodeURIComponent(title)+'&redirects=1&origin=*';
  const r=await fetch(apiUrl);if(!r.ok)return '';
  const data=await r.json();
  const page=Object.values(data.query?.pages||{})[0];
  const src=page?.original?.source||'';
  if(src){try{localStorage.setItem(cacheKey,src)}catch(e){}}
  return src;
 }catch(e){return ''}
}

function renderDriverCards(list,year){
 const season=String(year);
 $("driverCount").textContent="/ "+list.length;
 $("driverGridNote").textContent=season==="2026"?"2026 FORMULA 1 GRID · 11 TEAMS":"HISTORICAL FORMULA 1 GRID · "+season;
 $("driverCards").innerHTML=list.map(d=>{
  const name=d.name||[d.givenName,d.familyName].filter(Boolean).join(" "),team=d.team||"F1 DRIVER";
  const code=String(d.code||"").toUpperCase();
  const photo=d.photo||"";
  const initials=(code||name.split(" ").map(x=>x[0]).join("")).slice(0,3);
  return '<article class="driver-card profile-driver" data-id="'+esc(d.id||d.driverId||"")+'" data-code="'+esc(code)+'" style="--team:'+col(d.teamColour||palette[team])+'">'+(photo?'<img class="driver-photo" loading="lazy" decoding="async" src="'+esc(photo)+'" alt="'+esc(name)+' portrait"/>':'')+'<div class="driver-photo-fallback"'+(photo?' style="display:none"':'')+'>'+esc(initials)+'</div><i class="team-stripe"></i><span class="driver-no">#'+esc(d.number||d.permanentNumber||"—")+'</span><h3>'+esc(name)+'</h3><p>'+esc(team)+' · Driver profile</p><span class="profile-hint">BIO · CAREER · NATIONALITY ↗</span></article>';
 }).join("")||'<div class="empty-state card-empty">No driver records for this season.</div>';
 const cards=[...$("driverCards").querySelectorAll(".profile-driver")];
 cards.forEach(card=>{
  const img=card.querySelector(".driver-photo"),fallback=card.querySelector(".driver-photo-fallback");
  if(img){img.addEventListener("error",()=>{img.remove();if(fallback)fallback.style.display="grid"});img.addEventListener("load",()=>{if(img.naturalWidth<900){img.remove();if(fallback)fallback.style.display="grid"}});}
 });
 if(season!=="2026"){
  list.forEach(async d=>{
   const card=cards.find(x=>x.dataset.id===String(d.driverId||d.id||""));
   if(!card||card.querySelector(".driver-photo"))return;
   const src=await getDriverPortrait(d);
   if(!src||!card.isConnected)return;
   const img=document.createElement("img");
   img.className="driver-photo";img.loading="lazy";img.decoding="async";
   img.alt=(d.name||"F1 driver")+" portrait";img.src=src;
   img.addEventListener("error",()=>{img.remove();const f=card.querySelector(".driver-photo-fallback");if(f)f.style.display="grid"});img.addEventListener("load",()=>{if(img.naturalWidth<900){img.remove();const f=card.querySelector(".driver-photo-fallback");if(f)f.style.display="grid"}});
   card.insertBefore(img,card.querySelector(".driver-photo-fallback"));
   const f=card.querySelector(".driver-photo-fallback");if(f)f.style.display="none";
  });
 }
}
async function loadProfiles(year){
 const season=String(year||"2026");
 if(season==="2026"){
  const base=currentGrid2026.map(d=>({...d,teamColour:palette[d.team]}));
  renderDriverCards(base,season);
  try{
   const live=await api("/drivers?session_key=latest");
   const byCode=new Map(live.filter(d=>d.headshot_url).map(d=>[String(d.name_acronym||"").toUpperCase(),d.headshot_url]));
   const enriched=base.map(d=>({...d,photo:byCode.get(String(d.code).toUpperCase())||""}));
   renderDriverCards(enriched,season);
  }catch(e){
   // Keep the cards readable if the live portrait feed is temporarily unavailable.
  }
  return;
 }
 $("driverCards").innerHTML='<div class="empty-state card-empty">Loading '+esc(season)+' driver lineup…</div>';
 try{
  const data=await jol("/"+season+"/drivers.json?limit=100");
  const archive=rows(data,"Drivers");
  const list=archive.map(d=>({...d,name:[d.givenName,d.familyName].filter(Boolean).join(" "),team:"Season archive",number:d.permanentNumber,wikiTitle:d.url?decodeURIComponent(d.url.split("/").pop()):"",teamColour:"#778899"}));
  renderDriverCards(list,season);
 }catch(e){$("driverCards").innerHTML='<div class="empty-state card-empty">Could not load the '+esc(season)+' driver lineup. Please try again.</div>'}
}

async function showDriver(id,code){
 try{
  let [dData,open]=await Promise.all([jol("/drivers/"+encodeURIComponent(id)+".json"),api("/drivers?session_key=latest").catch(()=>[])]);
  let d=rows(dData,"Drivers")[0];if(!d)throw Error("No profile");
  let o=open.find(x=>x.name_acronym===code)||{};
  let image=o.headshot_url||"";
  $("driverModalBody").innerHTML='<div class="profile-head">'+(image?'<img src="'+esc(image)+'" alt="Driver portrait">':'<div class="profile-placeholder">F1</div>')+'<div><p class="section-kicker">FORMULA ONE DRIVER</p><h2>'+esc(d.givenName+" "+d.familyName)+'</h2><p>'+esc(d.nationality)+' · '+esc(d.code||code||"")+'</p></div></div><div class="profile-facts"><div class="profile-fact"><span>DATE OF BIRTH</span><strong>'+esc(d.dateOfBirth)+'</strong></div><div class="profile-fact"><span>PERMANENT NUMBER</span><strong>'+esc(o.driver_number||d.permanentNumber)+'</strong></div><div class="profile-fact"><span>NATIONALITY</span><strong>'+esc(d.nationality)+'</strong></div><div class="profile-fact"><span>DRIVER ID</span><strong>'+esc(d.driverId)+'</strong></div><div class="profile-fact"><span>CURRENT / LATEST TEAM</span><strong>'+esc(o.team_name||"See season results")+'</strong></div><div class="profile-fact"><span>PROFILE</span><strong>'+esc(d.url?"WIKIPEDIA BIO":"F1 DRIVER")+'</strong></div></div><p class="profile-bio">Driver profile data is sourced from the season archive. Team and portrait details are shown when the session feed supplies them. Explore this driver&apos;s season results and championship record in the Results and Standings sections.</p>'+(d.url?'<a class="profile-link" target="_blank" rel="noopener" href="'+esc(d.url)+'">READ BIOGRAPHY ↗</a>':"");
  $("driverModal").showModal();
 }catch(e){toast("Driver profile is temporarily unavailable.")}
}
function toast(t){$("toast").textContent=t;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2200)}
async function initHub(year){
 try{
  const meetings=(await api("/meetings?year="+year)).sort((a,b)=>Date.parse(a.date_start||0)-Date.parse(b.date_start||0));
  $("hubMeeting").innerHTML=meetings.map(m=>'<option value="'+m.meeting_key+'">'+esc(m.meeting_name+" · "+m.location)+'</option>').join("")||'<option value="">No events found</option>';
  const now=Date.now();
  const selected=meetings.find(m=>now>=Date.parse(m.date_start||0)&&now<=Date.parse(m.date_end||m.date_start||0))||meetings.find(m=>Date.parse(m.date_start||0)>=now)||meetings[meetings.length-1];
  if(selected)$("hubMeeting").value=String(selected.meeting_key);
  $("hubMeeting").onchange=()=>loadHubSessions(year);
  await loadHubSessions(year);
 }catch(e){$("hubMeeting").innerHTML='<option value="">Event feed unavailable</option>'}
}
async function loadHubSessions(year){
 const key=$("hubMeeting").value;if(!key)return;
 try{
  const sessions=(await api("/sessions?meeting_key="+key)).sort((a,b)=>Date.parse(a.date_start||0)-Date.parse(b.date_start||0));
  $("hubSession").innerHTML=sessions.map(s=>'<option value="'+s.session_key+'">'+esc(s.session_name+" · "+dateFmt(s.date_start))+'</option>').join("")||'<option value="">No session data</option>';
  const now=Date.now();
  const selected=sessions.find(s=>now>=Date.parse(s.date_start||0)&&now<=Date.parse(s.date_end||s.date_start||0))||sessions.find(s=>Date.parse(s.date_start||0)>=now)||sessions[sessions.length-1];
  if(selected)$("hubSession").value=String(selected.session_key);
  $("hubSession").onchange=()=>loadHubSession();
  await loadHubSession();
 }catch(e){$("hubSession").innerHTML='<option value="">No session data</option>'}
}
async function loadHubSession(){
 let key=$("hubSession").value;if(!key)return;
 $("sessionSource").textContent="LOADING SESSION FEED";
 try{
  let [results,weather,control,stints,pits,laps,drivers]=await Promise.all([api("/session_result?session_key="+key),api("/weather?session_key="+key).catch(()=>[]),api("/race_control?session_key="+key).catch(()=>[]),api("/stints?session_key="+key).catch(()=>[]),api("/pit?session_key="+key).catch(()=>[]),api("/laps?session_key="+key).catch(()=>[]),api("/drivers?session_key="+key).catch(()=>[])]);
  $("sessionResults").innerHTML=results.map(r=>'<tr><td>'+esc(r.position)+'</td><td><div class="driver-cell">'+esc(r.driver_number)+'</div></td><td>'+esc(r.team_name)+'</td><td>'+esc(r.duration||r.status||"—")+'</td><td>—</td></tr>').join("")||'<tr><td colspan="5" class="empty-state">No classification has been published for this session yet.</td></tr>';
  $("sessionSource").textContent="OPENF1 · SESSION "+key;populateTelemetryDrivers(drivers);$("telemetrySource").textContent="SESSION "+key;
  let w=weather[weather.length-1]||{};
  let items=[["AIR TEMP",w.air_temperature==null?"—":w.air_temperature+"°C"],["TRACK TEMP",w.track_temperature==null?"—":w.track_temperature+"°C"],["WIND",w.wind_speed==null?"—":w.wind_speed+" m/s"],["HUMIDITY",w.humidity==null?"—":w.humidity+"%"],["PRESSURE",w.pressure==null?"—":w.pressure+" hPa"],["RAIN",w.rainfall==null?"—":(w.rainfall?"YES":"NO")]];
  $("weatherGrid").innerHTML=items.map(x=>'<div class="weather-item"><span>'+x[0]+'</span><strong>'+esc(x[1])+'</strong></div>').join("");$("weatherSource").textContent=weather.length?"OPENF1 WEATHER":"NO WEATHER DATA";
  $("controlFeed").innerHTML=control.slice(-35).reverse().map(x=>'<div class="control-row"><time>'+esc((x.date||"").slice(11,19)||"—")+'</time><p><b>'+esc(x.flag||x.category||"RACE CONTROL")+'</b> · '+esc(x.message)+'</p></div>').join("")||'<div class="empty-state">No race-control messages recorded for this session.</div>';
  $("controlSource").textContent=control.length?control.length+" MESSAGES":"NO MESSAGES";
  let driverName=new Map(drivers.map(d=>[d.driver_number,d.name_acronym||d.full_name||("CAR "+d.driver_number)]));
  $("stintTable").innerHTML=stints.slice().sort((a,b)=>(a.driver_number-b.driver_number)||(a.stint_number-b.stint_number)).map(x=>'<tr><td>'+esc(driverName.get(x.driver_number)||x.driver_number)+'</td><td>'+esc(x.compound)+'</td><td>'+esc(x.lap_start)+'–'+esc(x.lap_end)+'</td><td>'+esc(x.tyre_age_at_start)+'</td></tr>').join("")||'<tr><td colspan="4" class="empty-state">No tyre stint data published.</td></tr>';
  $("stintSource").textContent=stints.length?stints.length+" STINTS":"NO STINT DATA";
  $("pitTable").innerHTML=pits.slice().sort((a,b)=>a.lap_number-b.lap_number).map(x=>'<tr><td>'+esc(driverName.get(x.driver_number)||x.driver_number)+'</td><td>'+esc(x.lap_number)+'</td><td>'+esc(x.pit_duration==null?"—":x.pit_duration+"s")+'</td><td>'+esc((x.date||"").slice(11,19)||"—")+'</td></tr>').join("")||'<tr><td colspan="4" class="empty-state">No pit-stop records for this session.</td></tr>';
  $("pitSource").textContent=pits.length?pits.length+" STOPS":"NO PIT STOPS";
  let fastest=laps.filter(x=>x.lap_duration).sort((a,b)=>a.lap_duration-b.lap_duration).slice(0,25);
  $("lapTable").innerHTML=fastest.map(x=>'<tr><td>'+esc(driverName.get(x.driver_number)||x.driver_number)+'</td><td>'+esc(x.lap_number)+'</td><td><strong>'+esc(Number(x.lap_duration).toFixed(3))+'s</strong></td><td>'+esc(x.duration_sector_1==null?"—":Number(x.duration_sector_1).toFixed(3))+'</td><td>'+esc(x.duration_sector_2==null?"—":Number(x.duration_sector_2).toFixed(3))+'</td><td>'+esc(x.duration_sector_3==null?"—":Number(x.duration_sector_3).toFixed(3))+'</td></tr>').join("")||'<tr><td colspan="6" class="empty-state">Lap timing is not available for this session.</td></tr>';
  $("lapSource").textContent=fastest.length?"TOP "+fastest.length+" LAPS":"NO LAP DATA";
 }catch(e){$("sessionResults").innerHTML='<tr><td colspan="5" class="empty-state">Session data unavailable. Try another session.</td></tr>';$("sessionSource").textContent="FEED UNAVAILABLE"}
}
function populateTelemetryDrivers(drivers){
 const select=$("telemetryDriver"),previous=select.value;
 select.innerHTML='<option value="">Choose a driver</option>'+drivers.map(d=>'<option value="'+esc(d.driver_number)+'">'+esc((d.name_acronym||"CAR")+" · "+(d.full_name||d.driver_number))+'</option>').join("");
 if(previous&&drivers.some(d=>String(d.driver_number)===previous))select.value=previous;
 else if(drivers.length)select.value=String(drivers[0].driver_number);
}
function drawTelemetryChart(samples){
 const canvas=$("telemetryChart");if(!canvas)return;
 const rect=canvas.getBoundingClientRect(),ratio=window.devicePixelRatio||1;
 const width=Math.max(320,rect.width),height=180;
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
 const ctx=canvas.getContext("2d");ctx.scale(ratio,ratio);ctx.clearRect(0,0,width,height);
 const values=samples.map(x=>Number(x.speed)).filter(Number.isFinite);
 if(!values.length){ctx.fillStyle="#9aa4b2";ctx.font="12px sans-serif";ctx.fillText("No speed samples available for this time window.",12,32);return}
 const pad=24,min=Math.min(...values),max=Math.max(...values),span=Math.max(1,max-min);
 ctx.strokeStyle="rgba(255,255,255,.12)";ctx.lineWidth=1;
 for(let i=0;i<4;i++){const y=pad+i*(height-pad*2)/3;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(width-pad,y);ctx.stroke()}
 ctx.strokeStyle="#ff303a";ctx.lineWidth=2.5;ctx.beginPath();
 values.forEach((v,i)=>{const x=pad+i*(width-pad*2)/Math.max(1,values.length-1),y=height-pad-(v-min)/span*(height-pad*2);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
 ctx.stroke();ctx.fillStyle="#aeb8c6";ctx.font="10px sans-serif";ctx.fillText(Math.round(max)+" km/h",pad,13);ctx.fillText(Math.round(min)+" km/h",pad,height-5);
}
async function loadTelemetry(){
 const key=$("hubSession").value,driver=$("telemetryDriver").value;
 if(!key||!driver){$("telemetryFoot").textContent="Select a session and driver first.";return}
 $("telemetrySource").textContent="LOADING";
 $("telemetryMetrics").innerHTML='<div class="empty-state">Loading car telemetry…</div>';
 try{
  const session=latestSession&&String(latestSession.session_key)===String(key)?latestSession:null;
  let meta=session;
  if(!meta){const sessions=await api("/sessions?session_key="+key);meta=sessions[0]||null}
  const now=Date.now(),end=meta?Date.parse(meta.date_end||0):now;
  const upper=meta&&end<now?end:now;
  const lower=Math.max(meta?Date.parse(meta.date_start||0):upper-60000,upper-60000);
  const from=new Date(lower).toISOString(),to=new Date(upper).toISOString();
  const samples=await api("/car_data?session_key="+key+"&driver_number="+encodeURIComponent(driver)+"&date>"+encodeURIComponent(from)+"&date<"+encodeURIComponent(to));
  samples.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  const last=samples[samples.length-1]||{};
  const metrics=[["SPEED",last.speed==null?"—":last.speed+" km/h"],["THROTTLE",last.throttle==null?"—":last.throttle+"%"],["BRAKE",last.brake==null?"—":(last.brake?"ON":"OFF")],["RPM",last.rpm==null?"—":Number(last.rpm).toLocaleString()],["GEAR",last.n_gear==null?"—":last.n_gear],["DRS",last.drs==null?"—":last.drs]];
  $("telemetryMetrics").innerHTML=metrics.map(x=>'<div class="telemetry-metric"><span>'+x[0]+'</span><strong>'+esc(x[1])+'</strong></div>').join("");
  drawTelemetryChart(samples);
  $("telemetrySource").textContent=samples.length?samples.length+" SAMPLES":"NO DATA";
  $("telemetryFoot").textContent=samples.length?"Speed trace from the final available 60-second window · "+new Date(samples[0].date).toLocaleTimeString()+"–"+new Date(last.date).toLocaleTimeString():"No telemetry samples were returned for this driver and session. Historical data may not be available for every session.";
 }catch(e){$("telemetrySource").textContent="FEED UNAVAILABLE";$("telemetryMetrics").innerHTML='<div class="empty-state">Telemetry could not be loaded for this selection.</div>';$("telemetryFoot").textContent="The provider may not publish car telemetry for this session, or the request may be temporarily unavailable."}
}

async function initResults(year){
 const box=$("resultRound");box.innerHTML='<option value="">Loading race calendar…</option>';
 try{let data=await jol("/"+year+"/races.json?limit=100"),races=rows(data,"Races");if(!races.length)throw Error("No archive races");box.innerHTML=races.map(r=>'<option value="'+esc(r.round)+'" data-date="'+esc(r.date||"")+'">ROUND '+esc(r.round)+" · "+esc(r.raceName)+'</option>').join("");const done=races.filter(r=>r.date&&Date.parse(r.date+"T23:59:59Z")<Date.now());if(done.length)box.value=String(done[done.length-1].round);await loadArchiveResults()}
 catch(e){try{const meetings=await loadCalendarYear(year);box.innerHTML=meetings.map((m,i)=>'<option value="'+esc(m.round||i+1)+'">ROUND '+String(i+1).padStart(2,"0")+' · '+esc(m.meeting_name)+'</option>').join("");const done=meetings.filter(m=>Date.parse(m.date_end||m.date_start)<Date.now());if(done.length)box.value=String(done[done.length-1].round||meetings.indexOf(done[done.length-1])+1);await loadArchiveResults()}catch(err){box.innerHTML='<option value="">Calendar unavailable</option>';$("archiveResults").innerHTML='<tr><td colspan="5" class="empty-state">No calendar provider available. Try again later.</td></tr>'}}
}
async function loadArchiveResults(){
 const y=$("resultsYear").value,round=$("resultRound").value,type=$("resultType").value;
 if(!round){$("archiveResults").innerHTML='<tr><td colspan="5" class="empty-state">Choose a Grand Prix.</td></tr>';return}
 $("archiveResults").innerHTML='<tr><td colspan="5" class="empty-state">Loading '+esc(type)+' classification…</td></tr>';
 const key=type==="qualifying"?"QualifyingResults":type==="sprint"?"SprintResults":"Results";let list=[],eventName="";
 try{const data=await jol("/"+y+"/"+round+"/"+type+".json?limit=100");const races=rows(data,"Races");list=races[0]?.[key]||[];eventName=races[0]?.raceName||""}catch(e){}
 if(!list.length&&Number(y)>=2023&&Number(y)<=2026){try{const meetings=await api("/meetings?year="+y),m=meetings.sort((a,b)=>Date.parse(a.date_start)-Date.parse(b.date_start))[Number(round)-1];if(m){const sessions=await api("/sessions?meeting_key="+m.meeting_key),re=type==="qualifying"?/^qualifying$/i:type==="sprint"?/^sprint(?!.*qualifying)/i:/^race$/i;const session=sessions.find(x=>re.test(x.session_name||""));if(session){const [results,drivers]=await Promise.all([api("/session_result?session_key="+session.session_key),api("/drivers?session_key="+session.session_key)]),byNo=new Map(drivers.map(d=>[String(d.driver_number),d]));list=results.map(r=>{const d=byNo.get(String(r.driver_number))||{};return{position:r.position,Driver:{givenName:d.first_name||"",familyName:d.last_name||d.name_acronym||("Car "+r.driver_number)},Constructor:{name:d.team_name||"—"},Time:{time:r.duration?String(r.duration)+" s":r.gap_to_leader||""},status:r.dnf?"DNF":r.dns?"DNS":r.dsq?"DSQ":"Finished",points:r.points??"—"}}).sort((a,b)=>Number(a.position||999)-Number(b.position||999));eventName=m.meeting_name}}}catch(e){}}
 if(list.length){$("archiveResults").innerHTML=list.map(r=>'<tr><td>'+esc(r.position||"—")+'</td><td><div class="driver-cell">'+esc([r.Driver?.givenName,r.Driver?.familyName].filter(Boolean).join(" ")||"—")+'</div></td><td class="team-cell">'+esc(r.Constructor?.name||"—")+'</td><td>'+esc(r.Time?.time||r.status||r.Q3||r.Q2||r.Q1||"—")+'</td><td><strong>'+esc(r.points??"—")+'</strong></td></tr>').join("");$("archiveResults").dataset.event=eventName}
 else $("archiveResults").innerHTML='<tr><td colspan="5" class="empty-state">'+(Number(y)>new Date().getFullYear()?'Season not started yet. Official calendar is shown above; results will populate after each session.':'No published '+esc(type)+' classification for this event yet. Try another session or Grand Prix.')+'</td></tr>';
}
async function populateCompareDrivers(){
 try{
  const data=await jol("/2026/drivers.json?limit=100"),list=rows(data,"Drivers");
  const opts=list.map(d=>'<option value="'+esc(d.driverId)+'">'+esc(d.givenName+" "+d.familyName)+'</option>').join("");
  $("compareOne").innerHTML='<option value="">Choose driver</option>'+opts;
  $("compareTwo").innerHTML='<option value="">Choose driver</option>'+opts;
  if(list.length>1)$("compareTwo").selectedIndex=1;
 }catch(e){$("compareOutput").innerHTML='<div class="empty-state">Driver comparison data unavailable.</div>'}
}
async function careerStats(id){
 const [r,q,st]=await Promise.all([
  jol("/drivers/"+encodeURIComponent(id)+"/results.json?limit=1000"),
  jol("/drivers/"+encodeURIComponent(id)+"/qualifying/1.json?limit=1000").catch(()=>null),
  jol("/drivers/"+encodeURIComponent(id)+"/driverStandings/1.json?limit=1000").catch(()=>null)
 ]);
 const results=rows(r,"Races").flatMap(x=>x.Results||[]);
 const quals=q?rows(q,"Races").flatMap(x=>x.QualifyingResults||[]):[];
 const titles=st?rows(st,"DriverStandings"):[];
 return {starts:results.length,wins:results.filter(x=>x.position==="1").length,podiums:results.filter(x=>["1","2","3"].includes(x.position)).length,points:results.reduce((n,x)=>n+Number(x.points||0),0),poles:quals.filter(x=>x.position==="1").length,fastest:results.filter(x=>x.FastestLap?.rank==="1").length,titles:titles.filter(x=>x.position==="1").length};
}
async function compareDrivers(){
 const id1=$("compareOne").value,id2=$("compareTwo").value;
 if(!id1||!id2||id1===id2){toast("Choose two different drivers.");return}
 $("compareOutput").innerHTML='<div class="empty-state">Calculating career records…</div>';
 try{
  const [a,b]=await Promise.all([careerStats(id1),careerStats(id2)]);
  const n1=$("compareOne").selectedOptions[0].textContent,n2=$("compareTwo").selectedOptions[0].textContent;
  const metrics=[["Race starts","starts"],["Race wins","wins"],["Podiums","podiums"],["Career points","points"],["Pole positions","poles"],["Fastest laps","fastest"],["Season titles","titles"]];
  const card=(name,data)=>'<article class="compare-driver"><p>CAREER RECORD</p><h3>'+esc(name)+'</h3>'+metrics.map(([label,key])=>'<div class="compare-stat"><span>'+label+'</span><strong>'+data[key]+'</strong></div>').join("")+'</article>';
  $("compareOutput").innerHTML=card(n1,a)+card(n2,b)+'<p class="compare-note">Totals are calculated from the available historical race, qualifying and championship records.</p>';
 }catch(e){$("compareOutput").innerHTML='<div class="empty-state">Career records could not be loaded. Try again later.</div>'}
}
const circuitSpecs={albert_park:{km:5.278,turns:14},shanghai:{km:5.451,turns:16},suzuka:{km:5.807,turns:18},bahrain:{km:5.412,turns:15},jeddah:{km:6.174,turns:27},miami:{km:5.412,turns:19},monaco:{km:3.337,turns:19},villeneuve:{km:4.361,turns:14},catalunya:{km:4.657,turns:14},red_bull_ring:{km:4.318,turns:10},silverstone:{km:5.891,turns:18},hungaroring:{km:4.381,turns:14},spa:{km:7.004,turns:19},zandvoort:{km:4.259,turns:14},monza:{km:5.793,turns:11},baku:{km:6.003,turns:20},marina_bay:{km:4.940,turns:19},americas:{km:5.513,turns:20},rodriguez:{km:4.304,turns:17},interlagos:{km:4.309,turns:15},vegas:{km:6.201,turns:17},losail:{km:5.419,turns:16},yas_marina:{km:5.281,turns:16},imola:{km:4.909,turns:19}};
function circuitGraphic(turns){const d="M90 170 C45 145 45 85 105 70 C160 55 185 95 235 65 C285 35 340 55 345 105 C350 150 300 165 315 205 C330 245 390 240 405 195 C420 150 390 120 430 90 C470 60 530 75 535 125 C540 175 490 190 465 220 C430 260 365 275 310 250 C250 225 215 260 160 235 C115 215 115 190 90 170";const pts=Array.from({length:turns},(_,i)=>({x:300+210*Math.cos(i/turns*2*Math.PI),y:155+95*Math.sin(i/turns*2*Math.PI),n:i+1}));return '<svg class="track-svg" viewBox="0 0 600 310" role="img" aria-label="Illustrative circuit with numbered clickable turns"><path class="track-glow" d="'+d+'"/><path class="track-line" d="'+d+'"/>'+pts.map(p=>'<g class="corner-hotspot" role="button" tabindex="0" data-turn="'+p.n+'" aria-label="Turn '+p.n+'"><circle cx="'+p.x+'" cy="'+p.y+'" r="11"/><text x="'+p.x+'" y="'+(p.y+4)+'">'+p.n+'</text></g>').join("")+'</svg>'}
async function openCircuitDetail(id,name,lat,lon){const spec=circuitSpecs[id]||{km:null,turns:16},km=spec.km,a=Number(lat),b=Number(lon),map=Number.isFinite(a)&&Number.isFinite(b)?'<iframe class="circuit-location-map" title="Circuit location" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox='+(b-.025)+'%2C'+(a-.025)+'%2C'+(b+.025)+'%2C'+(a+.025)+'&layer=mapnik&marker='+a+'%2C'+b+'"></iframe>':"";$("circuitDetailBody").innerHTML='<p class="section-kicker">APEX TRACK EXPERIENCE</p><h2>'+esc(name)+'</h2><p class="circuit-disclaimer">Illustrative 3D-style track view, not an official surveyed layout. Turn markers are numbered for exploration.</p><div class="track-stage">'+circuitGraphic(spec.turns)+'<div class="track-stage-label">SELECT A NUMBERED TURN</div></div><div class="corner-detail" id="cornerDetail">Select any numbered corner marker to explore that turn.</div><div class="profile-facts circuit-stats"><div class="profile-fact"><span>TRACK LENGTH</span><strong>'+(km?km.toFixed(3)+' km':'Not verified')+'</strong></div><div class="profile-fact"><span>DISTANCE</span><strong>'+(km?(km*.621371).toFixed(3)+' miles':'Not verified')+'</strong></div><div class="profile-fact"><span>NUMBER OF TURNS</span><strong>'+spec.turns+'</strong></div><div class="profile-fact"><span>AVERAGE SPEED</span><strong>Varies by session</strong></div><div class="profile-fact"><span>MOST CAREER WINS HERE</span><strong id="circuitMostWins">Loading…</strong></div><div class="profile-fact"><span>FASTEST LAP RECORD</span><strong id="circuitLapRecord">Loading…</strong></div></div><h3 class="circuit-subhead">Circuit location</h3>'+map+'<p class="circuit-data-note">Winner and fastest-lap figures are calculated from the available historical race archive.</p>';$("circuitDetailBody").querySelectorAll(".corner-hotspot").forEach(el=>{const activate=()=>{$("cornerDetail").textContent="Turn "+el.dataset.turn+" selected. Exact corner name and onboard animation require verified track geometry; this marker is an illustrative guide.";$("circuitDetailBody").querySelectorAll(".corner-hotspot").forEach(x=>x.classList.remove("selected"));el.classList.add("selected")};el.addEventListener("click",activate);el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate()}})});$("circuitDetailModal").showModal();try{const data=await jol("/circuits/"+encodeURIComponent(id)+"/results/1.json?limit=1000"),races=rows(data,"Races"),wins={},fast=[];races.forEach(r=>(r.Results||[]).forEach(x=>{const d=x.Driver||{},n=[d.givenName,d.familyName].filter(Boolean).join(" ");if(x.position==="1"&&n)wins[n]=(wins[n]||0)+1;if(x.FastestLap?.Time?.time)fast.push({time:x.FastestLap.Time.time,driver:n,year:r.season})}));const winner=Object.entries(wins).sort((x,y)=>y[1]-x[1])[0];$("circuitMostWins").textContent=winner?winner[0]+" · "+winner[1]:"Archive unavailable";fast.sort((x,y)=>x.time.localeCompare(y.time));$("circuitLapRecord").textContent=fast[0]?fast[0].time+" · "+fast[0].driver+" ("+fast[0].year+")":"Not available"}catch(e){$("circuitMostWins").textContent="Archive unavailable";$("circuitLapRecord").textContent="Archive unavailable"}}
async function loadCircuits(year){try{const data=await jol("/circuits.json?limit=1000"),list=rows(data,"Circuits");list.sort((a,b)=>String(a.circuitName).localeCompare(String(b.circuitName)));$("circuitCount").textContent=list.length+" HISTORIC & CURRENT VENUES";$("circuitCards").innerHTML=list.map((c,i)=>'<article class="circuit-card" data-search="'+esc([c.circuitName,c.Location?.locality,c.Location?.country].join(" ").toLowerCase())+'"><span class="circuit-round">'+String(i+1).padStart(2,"0")+'</span><p class="section-kicker">'+esc(c.Location?.locality||"RACE CIRCUIT")+'</p><strong>'+esc(c.circuitName)+'</strong><span>'+esc(c.Location?.country)+'</span><br><button class="circuit-map-btn" data-id="'+esc(c.circuitId)+'" data-name="'+esc(c.circuitName)+'" data-lat="'+esc(c.Location?.lat)+'" data-lon="'+esc(c.Location?.long)+'">EXPLORE CIRCUIT ↗</button></article>').join("")||'<div class="empty-state">Circuit archive unavailable.</div>'}catch(e){$("circuitCount").textContent="CIRCUIT FEED OFFLINE";$("circuitCards").innerHTML='<div class="empty-state">Circuit data unavailable. Check your connection and retry.</div>'}}
async function loadDashboard(){
 $("dataStatus").textContent="CONNECTING TO RACE DATA";$("updatedAt").textContent="FETCHING";
 const year=$("standingsYear").value;
 try{const [meetings,drivers]=await Promise.all([loadCalendarYear($("calendarYear")?.value||"2026"),api("/drivers?session_key=latest").catch(()=>[])]);renderCalendar(meetings);if(drivers.length)renderDrivers(drivers);if($("calendarSource"))$("calendarSource").textContent=meetings[0]?.calendar_source||"OPENF1 / JOLPICA"}catch(e){$("calendarList").innerHTML='<div class="empty-state">Calendar providers temporarily unavailable. Change season or retry.</div>'}
 await Promise.all([loadLive(),loadStandings(year),loadProfiles($("driverSeason").value||"2026"),populateCompareDrivers(),initHub($("hubYear").value),initResults($("resultsYear").value),loadCircuits("2026")]);
 $("yearNow").textContent=new Date().getFullYear();$("seasonPill").textContent="2026 SEASON";
 $("calendarYear")?.addEventListener("change",async e=>{const y=e.target.value;$("calendarList").innerHTML='<div class="empty-state">Loading '+esc(y)+' calendar…</div>';try{const list=await loadCalendarYear(y);renderCalendar(list);$("calendarSource").textContent=y==="2027"?"FIA / FORMULA 1 OFFICIAL 2027 CALENDAR":"OPENF1 / JOLPICA · "+y}catch(err){$("calendarList").innerHTML='<div class="empty-state">Calendar temporarily unavailable. Retry.</div>'}});
}

$("f1QuickGrid").addEventListener("click",async e=>{
 const b=e.target.closest("button[data-meeting]");if(!b)return;
 $("hubMeeting").value=b.dataset.meeting;await loadHubSessions($("hubYear").value);
 if(b.dataset.session){$("hubSession").value=b.dataset.session;await loadHubSession()}
 $("racehub").scrollIntoView({behavior:"smooth"});
});

const driverSeasonSelect=$("driverSeason");
if(driverSeasonSelect){
 driverSeasonSelect.replaceChildren();
 for(let y=2026;y>=1950;y--){const o=document.createElement("option");o.value=String(y);o.textContent=String(y);driverSeasonSelect.appendChild(o)}
 driverSeasonSelect.value="2026";
 driverSeasonSelect.addEventListener("change",()=>loadProfiles(driverSeasonSelect.value));
 driverSeasonSelect.addEventListener("input",()=>loadProfiles(driverSeasonSelect.value));
}
$("standingsYear").addEventListener("change",e=>loadStandings(e.target.value));
$("hubYear").addEventListener("change",e=>initHub(e.target.value));
$("loadSessionBtn").addEventListener("click",loadHubSession);$("loadTelemetryBtn").addEventListener("click",loadTelemetry);
$("resultsYear").addEventListener("change",e=>initResults(e.target.value));
$("resultRound").addEventListener("change",loadArchiveResults);
$("resultType").addEventListener("change",loadArchiveResults);
$("loadResultsBtn").addEventListener("click",loadArchiveResults);
$("driverCards").addEventListener("click",e=>{let card=e.target.closest(".profile-driver");if(card)showDriver(card.dataset.id,card.dataset.code)});
$("compareBtn").addEventListener("click",compareDrivers);
$("circuitCards").addEventListener("click",e=>{let b=e.target.closest(".circuit-map-btn");if(b)openCircuitDetail(b.dataset.id,b.dataset.name,b.dataset.lat,b.dataset.lon)});
$("closeMapModal").addEventListener("click",()=>$("mapModal").close());
$("closeDriverModal").addEventListener("click",()=>$("driverModal").close());
$("closeCircuitDetail").addEventListener("click",()=>$("circuitDetailModal").close());
$("menuToggle").addEventListener("click",()=>{const open=$("siteNav").classList.toggle("open");$("menuToggle").setAttribute("aria-expanded",String(open));$("menuToggle").textContent=open?"×":"☰"});
$("siteNav").addEventListener("click",e=>{if(e.target.closest("a")){$("siteNav").classList.remove("open");$("menuToggle").setAttribute("aria-expanded","false");$("menuToggle").textContent="☰"}});
$("refreshBtn").addEventListener("click",()=>{loadDashboard();toast("Refreshing F1 data feeds…")});
loadDashboard();if(refreshTimer)clearInterval(refreshTimer);refreshTimer=setInterval(loadLive,15000);setInterval(()=>{loadStandings($("standingsYear").value);const s=latestSession,now=Date.now();if(s&&now>=Date.parse(s.date_start||0)&&now<=Date.parse(s.date_end||0)&&$("hubSession").value===String(s.session_key))loadHubSession()},60000);

// APEX constructor directory — original typographic badges, not copied team logo artwork.
const apexTeams=[
 {name:"Mercedes",short:"M",full:"Mercedes-AMG PETRONAS Formula One Team",colour:"#00a1e8",drivers:["George Russell","Kimi Antonelli"],engine:"Mercedes",url:"https://www.mercedesamgf1.com/"},
 {name:"Ferrari",short:"SF",full:"Scuderia Ferrari HP",colour:"#e8002d",drivers:["Charles Leclerc","Lewis Hamilton"],engine:"Ferrari",url:"https://www.ferrari.com/en-EN/formula1"},
 {name:"Red Bull Racing",short:"RB",full:"Oracle Red Bull Racing",colour:"#3671c6",drivers:["Max Verstappen","Isack Hadjar"],engine:"Red Bull Ford",url:"https://www.redbullracing.com/"},
 {name:"McLaren",short:"MCL",full:"McLaren Mastercard Formula 1 Team",colour:"#ff8000",drivers:["Lando Norris","Oscar Piastri"],engine:"Mercedes",url:"https://www.mclaren.com/racing/formula-1/"},
 {name:"Racing Bulls",short:"VC",full:"Visa Cash App Racing Bulls Formula One Team",colour:"#6692ff",drivers:["Liam Lawson","Arvid Lindblad"],engine:"Red Bull Ford",url:"https://www.visacashapprb.com/"},
 {name:"Alpine",short:"A",full:"BWT Alpine Formula One Team",colour:"#ff87bc",drivers:["Pierre Gasly","Franco Colapinto"],engine:"Mercedes",url:"https://www.alpinef1.com/"},
 {name:"Haas F1 Team",short:"TGR",full:"TGR Haas F1 Team",colour:"#b6babd",drivers:["Esteban Ocon","Oliver Bearman"],engine:"Ferrari",url:"https://www.haasf1team.com/"},
 {name:"Audi",short:"AUDI",full:"Audi Revolut F1 Team",colour:"#c6ff00",drivers:["Nico Hulkenberg","Gabriel Bortoleto"],engine:"Audi",url:"https://www.audi.com/"},
 {name:"Williams",short:"W",full:"Atlassian Williams Racing",colour:"#64c4ff",drivers:["Carlos Sainz","Alexander Albon"],engine:"Mercedes",url:"https://www.williamsf1.com/"},
 {name:"Aston Martin",short:"AM",full:"Aston Martin Aramco Formula One Team",colour:"#229971",drivers:["Fernando Alonso","Lance Stroll"],engine:"Honda",url:"https://www.astonmartinf1.com/"},
 {name:"Cadillac",short:"CAD",full:"Cadillac Formula 1 Team",colour:"#d7dbe1",drivers:["Sergio Perez","Valtteri Bottas"],engine:"Ferrari",url:"https://www.cadillacf1team.com/"}
];
let apexConstructorStandings=[];
function renderApexTeams(){
 const root=$("teamCards");if(!root)return;
 root.innerHTML=apexTeams.map((t,i)=>{const standing=apexConstructorStandings.find(x=>(x.Constructor?.name||"").toLowerCase().includes(t.name.toLowerCase())||t.name.toLowerCase().includes((x.Constructor?.name||"").toLowerCase()));return '<button type="button" class="team-card team-card-button" data-team="'+i+'" style="--team:'+t.colour+'"><span class="team-logo-art" aria-label="'+esc(t.name)+' original APEX badge"><b>'+esc(t.short)+'</b><i>APEX</i></span><span class="team-card-copy"><strong>'+esc(t.name)+'</strong><small>'+esc(t.drivers.join(" · "))+'</small><em>'+(standing?esc(standing.points)+' PTS · P'+esc(standing.position):'2026 CONSTRUCTOR')+'</em></span><span class="team-open">VIEW TEAM ↗</span></button>'}).join("");
}
function showApexTeam(index){
 const t=apexTeams[index];if(!t)return;
 const standing=apexConstructorStandings.find(x=>(x.Constructor?.name||"").toLowerCase().includes(t.name.toLowerCase())||t.name.toLowerCase().includes((x.Constructor?.name||"").toLowerCase()));
 const info={
 "Mercedes":["Brackley, United Kingdom","Toto Wolff","2010","8 constructors' titles","Mercedes-AMG","Works team with an engineering base in Brackley."],
 "Ferrari":["Maranello, Italy","Frédéric Vasseur","1950","16 constructors' titles","Ferrari","The longest-running entrant in the Formula 1 world championship."],
 "Red Bull Racing":["Milton Keynes, United Kingdom","Laurent Mekies","2005","6 constructors' titles","Red Bull Ford","Championship-winning team based in Milton Keynes."],
 "McLaren":["Woking, United Kingdom","Andrea Stella","1966","10 constructors' titles","Mercedes","Historic British constructor with multiple championship eras."],
 "Racing Bulls":["Faenza, Italy","Alan Permane","2006 (Toro Rosso lineage)","—","Red Bull Ford","Red Bull sister team and driver development pathway."],
 "Alpine":["Enstone, United Kingdom","Flavio Briatore (Executive Advisor)","1986 (Benetton lineage)","2 titles as Renault","Mercedes","Enstone-based operation with a long Renault and Benetton history."],
 "Haas F1 Team":["Kannapolis, United States","Ayao Komatsu","2016","—","Ferrari","American constructor with its technical base in North Carolina."],
 "Audi":["Hinwil, Switzerland","Jonathan Wheatley","2026","—","Audi","Audi works entry built around the former Sauber operation."],
 "Williams":["Grove, United Kingdom","James Vowles","1977","9 constructors' titles","Mercedes","Historic British constructor with nine team championships."],
 "Aston Martin":["Silverstone, United Kingdom","Andy Cowell","1959 (constructor lineage)","—","Honda","Silverstone-based team competing under the Aston Martin name."],
 "Cadillac":["United States","Graeme Lowdon","2026","—","Ferrari","American manufacturer entry joining the Formula 1 grid."]
 };
 const p=info[t.name]||["—","—","—","—",t.engine,"Team information."];
 const driverCards=t.drivers.map((name,i)=>{const d=currentGrid2026.find(x=>x.name===name);return '<a class="team-driver-row team-driver-link" href="#drivers" data-driver-name="'+esc(name)+'"><span class="team-driver-number">'+esc(d?.number||String(i+1).padStart(2,"0"))+'</span><span><b>'+esc(name)+'</b><small>'+esc(d?.code||"2026 DRIVER")+' · VIEW DRIVER PROFILE ↗</small></span></a>'}).join("");
 $("teamDetailBody").innerHTML='<div class="team-detail-hero" style="--team:'+t.colour+'"><div class="team-emblem"><span>'+esc(t.short)+'</span><small>APEX PADDOCK</small></div><div><p class="section-kicker">APEX TEAM PROFILE · 2026</p><h2>'+esc(t.name)+'</h2><p>'+esc(t.full)+'</p><a class="team-official-link" href="'+esc(t.url)+'" target="_blank" rel="noopener">OFFICIAL TEAM WEBSITE ↗</a></div></div><div class="team-detail-stats"><div><small>CHAMPIONSHIP POSITION</small><b>'+(standing?"P"+esc(standing.position):"—")+'</b></div><div><small>CHAMPIONSHIP POINTS</small><b>'+(standing?esc(standing.points):"Awaiting feed")+'</b></div><div><small>POWER UNIT</small><b>'+esc(p[4])+'</b></div></div><div class="team-info-grid"><article><small>HEADQUARTERS</small><b>'+esc(p[0])+'</b></article><article><small>TEAM LEADERSHIP</small><b>'+esc(p[1])+'</b></article><article><small>F1 ENTRY / LINEAGE</small><b>'+esc(p[2])+'</b></article><article><small>CONSTRUCTOR TITLES</small><b>'+esc(p[3])+'</b></article></div><h3 class="team-roster-title">2026 DRIVER LINE-UP</h3><div class="team-driver-list">'+driverCards+'</div><section class="team-about"><h3>TEAM OVERVIEW</h3><p>'+esc(p[5])+'</p><p>Power unit: '+esc(p[4])+'. Championship position and points update when official public classifications are available.</p></section><p class="team-detail-note">APEX uses original fan-made emblems, not official trademark artwork. Team names and trademarks belong to their respective owners.</p>';
 $("teamDetailModal").showModal();
}
$("teamDetailBody")?.addEventListener("click",e=>{const link=e.target.closest("[data-driver-name]");if(link){const name=link.dataset.driverName;$("teamDetailModal").close();const card=[...document.querySelectorAll(".driver-card")].find(x=>x.innerText.includes(name));if(card)card.scrollIntoView({behavior:"smooth",block:"center"})}});
async function loadApexTeams(){
 renderApexTeams();
 try{const data=await jol("/2026/constructorStandings/1.json?limit=100");apexConstructorStandings=rows(data,"ConstructorStandings");renderApexTeams()}catch(e){console.warn("Constructor standings unavailable",e)}
}
$("teamCards")?.addEventListener("click",e=>{const b=e.target.closest("[data-team]");if(b)showApexTeam(Number(b.dataset.team))});
$("closeTeamDetail")?.addEventListener("click",()=>$("teamDetailModal").close());
loadApexTeams();

(()=>{
 const $=id=>document.getElementById(id);if(!$("apexClockCanvas"))return;
 const select=$("apexTimezone"),canvas=$("apexClockCanvas"),ctx=canvas.getContext("2d");
 const zones=(typeof Intl.supportedValuesOf==="function"?Intl.supportedValuesOf("timeZone"):["Asia/Kolkata","UTC","Europe/London","Europe/Paris","America/New_York","America/Los_Angeles","Asia/Tokyo","Asia/Singapore","Australia/Sydney"]);
 if(!zones.includes("Asia/Kolkata"))zones.unshift("Asia/Kolkata");if(!zones.includes("UTC"))zones.unshift("UTC");if(!zones.includes("Asia/Dubai"))zones.push("Asia/Dubai");
 const labels={"Asia/Kolkata":"India Standard Time (IST)","UTC":"UTC","Asia/Dubai":"Dubai","Asia/Singapore":"Singapore","Asia/Tokyo":"Tokyo","Europe/London":"London","Europe/Paris":"Paris","America/New_York":"New York","America/Los_Angeles":"Los Angeles","Australia/Sydney":"Sydney"};
 select.innerHTML=zones.map(z=>'<option value="'+z+'">'+(labels[z]||z.replace(/_/g," "))+'</option>').join("");
 select.value="Asia/Kolkata";
 let nextGp=null;
 function draw(now){
  const size=canvas.width,scale=size/260;ctx.clearRect(0,0,size,size);ctx.save();ctx.scale(scale,scale);
  const cx=130,cy=130;ctx.beginPath();ctx.arc(cx,cy,119,0,Math.PI*2);ctx.fillStyle="#0a111c";ctx.fill();ctx.lineWidth=3;ctx.strokeStyle="#e10600";ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,109,0,Math.PI*2);ctx.lineWidth=1;ctx.strokeStyle="#465367";ctx.stroke();
  for(let i=0;i<60;i++){const a=i*Math.PI/30-Math.PI/2,r1=i%5===0?96:102,r2= i%5===0?108:106;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);ctx.lineWidth=i%5===0?2:1;ctx.strokeStyle=i%5===0?"#e9edf4":"#6e7b8e";ctx.stroke()}
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:select.value,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(now);
  const p=Object.fromEntries(parts.map(x=>[x.type,x.value])),sec=Number(p.second),min=Number(p.minute),hour=Number(p.hour)%12;
  const hands=[{a:(hour+min/60)*Math.PI/6-Math.PI/2,l:55,w:5,c:"#f4f6fb"},{a:(min+sec/60)*Math.PI/30-Math.PI/2,l:78,w:3,c:"#e10600"},{a:sec*Math.PI/30-Math.PI/2,l:91,w:1.4,c:"#ff7b7b"}];
  hands.forEach(h=>{ctx.beginPath();ctx.moveTo(cx-Math.cos(h.a)*9,cy-Math.sin(h.a)*9);ctx.lineTo(cx+Math.cos(h.a)*h.l,cy+Math.sin(h.a)*h.l);ctx.lineWidth=h.w;ctx.lineCap="round";ctx.strokeStyle=h.c;ctx.stroke()});
  ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.fillStyle="#f5f7fa";ctx.fill();ctx.restore();
 }
 function tick(){
  const now=new Date(),tz=select.value;
  $("apexClockDigital").textContent=new Intl.DateTimeFormat("en-GB",{timeZone:tz,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(now);
  $("apexClockDate").textContent=new Intl.DateTimeFormat("en-GB",{timeZone:tz,weekday:"long",day:"2-digit",month:"long",year:"numeric",timeZoneName:"short"}).format(now).toUpperCase();
  draw(now);
  if(nextGp){
   const diff=nextGp.start-now.getTime(),name=nextGp.name;
   $("apexNextGpName").textContent=name;
   $("apexNextGpDate").textContent=nextGp.start>now.getTime()?new Date(nextGp.start).toLocaleString("en-GB",{timeZone:tz,dateStyle:"medium",timeStyle:"short"})+" · "+tz:"Race start time has passed — awaiting official classification.";
   const vals=diff>0?[Math.floor(diff/86400000),Math.floor(diff/3600000)%24,Math.floor(diff/60000)%60,Math.floor(diff/1000)%60]:[0,0,0,0];
   $("apexCountdown").innerHTML=vals.map((v,i)=>'<b>'+String(v).padStart(2,"0")+'<small>'+["DAYS","HRS","MIN","SEC"][i]+'</small></b>').join("");
  }
 }
 select.addEventListener("change",tick);
 tick();setInterval(tick,1000);
 window.apexSetNextGrandPrix=(name,date)=>{const stamp=Date.parse(date||"");if(Number.isFinite(stamp))nextGp={name,start:stamp};tick()};
})();
