const KEY="animeArcTracker.v1";
let data=load();
const $=id=>document.getElementById(id);
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{anime:[]}}catch{return{anime:[]}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function uid(){return crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random())}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
function selectedAnime(){return data.anime.find(a=>a.id===$("animeSelect").value)}
function allArcs(){return data.anime.flatMap(a=>a.arcs)}
function render(){
 const arcs=allArcs(),done=arcs.filter(a=>a.status==="Completed").length;
 $("animeCount").textContent=data.anime.length;$("arcCount").textContent=arcs.length;$("completedCount").textContent=done;
 $("animeList").innerHTML=data.anime.map(a=>`<article class="anime-card"><div><h3>${esc(a.title)}</h3><div class="meta">${esc(a.format)} · ${a.arcs.length} arcs</div></div><div style="display:flex;align-items:center;gap:8px"><span class="status ${a.status}">${a.status}</span><button class="small-btn" data-open="${a.id}">Open</button></div></article>`).join("");
 $("emptyLibrary").classList.toggle("hidden",data.anime.length>0);
 $("animeSelect").innerHTML=data.anime.map(a=>`<option value="${a.id}">${esc(a.title)}</option>`).join("");
 if(!data.anime.length){$("arcList").innerHTML="";$("emptyArcs").classList.remove("hidden")}else{$("emptyArcs").classList.add("hidden");renderArcs()}
 $("statsCompleted").textContent=done;$("overallBar").style.width=(arcs.length?done/arcs.length*100:0)+"%";
 $("statusBreakdown").innerHTML=["Planned","Watching","Completed","Dropped"].map(s=>`<div><span>${s}</span><strong>${arcs.filter(a=>a.status===s).length}</strong></div>`).join("");
}
function renderArcs(){
 const a=selectedAnime();if(!a){$("arcList").innerHTML="";return}
 $("arcList").innerHTML=a.arcs.map(x=>`<article class="arc-card" data-arc="${x.id}">
 <div class="arc-title"><strong>${esc(x.name)}</strong><span class="status ${x.status}">${x.status}</span></div>
 <div class="meta">Episodes ${x.start}–${x.end}</div>
 <div class="bar"><span style="width:${Math.min(100,Math.max(0,x.current/Math.max(1,x.end)*100))}%"></span></div>
 <div class="arc-controls">
 <label>Current episode<input data-field="current" type="number" min="0" max="${x.end}" value="${x.current}"></label>
 <label>Status<select data-field="status">${["Planned","Watching","Completed","Dropped"].map(s=>`<option ${x.status===s?"selected":""}>${s}</option>`).join("")}</select></label>
 <label>Rating (0–10)<input data-field="rating" type="number" min="0" max="10" step=".5" value="${x.rating||0}"></label>
 </div><div class="arc-actions"><span class="meta">Personal rating</span><button class="small-btn" data-delete="${x.id}">Delete arc</button></div>
 </article>`).join("");
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showTab(tab){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));["library","arcs","stats"].forEach(x=>$(x+"Panel").classList.toggle("hidden",x!==tab));if(tab==="arcs")renderArcs()}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
$("addAnimeBtn").onclick=()=>$("animeDialog").showModal();
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$("animeForm").addEventListener("submit",e=>{e.preventDefault();data.anime.push({id:uid(),title:$("animeTitle").value.trim(),format:$("animeFormat").value,status:"Planned",arcs:[]});$("animeDialog").close();$("animeTitle").value="";save();toast("Anime added")});
$("animeSelect").addEventListener("change",renderArcs);
$("animeList").addEventListener("click",e=>{const b=e.target.closest("[data-open]");if(b){$("animeSelect").value=b.dataset.open;showTab("arcs")}});
$("arcForm").addEventListener("submit",e=>{e.preventDefault();const a=selectedAnime(),start=+$("arcStart").value,end=+$("arcEnd").value;if(!a||end<start){toast("Check the episode range");return}a.arcs.push({id:uid(),name:$("arcName").value.trim(),start,end,current:0,status:"Planned",rating:0});$("arcName").value="";save();toast("Story arc added")});
$("arcList").addEventListener("change",e=>{const card=e.target.closest("[data-arc]");if(!card)return;const a=selectedAnime(),arc=a?.arcs.find(x=>x.id===card.dataset.arc);if(!arc)return;const f=e.target.dataset.field;if(f==="current")arc.current=Math.min(arc.end,Math.max(0,+e.target.value||0));if(f==="rating")arc.rating=Math.min(10,Math.max(0,+e.target.value||0));if(f==="status"){arc.status=e.target.value;if(arc.status==="Completed")arc.current=arc.end}save()});
$("arcList").addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;const a=selectedAnime();if(confirm("Delete this story arc?")){a.arcs=a.arcs.filter(x=>x.id!==b.dataset.delete);save()}});
$("backupBtn").onclick=()=>$("backupDialog").showModal();
$("exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="anime-arc-tracker-backup.json";a.click();URL.revokeObjectURL(url);toast("Backup downloaded")};
$("importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!Array.isArray(d.anime))throw Error();data=d;save();$("backupDialog").close();toast("Backup restored")}catch{alert("That backup file is not valid.")}e.target.value=""});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
