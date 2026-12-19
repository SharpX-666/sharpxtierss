const $ = s => document.querySelector(s);
let config={}, payload={}, selectedGuild="", selectedMode="";
const TIERS=["HT1","LT1","HT2","LT2","HT3","LT3","HT4","LT4","HT5","LT5"];
const POINTS={HT1:60,LT1:44,HT2:32,LT2:20,HT3:10,LT3:6,HT4:4,LT4:3,HT5:2,LT5:1};
function bestTier(modes){return Object.values(modes||{}).map(x=>x.tier).sort((a,b)=>TIERS.indexOf(a)-TIERS.indexOf(b))[0]||"—"}
function playerPoints(modes){return Object.values(modes||{}).reduce((n,x)=>n+(POINTS[x.tier]||0),0)}
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),1500)}
async function init(){
  try{
    const [c,d]=await Promise.all([fetch("/api/config"),fetch("/api/data")]);config=await c.json();payload=await d.json();
    ["#topInvite","#heroInvite","#botInvite"].forEach(s=>$(s).href=config.inviteUrl||"#");
    $("#modName").textContent=config.modName||"SHARPX Minecraft Mod";
    $("#modVersion").textContent="Version "+(config.modVersion||"1.21.11");
    $("#modLoader").textContent=config.modLoader||"Fabric";
    if(config.modDownloadUrl){$("#modDownload").href=config.modDownloadUrl;$("#modDownload").classList.remove("disabled");$("#modNote").textContent="رابط التحميل الرسمي."}
    renderServers();renderGuilds();renderAll();
  }catch(e){console.error(e);$("#tierRows").innerHTML='<tr><td colspan="5" class="empty">تعذر الاتصال ببيانات الموقع.</td></tr>'}
}
function renderServers(){
  $("#serverList").innerHTML=(config.servers||[]).map((s,i)=>`<div class="server-row"><div><strong>${esc(s.name)}</strong><small>${esc(s.edition)} • ${esc(s.version)} • ${esc(s.status||"")}</small></div><button class="ip" data-ip="${esc(s.ip)}">${esc(s.ip)}　⧉</button></div>`).join("")||'<div class="empty">لا توجد سيرفرات مضافة.</div>';
  document.querySelectorAll("[data-ip]").forEach(b=>b.onclick=()=>{if(b.dataset.ip.includes("ADD-"))return toast("أضف IP الحقيقي في config.json");navigator.clipboard?.writeText(b.dataset.ip);toast("تم نسخ IP السيرفر")});
}
function renderGuilds(){
 const gs=payload.guilds||[];$("#guildSelect").innerHTML='<option value="">اختيار سيرفر الديسكورد</option>'+gs.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join("");
 if(gs.length===1){selectedGuild=gs[0].id;$("#guildSelect").value=selectedGuild}
}
function renderAll(){renderTiers();renderEvents();const p=getPlayers();$("#statPlayers").textContent=p.length;$("#statEvents").textContent=getEvents().length}
function getPlayers(){const obj=payload.tiers?.[selectedGuild]||{};return Object.values(obj.players||{}).map(p=>({...p,points:playerPoints(p.modes),best:bestTier(p.modes)})).sort((a,b)=>b.points-a.points)}
function renderTiers(){
 const modesCfg=payload.cfg?.[selectedGuild]?.tierModes||[];
 const modesSet=new Set();getPlayers().forEach(p=>Object.keys(p.modes||{}).forEach(m=>modesSet.add(m)));
 const modes=[...modesSet];$("#modeSelect").innerHTML='<option value="">كل الأوضاع</option>'+modes.map(m=>`<option value="${m}">${esc(modesCfg.find(x=>x.id===m)?.name||m)}</option>`).join("");$("#modeSelect").value=selectedMode;
 const q=$("#playerSearch").value.trim().toLowerCase();
 const players=getPlayers().filter(p=>(!q||p.name.toLowerCase().includes(q))&&(!selectedMode||p.modes?.[selectedMode]));
 $("#tierRows").innerHTML=players.length?players.map((p,i)=>{const modes=Object.entries(p.modes||{}).filter(([id])=>!selectedMode||id===selectedMode);return `<tr><td>${String(i+1).padStart(2,"0")}</td><td><div class="player"><img class="avatar" src="https://mc-heads.net/avatar/${encodeURIComponent(p.name)}/64" onerror="this.style.display='none'"><span>${esc(p.name)}</span></div></td><td><span class="tier">${esc(p.best)}</span></td><td><span class="points">${p.points}</span></td><td>${modes.map(([id,m])=>`<span class="mode-chip">${esc(modesCfg.find(x=>x.id===id)?.name||id)}: ${esc(m.tier)}</span>`).join("")}</td></tr>`}).join(""):'<tr><td colspan="5" class="empty">لا توجد نتائج مسجلة لهذا السيرفر حتى الآن.</td></tr>';
}
function getEvents(){return Object.entries(payload.events?.[selectedGuild]?.items||{}).map(([id,e])=>({...e,id:e.id||id})).sort((a,b)=>(a.start||0)-(b.start||0))}
function renderEvents(){
 const events=getEvents();$("#eventGrid").innerHTML=events.length?events.map(e=>{const date=e.start?new Date(e.start).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"موعد غير محدد";const type={pvp:"⚔️ PVP TOURNAMENT",build:"🏗️ BUILD EVENT",hunt:"🐉 BOSS HUNT",minigame:"🎮 MINI GAME",smp:"🌍 SMP EVENT",community:"🎉 COMMUNITY"}[e.type]||"✨ EVENT";return `<article class="event-card"><span class="event-type">${type} • #${esc(e.id)}</span><h3>${esc(e.title)}</h3><p>${esc(e.desc||"فعالية من مجتمع SHARPX.")}</p><div class="event-meta"><span>◷ ${esc(date)}</span><span class="state">${esc(e.state||"scheduled")}</span></div><div class="event-meta"><span>👥 ${(e.going||[]).length}${e.max?"/"+e.max:""} مشارك</span><span>${esc(e.reward||"")}</span></div></article>`}).join(""):'<div class="empty">لا توجد فعاليات مسجلة حالياً في بيانات البوت.</div>';
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#guildSelect").addEventListener("change",e=>{selectedGuild=e.target.value;selectedMode="";renderAll()});
$("#modeSelect").addEventListener("change",e=>{selectedMode=e.target.value;renderTiers()});
$("#playerSearch").addEventListener("input",renderTiers);
$("#menu").addEventListener("click",()=>$("#nav").classList.toggle("open"));
document.querySelectorAll(".navlink").forEach(a=>a.addEventListener("click",()=>{$(".navlink.active")?.classList.remove("active");a.classList.add("active");$("#nav").classList.remove("open")}));
init();