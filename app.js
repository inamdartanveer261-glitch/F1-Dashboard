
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
function renderDrivers(list,positions=[]){
 activeDrivers=list||[];
 let pos=new Map(positions.map(x=>[x.driver_number,x.position]));
 let sorted=[...list].sort((a,b)=>(pos.get(a.driver_number)||999)-(pos.get(b.driver_number)||999));
 $("leaderboard").innerHTML=sorted.map(d=>'<tr><td>'+(pos.get(d.driver_number)||"—")+'</td><td><div class="driver-cell"><i class="team-stripe" style="--team:'+col(d.team_colour||palette[d.team_name])+'"></i>'+esc(d.name_acronym||"DRV")+'<span class="driver-code">'+esc(d.full_name)+'</span></div></td><td class="team-cell">'+esc(d.team_name)+'</td><td>'+esc(d.driver_number)+'</td><td>'+esc(d.country_code)+'</td></tr>').join("")||'<tr><td colspan="5" class="empty-state">No driver data for this session.</td></tr>';
 // Driver profile cards are rendered by loadProfiles and are kept separate from live timing refreshes.
 $("teamCards").innerHTML=[...new Set(list.map(d=>d.team_name).filter(Boolean))].sort().map(t=>'<article class="team-card" style="--team:'+col(palette[t])+'"><i class="team-color"></i><div><strong>'+esc(t)+'</strong><span>2026 CONSTRUCTOR</span></div></article>').join("");
}
function renderCalendar(list){
 let sorted=[...list].sort((a,b)=>new Date(a.date_start||0)-new Date(b.date_start||0));
 $("calendarList").innerHTML=sorted.map((r,i)=>'<div class="calendar-row"><span class="calendar-round">'+String(i+1).padStart(2,"0")+'</span><strong class="calendar-event">'+esc(r.meeting_name||"Grand Prix")+'</strong><span class="calendar-country">'+esc(r.location||r.country_name||"")+'</span><span class="calendar-date">'+dateFmt(r.date_start)+'</span></div>').join("")||'<div class="empty-state">No calendar events returned.</div>';
 let now=Date.now(),next=sorted.find(r=>new Date(r.date_end||r.date_start).getTime()>=now)||sorted[sorted.length-1];
 if(next){$("nextRaceName").textContent=next.meeting_name||"Grand Prix";$("nextRaceLocation").textContent=[next.location,next.country_name].filter(Boolean).join(" · ");$("nextRaceDate").textContent=dateFmt(next.date_start);$("nextRound").textContent="ROUND "+String(sorted.indexOf(next)+1).padStart(2,"0")}
}
function paintDriverStandings(a){$("driverStandings").innerHTML=a.map(r=>{let d=r.Driver||{},c=r.Constructors?.[0]||{};return '<tr><td>'+esc(r.position)+'</td><td><div class="driver-cell"><i class="team-stripe" style="--team:'+col(palette[c.name])+'"></i>'+esc((d.givenName||"")+" "+(d.familyName||""))+'<span class="driver-code">'+esc(d.code)+'</span></div></td><td class="team-cell">'+esc(c.name)+'</td><td><strong>'+esc(r.points)+'</strong></td></tr>'}).join("")||'<tr><td colspan="4" class="empty-state">Standings unavailable.</td></tr>'}
function paintTeamStandings(a){$("teamStandings").innerHTML=a.map(r=>'<tr><td>'+esc(r.position)+'</td><td><div class="driver-cell"><i class="team-stripe" style="--team:'+col(palette[r.Constructor?.name])+'"></i>'+esc(r.Constructor?.name)+'</div></td><td><strong>'+esc(r.points)+'</strong></td></tr>').join("")||'<tr><td colspan="3" class="empty-state">Standings unavailable.</td></tr>'}
async function loadStandings(year){
 $("driverStandingsSource").textContent="FETCHING";$("teamStandingsSource").textContent="FETCHING";
 try{let [d,t]=await Promise.all([jol("/"+year+"/driverStandings/1.json?limit=100"),jol("/"+year+"/constructorStandings/1.json?limit=100")]);paintDriverStandings(rows(d,"DriverStandings"));paintTeamStandings(rows(t,"ConstructorStandings"));$("driverStandingsSource").textContent="JOLPICA · "+year;$("teamStandingsSource").textContent="JOLPICA · "+year}
 catch(e){$("driverStandingsSource").textContent="SOURCE OFFLINE";$("teamStandingsSource").textContent="SOURCE OFFLINE"}
}
async function loadLive(){
 try{
  let ss=await api("/sessions?session_key=latest");latestSession=ss[0]||null;
  let now=Date.now(),start=Date.parse(latestSession?.date_start||0),end=Date.parse(latestSession?.date_end||0);
  let [drivers,positions]=await Promise.all([api("/drivers?session_key=latest"),api("/position?session_key=latest").catch(()=>[])]);
  let pos=latestBy(positions,"driver_number");
  let live=!!latestSession&&now>=start&&now<=end&&pos.length>0;
  $("statSession").textContent=latestSession?.session_name||"NO SESSION";$("statMeeting").textContent=latestSession?.meeting_name||"Waiting for session";$("statCircuit").textContent=latestSession?.circuit_short_name||latestSession?.location||"—";$("statStatus").textContent=live?"LIVE":(latestSession&&end<now?"COMPLETED":"SCHEDULED");
  $("timingTag").classList.toggle("live-now",live);$("timingTag").innerHTML="<i></i> "+(live?"LIVE TIMING":"LATEST TIMING");
  renderDrivers(drivers,pos.sort((a,b)=>a.position-b.position));
  $("leaderboardFoot").textContent=live?"Live position feed. Refreshes every 15 seconds.":(pos.length?"Latest available session order. No live session is currently streaming.":"No public position feed available for this session.");
  $("dataStatus").textContent=live?"LIVE SESSION DATA":(drivers.length?"OPENF1 · LATEST SESSION":"WAITING FOR TIMING FEED");
  $("updatedAt").textContent="UPDATED "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});
 }catch(e){$("dataStatus").textContent="TIMING FEED UNAVAILABLE";$("updatedAt").textContent="CHECK DATA SOURCE";$("leaderboardFoot").textContent="Live timing is not available from the public feed right now."}
}
async function loadProfiles(year){
 try{
  let [drivers,open]=await Promise.all([jol("/"+year+"/drivers.json?limit=100"),api("/drivers?session_key=latest").catch(()=>[])]);
  let openByCode=new Map(open.map(d=>[d.name_acronym,d]));
  let arr=rows(drivers,"Drivers");
  $("driverCards").innerHTML=arr.map(d=>{let od=openByCode.get(d.code)||{},team=od.team_name||"Driver profile",photo=od.headshot_url||"";return '<article class="driver-card profile-driver" data-id="'+esc(d.driverId)+'" data-code="'+esc(d.code)+'" style="--team:'+col(od.team_colour||palette[team])+'">'+(photo?'<img class="driver-photo" loading="lazy" src="'+esc(photo)+'" alt="Portrait of '+esc(d.givenName+" "+d.familyName)+'" onerror="this.remove()">':'<div class="driver-photo-fallback">'+esc(d.code||"F1")+'</div>')+'<i class="team-stripe"></i><span class="driver-no">#'+esc(od.driver_number||d.permanentNumber||"—")+'</span><h3>'+esc(d.familyName)+'</h3><p>'+esc(d.givenName)+' · '+esc(team)+'</p><span class="profile-hint">BIO · CAREER · NATIONALITY ↗</span></article>'}).join("")||'<div class="empty-state card-empty">Driver archive unavailable.</div>';
 }catch(e){$("driverCards").innerHTML='<div class="empty-state card-empty">Driver profiles could not load.</div>'}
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
  let meetings=await api("/meetings?year="+year);
  $("hubMeeting").innerHTML=meetings.map(m=>'<option value="'+m.meeting_key+'">'+esc(m.meeting_name+" · "+m.location)+'</option>').join("")||'<option value="">No events found</option>';
  $("hubMeeting").onchange=()=>loadHubSessions(year);
  await loadHubSessions(year);
 }catch(e){$("hubMeeting").innerHTML='<option value="">Event feed unavailable</option>'}
}
async function loadHubSessions(year){
 let key=$("hubMeeting").value;if(!key)return;
 try{
  let sessions=await api("/sessions?meeting_key="+key);
  $("hubSession").innerHTML=sessions.map(s=>'<option value="'+s.session_key+'">'+esc(s.session_name+" · "+dateFmt(s.date_start))+'</option>').join("");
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
  $("sessionSource").textContent="OPENF1 · SESSION "+key;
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
async function initResults(year){
 try{
  let data=await jol("/"+year+"/races.json?limit=100"),races=rows(data,"Races");
  $("resultRound").innerHTML=races.map(r=>'<option value="'+r.round+'">ROUND '+r.round+" · "+esc(r.raceName)+'</option>').join("")||'<option value="">No races found</option>';
 }catch(e){$("resultRound").innerHTML='<option value="">Schedule unavailable</option>'}
}
async function loadArchiveResults(){
 let y=$("resultsYear").value,round=$("resultRound").value,type=$("resultType").value;if(!round)return;
 $("archiveResults").innerHTML='<tr><td colspan="5" class="empty-state">Loading official classification…</td></tr>';
 try{
  let path="/"+y+"/"+round+"/"+type+".json?limit=100",data=await jol(path),key=type==="qualifying"?"QualifyingResults":type==="sprint"?"SprintResults":"Results";
  let races=rows(data,"Races"),list=races[0]?.[key]||[];
  $("archiveResults").innerHTML=list.map(r=>'<tr><td>'+esc(r.position)+'</td><td><div class="driver-cell">'+esc(r.Driver?.givenName+" "+r.Driver?.familyName)+'</div></td><td class="team-cell">'+esc(r.Constructor?.name)+'</td><td>'+esc(r.Time?.time||r.status||r.Q3||r.Q2||r.Q1||"—")+'</td><td><strong>'+esc(r.points)+'</strong></td></tr>').join("")||'<tr><td colspan="5" class="empty-state">No classification is available for this round/session.</td></tr>';
 }catch(e){$("archiveResults").innerHTML='<tr><td colspan="5" class="empty-state">Results feed unavailable for this selection.</td></tr>'}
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
function openCircuitMap(name,lat,lon){
 const a=Number(lat),b=Number(lon);
 if(!Number.isFinite(a)||!Number.isFinite(b)){toast("Circuit coordinates unavailable.");return}
 const pad=.025;
 $("mapTitle").textContent=name+" · CIRCUIT LOCATION";
 $("circuitMap").src="https://www.openstreetmap.org/export/embed.html?bbox="+(b-pad)+"%2C"+(a-pad)+"%2C"+(b+pad)+"%2C"+(a+pad)+"&layer=mapnik&marker="+a+"%2C"+b;
 $("mapModal").showModal();
}

async function loadCircuits(year){
 try{
  let data=await jol("/"+year+"/circuits.json?limit=100"),list=rows(data,"Circuits");
  $("circuitCards").innerHTML=list.map((c,i)=>'<article class="circuit-card"><span class="circuit-round">'+String(i+1).padStart(2,"0")+'</span><p class="section-kicker">'+esc(c.Location?.locality||"RACE CIRCUIT")+'</p><strong>'+esc(c.circuitName)+'</strong><span>'+esc(c.Location?.country)+' · '+esc(c.Location?.lat)+', '+esc(c.Location?.long)+'</span><br><button class="circuit-map-btn" data-name="'+esc(c.circuitName)+'" data-lat="'+esc(c.Location?.lat)+'" data-lon="'+esc(c.Location?.long)+'">VIEW MAP ↗</button></article>').join("")||'<div class="empty-state">Circuit archive unavailable.</div>';
 }catch(e){$("circuitCards").innerHTML='<div class="empty-state">Circuit data unavailable.</div>'}
}
async function loadDashboard(){
 $("dataStatus").textContent="CONNECTING TO RACE DATA";$("updatedAt").textContent="FETCHING";
 let year=$("standingsYear").value;
 try{let [meetings,drivers]=await Promise.all([api("/meetings?year=2026"),api("/drivers?session_key=latest")]);renderCalendar(meetings);if(drivers.length)renderDrivers(drivers)}catch(e){$("calendarList").innerHTML='<div class="empty-state">Calendar API temporarily unavailable.</div>'}
 await Promise.all([loadLive(),loadStandings(year),loadProfiles("2026"),populateCompareDrivers(),initHub($("hubYear").value),initResults($("resultsYear").value),loadCircuits("2026")]);
 $("yearNow").textContent=new Date().getFullYear();$("seasonPill").textContent="2026 SEASON";
}
$("standingsYear").addEventListener("change",e=>loadStandings(e.target.value));
$("hubYear").addEventListener("change",e=>initHub(e.target.value));
$("loadSessionBtn").addEventListener("click",loadHubSession);
$("resultsYear").addEventListener("change",async e=>{await initResults(e.target.value);loadCircuits(e.target.value)});
$("loadResultsBtn").addEventListener("click",loadArchiveResults);
$("driverCards").addEventListener("click",e=>{let card=e.target.closest(".profile-driver");if(card)showDriver(card.dataset.id,card.dataset.code)});
$("compareBtn").addEventListener("click",compareDrivers);
$("circuitCards").addEventListener("click",e=>{let b=e.target.closest(".circuit-map-btn");if(b)openCircuitMap(b.dataset.name,b.dataset.lat,b.dataset.lon)});
$("closeMapModal").addEventListener("click",()=>$("mapModal").close());
$("closeDriverModal").addEventListener("click",()=>$("driverModal").close());
$("menuToggle").addEventListener("click",()=>{const open=$("siteNav").classList.toggle("open");$("menuToggle").setAttribute("aria-expanded",String(open));$("menuToggle").textContent=open?"×":"☰"});
$("siteNav").addEventListener("click",e=>{if(e.target.closest("a")){$("siteNav").classList.remove("open");$("menuToggle").setAttribute("aria-expanded","false");$("menuToggle").textContent="☰"}});
$("refreshBtn").addEventListener("click",()=>{loadDashboard();toast("Refreshing F1 data feeds…")});
loadDashboard();if(refreshTimer)clearInterval(refreshTimer);refreshTimer=setInterval(loadLive,15000);
