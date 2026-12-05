const API="https://api.openf1.org/v1";
const JOLPICA="https://api.jolpi.ca/ergast/f1";
const $=id=>document.getElementById(id);
const teamPalette={"Red Bull Racing":"3671C6","McLaren":"FF8000","Ferrari":"E8002D","Mercedes":"27F4D2","Aston Martin":"229971","Alpine":"FF87BC","Williams":"64C4FF","RB":"6692FF","Racing Bulls":"6692FF","Haas F1 Team":"B6BABD","Kick Sauber":"52E252","Audi":"52E252","Cadillac":"888888"};
let liveTimer=null,activeYear="2026";
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function color(v){return "#"+String(v||"ed1c24").replace("#","");}
function fmtDate(v){if(!v)return"DATE TBA";const d=new Date(v);return Number.isNaN(d.getTime())?"DATE TBA":d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"}).toUpperCase();}
async function get(path){const r=await fetch(API+path,{headers:{Accept:"application/json"}});if(!r.ok)throw Error("OpenF1 "+r.status);return r.json();}
async function getJolpica(path){const r=await fetch(JOLPICA+path,{headers:{Accept:"application/json"}});if(!r.ok)throw Error("Standings API "+r.status);return r.json();}
function renderDrivers(drivers,positions=[],intervals=[]){
 const pos=new Map(positions.map(p=>[p.driver_number,p.position])),gap=new Map(intervals.map(p=>[p.driver_number,p.gap_to_leader]));
 const sorted=[...drivers].sort((a,b)=>(pos.get(a.driver_number)||999)-(pos.get(b.driver_number)||999));
 $("leaderboard").innerHTML=sorted.map((d,i)=>{const team=d.team_name||"—",c=color(d.team_colour||teamPalette[team]);return `<tr><td>${pos.get(d.driver_number)||"—"}</td><td><div class="driver-cell"><i class="team-stripe" style="--team:${c}"></i>${esc(d.name_acronym||"DRV")}<span class="driver-code">${esc(d.full_name||"")}</span></div></td><td class="team-cell">${esc(team)}</td><td>${esc(d.driver_number)}</td><td>${esc(d.country_code||"—")}</td></tr>`;}).join("")||'<tr><td colspan="5" class="empty-state">No timing data available for this session.</td></tr>';
 $("driverCards").innerHTML=drivers.map(d=>{const team=d.team_name||"Formula One",c=color(d.team_colour||teamPalette[team]);const n=(d.full_name||"Driver").split(" ");return `<article class="driver-card" data-number="${esc(d.driver_number)}" style="--team:${c}"><i class="team-stripe" style="--team:${c}"></i><span class="driver-no">#${esc(d.driver_number)}</span><h3>${esc(n.slice(-1)[0])}</h3><p>${esc(n.slice(0,-1).join(" "))} · ${esc(d.name_acronym||"F1")}</p></article>`;}).join("")||'<div class="empty-state card-empty">Driver data unavailable.</div>';
 const teams=[...new Set(drivers.map(d=>d.team_name).filter(Boolean))].sort();
 $("teamCards").innerHTML=teams.map(t=>`<article class="team-card" style="--team:${color(teamPalette[t])}"><i class="team-color"></i><div><strong>${esc(t)}</strong><span>CONSTRUCTOR</span></div></article>`).join("")||'<div class="empty-state">Team data unavailable.</div>';
}
function renderCalendar(races){const sorted=[...races].sort((a,b)=>new Date(a.date_start||0)-new Date(b.date_start||0));$("calendarList").innerHTML=sorted.map((r,i)=>`<div class="calendar-row"><span class="calendar-round">${String(i+1).padStart(2,"0")}</span><strong class="calendar-event">${esc(r.meeting_name||"Grand Prix")}</strong><span class="calendar-country">${esc(r.location||r.country_name||"")}</span><span class="calendar-date">${fmtDate(r.date_start)}</span></div>`).join("")||'<div class="empty-state">Calendar data unavailable.</div>';const now=Date.now(),next=sorted.find(r=>new Date(r.date_start).getTime()>=now)||sorted[sorted.length-1];if(next){$("nextRaceName").textContent=next.meeting_name||"Grand Prix";$("nextRaceLocation").textContent=[next.location,next.country_name].filter(Boolean).join(" · ");$("nextRaceDate").textContent=fmtDate(next.date_start);$("nextRound").textContent="ROUND "+String(sorted.indexOf(next)+1).padStart(2,"0");}}
function jolpicaRows(data,type){const list=data?.MRData?.StandingsTable?.StandingsLists?.[0];return type==="drivers"?(list?.DriverStandings||[]):(list?.ConstructorStandings||[]);}
function paintDriverStandings(rows){$("driverStandings").innerHTML=rows.map(r=>{const d=r.Driver||{},c=r.Constructors?.[0]||{};return `<tr><td>${esc(r.position)}</td><td><div class="driver-cell"><i class="team-stripe" style="--team:${color(teamPalette[c.name])}"></i>${esc((d.givenName||"")+" "+(d.familyName||""))}<span class="driver-code">${esc(d.code||"")}</span></div></td><td class="team-cell">${esc(c.name||"—")}</td><td><strong>${esc(r.points)}</strong></td></tr>`;}).join("")||'<tr><td colspan="4" class="empty-state">No championship data returned.</td></tr>';}
function paintTeamStandings(rows){$("teamStandings").innerHTML=rows.map(r=>{const c=r.Constructor||{};return `<tr><td>${esc(r.position)}</td><td><div class="driver-cell"><i class="team-stripe" style="--team:${color(teamPalette[c.name])}"></i>${esc(c.name||"—")}</div></td><td><strong>${esc(r.points)}</strong></td></tr>`;}).join("")||'<tr><td colspan="3" class="empty-state">No constructor data returned.</td></tr>';}
async function loadStandings(year){
 $("driverStandingsSource").textContent="FETCHING";$("teamStandingsSource").textContent="FETCHING";
 try{
  let dRows=[],tRows=[],source="";
  if(year==="2026"){
   const races=await get("/sessions?year=2026&session_name=Race");
   const completed=races.filter(x=>x.date_end&&new Date(x.date_end).getTime()<=Date.now());
   const latest=[...completed].sort((a,b)=>new Date(b.date_start)-new Date(a.date_start))[0];
   if(latest){const [d,t,grid]=await Promise.all([get("/championship_drivers?session_key="+latest.session_key),get("/championship_teams?session_key="+latest.session_key),get("/drivers?session_key="+latest.session_key)]);const byNumber=new Map(grid.map(x=>[x.driver_number,x]));dRows=d.map(x=>{const info=byNumber.get(x.driver_number)||{};const parts=(info.full_name||"Unknown Driver").split(" ");return {position:x.position_current,points:x.points_current,Driver:{givenName:parts.slice(0,-1).join(" ")||"Unknown",familyName:parts.slice(-1)[0],code:info.name_acronym},Constructors:[{name:info.team_name||"—"}]};});tRows=t.map(x=>({position:x.position_current,points:x.points_current,Constructor:{name:x.team_name}}));source="OPENF1 · "+(latest.meeting_name||"2026 RACE");}
  }
  if(!dRows.length||!tRows.length){const [d,t]=await Promise.all([getJolpica("/"+year+"/driverStandings/1.json?limit=100"),getJolpica("/"+year+"/constructorStandings/1.json?limit=100")]);dRows=jolpicaRows(d,"drivers");tRows=jolpicaRows(t,"teams");source="JOLPICA SEASON RESULTS";}
  paintDriverStandings(dRows);paintTeamStandings(tRows);$("driverStandingsSource").textContent=source;$("teamStandingsSource").textContent=source;
 }catch(e){$("driverStandings").innerHTML='<tr><td colspan="4" class="empty-state">Championship feed unavailable. Try refresh later.</td></tr>';$("teamStandings").innerHTML='<tr><td colspan="3" class="empty-state">Constructor feed unavailable. Try refresh later.</td></tr>';$("driverStandingsSource").textContent="SOURCE OFFLINE";$("teamStandingsSource").textContent="SOURCE OFFLINE";}
}
async function loadLive(){
 try{
  const sessions=await get("/sessions?session_key=latest");const session=sessions[0];
  const now=Date.now(),start=session?.date_start?new Date(session.date_start).getTime():0,end=session?.date_end?new Date(session.date_end).getTime():0,live=!!session&&now>=start&&now<=end;
  $("statSession").textContent=session?.session_name||"NO SESSION";$("statMeeting").textContent=session?.meeting_name||"Waiting for event";$("statCircuit").textContent=session?.circuit_short_name||session?.location||"—";$("statStatus").textContent=live?"LIVE":(session&&end<now?"COMPLETED":"SCHEDULED");
  $("timingTag").classList.toggle("live-now",live);$("timingTag").innerHTML="<i></i> "+(live?"LIVE TIMING":"LATEST TIMING");
  const [drivers,positions,intervals]=await Promise.all([get("/drivers?session_key=latest"),get("/position?session_key=latest"),get("/intervals?session_key=latest").catch(()=>[])]);
  const latest=new Map();for(const p of positions){const old=latest.get(p.driver_number);if(!old||new Date(p.date)>new Date(old.date))latest.set(p.driver_number,p);}
  const latestIntervals=new Map();for(const p of intervals){const old=latestIntervals.get(p.driver_number);if(!old||new Date(p.date)>new Date(old.date))latestIntervals.set(p.driver_number,p);}
  renderDrivers(drivers,[...latest.values()].sort((a,b)=>a.position-b.position),[...latestIntervals.values()]);
  $("leaderboardFoot").textContent=live?"Live session timing from OpenF1. Feed refreshes automatically every 15 seconds.":(positions.length?"Most recent available session timing; no session is currently live.":"No timing feed available right now.");
  $("dataStatus").textContent=live?"LIVE OPENF1 TIMING":(drivers.length?"OPENF1 · LATEST SESSION":"WAITING FOR OPENF1");$("updatedAt").textContent="UPDATED "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});
 }catch(e){$("dataStatus").textContent="TIMING FEED UNAVAILABLE";$("updatedAt").textContent="CHECK CONNECTION";$("leaderboardFoot").textContent="OpenF1 could not be reached. Use refresh to try again.";}
}
async function loadDashboard(){
 $("dataStatus").textContent="CONNECTING TO OPENF1";$("updatedAt").textContent="FETCHING LIVE FEED";
 const year=activeYear;
 try{const [races]=await Promise.all([get("/meetings?year="+year)]);renderCalendar(races);const drivers=await get("/drivers?session_key=latest");if(drivers.length)renderDrivers(drivers);}
 catch(e){$("calendarList").innerHTML='<div class="empty-state">Race calendar feed unavailable. Try again shortly.</div>';}
 await Promise.all([loadLive(),loadStandings($("standingsYear").value)]);
 $("yearNow").textContent=new Date().getFullYear();$("seasonPill").textContent=$("standingsYear").value+" SEASON";
}
$("standingsYear").addEventListener("change",e=>{activeYear=e.target.value;$("seasonPill").textContent=activeYear+" SEASON";loadStandings(activeYear);});
$("refreshBtn").addEventListener("click",()=>{loadDashboard();$("toast").textContent="Refreshing official timing and standings feeds…";$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2000);});
loadDashboard();if(liveTimer)clearInterval(liveTimer);liveTimer=setInterval(loadLive,15000);
