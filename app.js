const API = "https://api.openf1.org/v1";
const $ = (id) => document.getElementById(id);
const fallbackDrivers = [
  {driver_number:1,full_name:"Max Verstappen",name_acronym:"VER",team_name:"Red Bull Racing",team_colour:"3671C6",country_code:"NED"},
  {driver_number:4,full_name:"Lando Norris",name_acronym:"NOR",team_name:"McLaren",team_colour:"FF8000",country_code:"GBR"},
  {driver_number:16,full_name:"Charles Leclerc",name_acronym:"LEC",team_name:"Ferrari",team_colour:"E8002D",country_code:"MON"},
  {driver_number:44,full_name:"Lewis Hamilton",name_acronym:"HAM",team_name:"Ferrari",team_colour:"E8002D",country_code:"GBR"},
  {driver_number:63,full_name:"George Russell",name_acronym:"RUS",team_name:"Mercedes",team_colour:"27F4D2",country_code:"GBR"},
  {driver_number:12,full_name:"Andrea Kimi Antonelli",name_acronym:"ANT",team_name:"Mercedes",team_colour:"27F4D2",country_code:"ITA"},
  {driver_number:81,full_name:"Oscar Piastri",name_acronym:"PIA",team_name:"McLaren",team_colour:"FF8000",country_code:"AUS"},
  {driver_number:14,full_name:"Fernando Alonso",name_acronym:"ALO",team_name:"Aston Martin",team_colour:"229971",country_code:"ESP"}
];
const fallbackRaces = [
  {meeting_name:"Australian Grand Prix",location:"Melbourne",country_name:"Australia",date_start:"2026-03-08"},
  {meeting_name:"Chinese Grand Prix",location:"Shanghai",country_name:"China",date_start:"2026-03-15"},
  {meeting_name:"Japanese Grand Prix",location:"Suzuka",country_name:"Japan",date_start:"2026-03-29"},
  {meeting_name:"Bahrain Grand Prix",location:"Sakhir",country_name:"Bahrain",date_start:"2026-04-12"},
  {meeting_name:"Saudi Arabian Grand Prix",location:"Jeddah",country_name:"Saudi Arabia",date_start:"2026-04-19"}
];
const teamPalette = {"Red Bull Racing":"3671C6","McLaren":"FF8000","Ferrari":"E8002D","Mercedes":"27F4D2","Aston Martin":"229971","Alpine":"FF87BC","Williams":"64C4FF","RB":"6692FF","Haas F1 Team":"B6BABD","Kick Sauber":"52E252"};
function esc(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function color(value){return "#"+String(value||"ed1c24").replace("#","");}
function fmtDate(value){if(!value)return "DATE TBA";const d=new Date(value);return Number.isNaN(d.getTime())?"DATE TBA":d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"}).toUpperCase();}
async function get(path){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8500);try{const response=await fetch(API+path,{signal:controller.signal,headers:{Accept:"application/json"}});if(!response.ok)throw new Error("API "+response.status);return await response.json();}finally{clearTimeout(timer);}}
function renderDrivers(drivers,positions=[]){
  const positionMap=new Map(positions.map(p=>[p.driver_number,p.position]));
  const sorted=[...drivers].sort((a,b)=>(positionMap.get(a.driver_number)||999)-(positionMap.get(b.driver_number)||999));
  $("leaderboard").innerHTML=sorted.slice(0,10).map((d,i)=>{const team=d.team_name||"—";const c=color(d.team_colour||teamPalette[team]);return `<tr><td>${positionMap.get(d.driver_number)||i+1}</td><td><div class="driver-cell"><i class="team-stripe" style="--team:${c}"></i>${esc(d.name_acronym||d.full_name||"DRV")}<span class="driver-code">${esc(d.full_name||"")}</span></div></td><td class="team-cell">${esc(team)}</td><td>${esc(d.driver_number)}</td><td>${esc(d.country_code||"—")}</td></tr>`;}).join("")||'<tr><td colspan="5" class="empty-state">No driver data available.</td></tr>';
  $("driverCards").innerHTML=drivers.map(d=>{const team=d.team_name||"Formula One";const c=color(d.team_colour||teamPalette[team]);const name=(d.full_name||"Driver").split(" ");return `<article class="driver-card" data-number="${esc(d.driver_number)}" style="--team:${c}"><i class="team-stripe" style="--team:${c}"></i><span class="driver-no">#${esc(d.driver_number)}</span><h3>${esc(name.slice(-1)[0])}</h3><p>${esc(name.slice(0,-1).join(" "))} · ${esc(d.name_acronym||"F1")}</p></article>`;}).join("");
  const teams=[...new Set(drivers.map(d=>d.team_name).filter(Boolean))].sort();
  $("teamCards").innerHTML=teams.map(t=>`<article class="team-card" style="--team:${color(teamPalette[t])}"><i class="team-color"></i><div><strong>${esc(t)}</strong><span>CONSTRUCTOR</span></div></article>`).join("")||'<div class="empty-state">Team information unavailable.</div>';
}
function renderCalendar(races){
  const sorted=[...races].sort((a,b)=>new Date(a.date_start||a.date||0)-new Date(b.date_start||b.date||0));
  $("calendarList").innerHTML=sorted.slice(0,24).map((r,i)=>{const name=r.meeting_name||r.name||"Grand Prix";return `<div class="calendar-row"><span class="calendar-round">${String(i+1).padStart(2,"0")}</span><strong class="calendar-event">${esc(name)}</strong><span class="calendar-country">${esc(r.location||r.country_name||"")}</span><span class="calendar-date">${fmtDate(r.date_start||r.date)}</span></div>`;}).join("")||'<div class="empty-state">No calendar data available.</div>';
  const next=sorted.find(r=>new Date(r.date_start||r.date||0)>=new Date())||sorted[0];
  if(next){$("nextRaceName").textContent=next.meeting_name||next.name||"Grand Prix";$("nextRaceLocation").textContent=[next.location,next.country_name].filter(Boolean).join(" · ")||"Formula One World Championship";$("nextRaceDate").textContent=fmtDate(next.date_start||next.date);$("nextRound").textContent="ROUND "+String(sorted.indexOf(next)+1).padStart(2,"0");}
}
async function loadDashboard(){
  $("dataStatus").textContent="CONNECTING TO OPENF1";$("updatedAt").textContent="FETCHING DATA";
  let drivers=fallbackDrivers,races=fallbackRaces,positions=[],sessions=[];
  const results=await Promise.allSettled([
    get("/drivers?session_key=latest"),
    get("/meetings?year=2026"),
    get("/sessions?session_key=latest"),
    get("/position?session_key=latest")
  ]);
  if(results[0].status==="fulfilled"&&results[0].value.length)drivers=results[0].value;
  if(results[1].status==="fulfilled"&&results[1].value.length)races=results[1].value;
  if(results[2].status==="fulfilled"&&results[2].value.length)sessions=results[2].value;
  if(results[3].status==="fulfilled"&&results[3].value.length){
    const latestByDriver=new Map();for(const p of results[3].value){const old=latestByDriver.get(p.driver_number);if(!old||new Date(p.date)>new Date(old.date))latestByDriver.set(p.driver_number,p);}
    positions=[...latestByDriver.values()].sort((a,b)=>a.position-b.position);
  }
  renderDrivers(drivers,positions);renderCalendar(races);
  const session=sessions[0];
  if(session){$("statSession").textContent=session.session_name||"SESSION";$("statMeeting").textContent=session.meeting_name||"Latest available event";$("statCircuit").textContent=session.circuit_short_name||session.location||"—";$("statStatus").textContent=session.date_end&&new Date(session.date_end)<new Date()?"COMPLETED":"SCHEDULED";}
  else{$("statSession").textContent="F1 SEASON";$("statMeeting").textContent="Season overview";$("statCircuit").textContent="GLOBAL";$("statStatus").textContent="STANDBY";}
  const live=results.some(r=>r.status==="fulfilled"&&r.value.length);
  $("dataStatus").textContent=live?"OPENF1 DATA CONNECTED":"DEMO MODE · API UNAVAILABLE";
  $("updatedAt").textContent="UPDATED "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  $("leaderboardFoot").textContent=positions.length?"Latest available timing positions from OpenF1.":"Driver order shown as a fallback until session timing is available.";
  $("yearNow").textContent=new Date().getFullYear();
}
$("refreshBtn").addEventListener("click",()=>{loadDashboard();$("toast").textContent="Refreshing race data…";$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),1800);});
loadDashboard();
