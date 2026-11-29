const KEY="animeArcTracker.v1", DB_NAME="animeArcTrackerImages", STORE="images";
let data=load(), galleryTarget=null, dbPromise=null, membershipAnimeId=null, membershipListId=null, membershipMode="anime", activeListId=null, listViewMode="grid", appScreen="home", historyReady=false;
const $=id=>document.getElementById(id);
function defaultLists(){return []}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.anime)){d.anime.forEach(a=>{a.arcs||=[];a.imageIds||=[];a.totalEpisodes=Number(a.totalEpisodes)||0;a.arcs.forEach(x=>{x.imageIds||=[];let current=Math.max(0,Number(x.current)||0);const len=Math.max(1,(+x.end||1)-(+x.start||1)+1);if(!d.progressModelVersion){if(x.status==="Completed")current=len;else if((+x.start||1)>1)current=current>=(+x.start||1)?Math.min(len,current-(+x.start||1)+1):0;}x.current=Math.min(len,current)})});if(!Array.isArray(d.lists))d.lists=defaultLists();d.lists.forEach(l=>{l.animeIds||=[]});d.progressModelVersion=2;return d}}catch{}return{anime:[],lists:defaultLists(),progressModelVersion:2}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch{toast("Storage is full. Remove some photos or export a backup.") }render()}
function uid(){return crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random())}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2600)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function openDB(){if(!("indexedDB" in window))return Promise.reject(Error("Image storage is unavailable"));if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:"id"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return dbPromise}
async function putImage(record){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(record);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}
async function getImage(id){const db=await openDB();return new Promise((resolve,reject)=>{const req=db.transaction(STORE).objectStore(STORE).get(id);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error)})}
async function deleteImage(id){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function allImages(){const db=await openDB();return new Promise((resolve,reject)=>{const req=db.transaction(STORE).objectStore(STORE).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function compressFile(file){const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement("canvas");canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL("image/jpeg",.78)}finally{URL.revokeObjectURL(url)}}
async function addFiles(item,files){const chosen=[...files].filter(f=>f.type.startsWith("image/"));if(!chosen.length)return;try{for(const file of chosen){const id=uid(),src=await compressFile(file);await putImage({id,src,name:file.name||"Anime artwork"});item.imageIds||=[];item.imageIds.push(id);if(!item.coverImageId)item.coverImageId=id}save();toast(`${chosen.length} photo${chosen.length===1?"":"s"} added to gallery`)}catch(err){console.error(err);toast("Couldn't save the photos. Check device storage and try again.")}}
function selectedAnime(){return data.anime.find(a=>a.id===$("animeSelect").value)}
function allArcs(){return data.anime.flatMap(a=>a.arcs||[])}
function itemByTarget(){if(!galleryTarget)return null;const a=data.anime.find(x=>x.id===galleryTarget.animeId);return galleryTarget.kind==="anime"?a:a?.arcs.find(x=>x.id===galleryTarget.itemId)}
function watchedEpisodeNumbers(a){const watched=new Set();(a.arcs||[]).forEach(x=>{const len=Math.max(0,(+x.end||0)-(+x.start||1)+1);const count=x.status==="Completed"?len:Math.min(len,Math.max(0,+x.current||0));for(let i=0;i<count;i++)watched.add((+x.start||1)+i)});return watched}
function watchedCount(a){return watchedEpisodeNumbers(a).size}
function animeFullyCompleted(a){return Number(a.totalEpisodes)>0&&watchedCount(a)>=Number(a.totalEpisodes)}
function statusForAnime(a){if(animeFullyCompleted(a))return"Completed";const arcs=a.arcs||[];if(arcs.some(x=>x.status==="Watching"||(+x.current||0)>0))return"Watching";if(arcs.length&&arcs.every(x=>x.status==="Dropped"))return"Dropped";return"Planned"}
function formatWatchTime(episodes){const mins=episodes*20,h=Math.floor(mins/60),m=mins%60;return h?`${h}h${m?` ${m}m`:""}`:`${m}m`}
function updateSummary(){const arcs=allArcs(),completedArcs=arcs.filter(x=>x.status==="Completed").length,completedAnime=data.anime.filter(animeFullyCompleted).length,episodes=data.anime.reduce((n,a)=>n+watchedCount(a),0);$("summaryArcs").textContent=completedArcs;$("summaryAnime").textContent=completedAnime;$("summaryEpisodes").textContent=episodes;$("summaryHours").textContent=formatWatchTime(episodes)}
function renderCurrentlyWatching(){const active=data.anime.filter(a=>!animeFullyCompleted(a)&&((a.arcs||[]).some(x=>x.status==="Watching"||(+x.current||0)>0)));$("watchingEmpty").classList.toggle("hidden",active.length>0);$("watchingGrid").innerHTML=active.map(a=>{const watched=watchedCount(a),total=Number(a.totalEpisodes)||0,pct=total?Math.min(100,watched/total*100):0;return `<article class="watching-card"><div class="watching-poster">${a.coverImageId?imageMarkup(a.coverImageId):`<div class="poster-placeholder">${esc(a.title.slice(0,1))}</div>`}</div><div class="watching-info"><strong>${esc(a.title)}</strong><small>${watched} / ${total||"?"} episodes watched · ${formatWatchTime(watched)}</small><div class="bar"><span style="width:${pct}%"></span></div><button type="button" class="small-btn" data-watch-open="${a.id}">Continue watching</button></div></article>`}).join("");hydrateImages()}
function imageMarkup(id,cls=""){return id?`<img class="${cls}" data-image-id="${esc(id)}" alt="Artwork">`:`<div class="poster-placeholder ${cls}">✦<small>ADD ARTWORK</small></div>`}
function hydrateImages(){document.querySelectorAll("img[data-image-id]").forEach(async img=>{try{const rec=await getImage(img.dataset.imageId);if(rec&&img.isConnected)img.src=rec.src}catch{}})}
function listMembers(list){return (list?.animeIds||[]).map(id=>data.anime.find(a=>a.id===id)).filter(Boolean)}
function listCoverMarkup(list){const members=listMembers(list);return members.slice(0,3).map((a,i)=>a.coverImageId?`<span class="list-thumb rank-cover rank-cover-${i+1}">${imageMarkup(a.coverImageId)}</span>`:`<span class="list-thumb list-thumb-empty rank-cover rank-cover-${i+1}">${esc(a.title.slice(0,1).toUpperCase())}</span>`).join("")||'<span class="list-thumb list-thumb-empty">✦</span>'}
function renderLists(){
 const grid=$("listsGrid");if(!grid)return;
 const visible=data.lists||[];
 $("listCount").textContent=visible.length;
 $("emptyLists").classList.toggle("hidden",visible.length>0);
 grid.innerHTML=visible.map(list=>{const members=listMembers(list);return `<button type="button" class="list-card" data-open-list="${list.id}"><span class="list-cover-stack">${listCoverMarkup(list)}</span><span class="list-summary-text"><strong>${esc(list.name)}</strong><small>${members.length} ${members.length===1?"Title":"Titles"} <i>·</i> <span class="list-privacy">Personal</span></small></span><span class="list-more" aria-hidden="true">⋮</span></button>`}).join("");
 hydrateImages();
}
function openListDetail(listId, push=true){const list=data.lists.find(l=>l.id===listId);if(!list)return;activeListId=listId;listViewMode="grid";renderListDetail();if(push){history.pushState({animeArcScreen:"list",listId},"");}appScreen="list";$("listDetailDialog").showModal()}
function renderListDetail(){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const members=listMembers(list);$("listDetailName").textContent=list.name;$("listDetailCount").textContent=members.length;$("listDetailCountLabel").textContent=`${members.length} ${members.length===1?"Title":"Titles"}`;$("listDetailCover").innerHTML=listCoverMarkup(list);$("listDetailEmpty").classList.toggle("hidden",members.length>0);$("listDetailItems").className=`list-detail-items ${listViewMode}-view`;
 $("listRowsBtn").classList.toggle("active",listViewMode==="rows");$("listGridBtn").classList.toggle("active",listViewMode==="grid");
 $("listDetailItems").innerHTML=members.map((a,i)=>listViewMode==="grid"?`<article class="ranked-anime-card"><div class="ranked-poster" data-open-anime="${a.id}" role="button" tabindex="0" aria-label="Open ${esc(a.title)} story arcs">${a.coverImageId?imageMarkup(a.coverImageId):`<div class="poster-placeholder">${esc(a.title.slice(0,1))}</div>`}<span class="rank-badge">${i+1}</span></div><div class="ranked-title" data-open-anime="${a.id}">${esc(a.title)}</div><div class="ranked-reorder"><button type="button" data-rank-up="${a.id}" ${i===0?"disabled":""} aria-label="Move up">↑</button><button type="button" data-rank-down="${a.id}" ${i===members.length-1?"disabled":""} aria-label="Move down">↓</button><button type="button" data-rank-remove="${a.id}" aria-label="Remove from list">×</button></div></article>`:`<article class="ranked-anime-row" data-open-anime="${a.id}"><span class="rank-badge">${i+1}</span><span class="rank-row-cover">${a.coverImageId?imageMarkup(a.coverImageId):"✦"}</span><strong>${esc(a.title)}</strong><div class="ranked-reorder"><button type="button" data-rank-up="${a.id}" ${i===0?"disabled":""}>↑</button><button type="button" data-rank-down="${a.id}" ${i===members.length-1?"disabled":""}>↓</button><button type="button" data-rank-remove="${a.id}">×</button></div></article>`).join("");hydrateImages()}
function moveListAnime(animeId,delta){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const i=list.animeIds.indexOf(animeId),j=i+delta;if(i<0||j<0||j>=list.animeIds.length)return;[list.animeIds[i],list.animeIds[j]]=[list.animeIds[j],list.animeIds[i]];save();renderListDetail()}
function editActiveList(){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const name=prompt("Rename this list",list.name);if(name===null)return;const clean=name.trim();if(!clean){toast("List name cannot be empty");return}if(data.lists.some(x=>x.id!==list.id&&x.name.toLowerCase()===clean.toLowerCase())){toast("A list with that name already exists");return}list.name=clean;save();renderListDetail();toast("List renamed")}
function listOptions(){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const action=prompt("List options:\n1 Rename list\n2 Move list up\n3 Move list down\n4 Delete list\nEnter 1–4");if(action===null)return;if(action==="1"){editActiveList();return}if(action==="2"||action==="3"){const i=data.lists.findIndex(x=>x.id===activeListId),j=i+(action==="2"?-1:1);if(j<0||j>=data.lists.length){toast("List is already at that position");return}[data.lists[i],data.lists[j]]=[data.lists[j],data.lists[i]];save();toast("List order updated");return}if(action==="4"&&confirm(`Delete “${list.name}”? Your anime library will stay unchanged.`)){data.lists=data.lists.filter(x=>x.id!==activeListId);$("listDetailDialog").close();save();toast("List deleted")}}
function openMembership(animeId){membershipMode="anime";membershipAnimeId=animeId;membershipListId=null;const anime=data.anime.find(a=>a.id===animeId);if(!anime)return;$("listMembershipTitle").textContent=`Lists · ${anime.title}`;$("listMembershipOptions").innerHTML=(data.lists||[]).map(l=>`<label class="list-check"><input type="checkbox" value="${l.id}" ${(l.animeIds||[]).includes(animeId)?"checked":""}><span>${esc(l.name)}</span></label>`).join("")||'<p class="list-empty">Create a list first.</p>';$("listMembershipDialog").showModal()}
function openListMembers(listId){membershipMode="list";membershipListId=listId;membershipAnimeId=null;const list=data.lists.find(l=>l.id===listId);if(!list)return;$("listMembershipTitle").textContent=`Add anime · ${list.name}`;$("listMembershipOptions").innerHTML=data.anime.map(a=>`<label class="list-check"><input type="checkbox" value="${a.id}" ${(list.animeIds||[]).includes(a.id)?"checked":""}><span>${esc(a.title)}</span></label>`).join("")||'<p class="list-empty">Add anime to your library first.</p>';$("listMembershipDialog").showModal()}
function render(){
 const arcs=allArcs();
 const previous=$("animeSelect").value;
 $("animeSelect").innerHTML=data.anime.map(a=>`<option value="${a.id}">${esc(a.title)}</option>`).join("");
 if(data.anime.some(a=>a.id===previous))$("animeSelect").value=previous;
 else if(data.anime.length)$("animeSelect").value=data.anime[0].id;
 $("toggleArcFormBtn").classList.toggle("hidden",!data.anime.length);
 if(!data.anime.length){$("arcList").innerHTML="";$("emptyArcs").classList.remove("hidden");$("arcAnimeBanner").classList.add("hidden");}
 else if(appScreen==="arcs")renderArcs();
 renderLists();
 updateSummary();renderCurrentlyWatching();
 hydrateImages();
}
function renderArcs(){const a=selectedAnime();if(!a){$("arcList").innerHTML="";$("emptyArcs").classList.remove("hidden");$("arcAnimeBanner").classList.add("hidden");return}$("emptyArcs").classList.toggle("hidden",a.arcs.length>0);$("arcAnimeBanner").classList.remove("hidden");$("arcAnimeBanner").innerHTML=`${a.coverImageId?imageMarkup(a.coverImageId):'<div class="arc-banner-placeholder">✦</div>'}<div><strong>${esc(a.title)}</strong><small>${a.arcs.length} story arcs · ${watchedCount(a)}/${a.totalEpisodes||"?"} episodes watched</small><label class="total-episodes-edit">Total anime episodes<input data-total-episodes="${a.id}" type="number" min="1" max="10000" value="${a.totalEpisodes||""}" placeholder="Set total"></label></div><button class="small-btn" data-gallery-kind="anime" data-anime="${a.id}">Anime gallery</button>`;
 $("arcList").innerHTML=a.arcs.map(x=>{const arcLength=Math.max(1,x.end-x.start+1),arcWatched=x.status==="Completed"?arcLength:Math.min(arcLength,Math.max(0,+x.current||0));const progress=Math.min(100,Math.max(0,arcWatched/arcLength*100));return `<article class="arc-card" data-arc="${x.id}"><div class="arc-cover">${imageMarkup(x.coverImageId)}<button class="round-action" style="position:absolute;right:6px;top:6px" data-gallery-kind="arc" data-anime="${a.id}" data-item="${x.id}" aria-label="Open arc gallery">▧</button></div><div class="arc-content"><div class="arc-title"><strong>${esc(x.name)}</strong><span class="status ${x.status}">${x.status}</span></div><div class="meta">Episodes ${x.start}–${x.end} · ${(x.imageIds||[]).length} photos</div><div class="bar"><span style="width:${progress}%"></span></div><div class="arc-controls"><label>Episodes watched<input data-field="current" type="number" min="0" max="${arcLength}" value="${arcWatched}"></label><label>Status<select data-field="status">${["Planned","Watching","Completed","Dropped"].map(s=>`<option ${x.status===s?"selected":""}>${s}</option>`).join("")}</select></label><label>Rating (0–10)<input data-field="rating" type="number" min="0" max="10" step=".5" value="${x.rating||0}"></label></div><div class="arc-actions"><button class="small-btn" data-gallery-kind="arc" data-anime="${a.id}" data-item="${x.id}">▧ Gallery</button><button class="small-btn" data-delete="${x.id}">Delete arc</button></div></div></article>`}).join("");hydrateImages()}
function showTab(tab, push=true){
 const arcs=tab==="arcs";
 $("myListsSection").classList.toggle("hidden",arcs);
 $("watchingSection").classList.add("hidden");
 $("arcsPanel").classList.toggle("hidden",!arcs);
 $("homeScreenBtn").classList.toggle("active",!arcs);$("watchingScreenBtn").classList.remove("active");
 if(arcs){
   if(!data.anime.length){toast("Add an anime first");return;}
   renderArcs();appScreen="arcs";
   if(push)history.pushState({animeArcScreen:"arcs",listId:activeListId,animeId:$("animeSelect").value},"");
 }else{returnToHome();}
 window.scrollTo({top:0,behavior:"instant"});
}
function returnToHome(){
 if($("listDetailDialog").open)$("listDetailDialog").close();
 $("arcsPanel").classList.add("hidden");$("watchingSection").classList.add("hidden");
 $("myListsSection").classList.remove("hidden");
 $("homeScreenBtn").classList.add("active");$("watchingScreenBtn").classList.remove("active");
 appScreen="home";activeListId=null;
 window.scrollTo({top:0,behavior:"instant"});
}
function showCurrentlyWatching(push=true){if($("listDetailDialog").open)$("listDetailDialog").close();$("myListsSection").classList.add("hidden");$("arcsPanel").classList.add("hidden");$("watchingSection").classList.remove("hidden");$("homeScreenBtn").classList.remove("active");$("watchingScreenBtn").classList.add("active");appScreen="watching";renderCurrentlyWatching();if(push)history.pushState({animeArcScreen:"watching"},"",location.href);window.scrollTo({top:0,behavior:"instant"})}
function handleAppBack(){
 if(appScreen==="arcs"){
   if(history.state?.animeArcScreen==="arcs"){history.back();return;}
   if(activeListId&&data.lists.some(l=>l.id===activeListId)){
     $("arcsPanel").classList.add("hidden");appScreen="list";renderListDetail();
     if(!$("listDetailDialog").open)$("listDetailDialog").showModal();
   }else returnToHome();
 }else if(appScreen==="list"){
   if(history.state?.animeArcScreen==="list"){history.back();return;}
   returnToHome();
 }else if(appScreen==="watching"){if(history.state?.animeArcScreen==="watching")history.back();else returnToHome()}else returnToHome();
}
function openGallery(kind,animeId,itemId){galleryTarget={kind,animeId,itemId};const item=itemByTarget(),anime=data.anime.find(a=>a.id===animeId);if(!item)return;$("galleryEyebrow").textContent=kind==="anime"?"ANIME IMAGE COLLECTION":"STORY ARC IMAGE COLLECTION";$("galleryTitle").textContent=kind==="anime"?anime.title:item.name;renderGallery();$("galleryDialog").showModal()}
async function renderGallery(){const item=itemByTarget();if(!item)return;const ids=item.imageIds||[];$("galleryEmpty").classList.toggle("hidden",ids.length>0);const grid=$("galleryGrid");grid.innerHTML=ids.map(id=>`<div class="gallery-item ${item.coverImageId===id?"cover":""}" data-gallery-image="${id}"><img data-image-id="${id}" alt="Gallery photo"><div class="gallery-tools"><button data-cover="${id}" title="Set as cover">★</button><button data-remove-image="${id}" title="Remove photo">×</button></div>${item.coverImageId===id?'<span class="cover-label">COVER</span>':''}</div>`).join("");hydrateImages()}
$("backToListsBtn").onclick=()=>handleAppBack();
$("homeScreenBtn").onclick=()=>{if(appScreen!=="home"){history.pushState({animeArcScreen:"home"},"",location.href);returnToHome()}};
$("watchingScreenBtn").onclick=()=>showCurrentlyWatching(true);
$("watchingGrid").addEventListener("click",e=>{const b=e.target.closest("[data-watch-open]");if(!b)return;const animeId=b.dataset.watchOpen;activeListId=null;$("animeSelect").value=animeId;showTab("arcs")});
history.replaceState({animeArcScreen:"home"},"",location.href);
window.addEventListener("popstate",e=>{
 const state=e.state||{animeArcScreen:"home"};
 if(state.animeArcScreen==="watching"){if($("listDetailDialog").open)$("listDetailDialog").close();$("myListsSection").classList.add("hidden");$("arcsPanel").classList.add("hidden");$("watchingSection").classList.remove("hidden");$("homeScreenBtn").classList.remove("active");$("watchingScreenBtn").classList.add("active");appScreen="watching";renderCurrentlyWatching()}
 else if(state.animeArcScreen==="list"){
   $("arcsPanel").classList.add("hidden");$("myListsSection").classList.add("hidden");
   activeListId=state.listId||activeListId;appScreen="list";
   if(activeListId&&data.lists.some(l=>l.id===activeListId)){
     renderListDetail();if(!$("listDetailDialog").open)$("listDetailDialog").showModal();
   }else returnToHome();
 }else if(state.animeArcScreen==="arcs"){
   if($("listDetailDialog").open)$("listDetailDialog").close();
   $("myListsSection").classList.add("hidden");$("arcsPanel").classList.remove("hidden");
   if(state.animeId)$("animeSelect").value=state.animeId;
   activeListId=state.listId||activeListId;appScreen="arcs";renderArcs();
 }else returnToHome();
});
$("listDetailDialog").addEventListener("cancel",e=>{e.preventDefault();handleAppBack()});
$("listDetailDialog").querySelector(".list-back").onclick=()=>handleAppBack();
$("addAnimeBtn").onclick=()=>$("animeDialog").showModal();document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$("animeForm").addEventListener("submit",async e=>{e.preventDefault();const a={id:uid(),title:$("animeTitle").value.trim(),format:$("animeFormat").value,status:"Planned",totalEpisodes:Math.max(1,+$("animeTotalEpisodes").value||1),arcs:[],imageIds:[]};data.anime.push(a);const files=[...$("newAnimePhotos").files];$("animeDialog").close();$("animeTitle").value="";$("animeTotalEpisodes").value="";$("newAnimePhotos").value="";save();if(files.length)await addFiles(a,files);toast("Anime added to your library")});
$("animeSelect").addEventListener("change",()=>{closeArcForm();renderArcs()});
function closeArcForm(){$("arcForm").classList.add("hidden");$("toggleArcFormBtn").setAttribute("aria-expanded","false")}
$("toggleArcFormBtn").addEventListener("click",()=>{const opening=$("arcForm").classList.contains("hidden");$("arcForm").classList.toggle("hidden",!opening);$("toggleArcFormBtn").setAttribute("aria-expanded",String(opening));if(opening){$("arcName").focus();$("arcForm").scrollIntoView({behavior:"smooth",block:"nearest"})}});
$("createListBtn").addEventListener("click",()=>{$("createListForm").classList.toggle("hidden");if(!$("createListForm").classList.contains("hidden"))$("newListName").focus()});
$("createListForm").addEventListener("submit",e=>{e.preventDefault();const name=$("newListName").value.trim();if(!name)return;if(data.lists.some(l=>l.name.toLowerCase()===name.toLowerCase())){toast("A list with that name already exists");return}data.lists.push({id:uid(),name,animeIds:[],system:false,visibility:"Personal"});$("newListName").value="";$("createListForm").classList.add("hidden");save();toast("List created")});
$("listsGrid").addEventListener("click",e=>{const card=e.target.closest("[data-open-list]");if(card)openListDetail(card.dataset.openList)});
$("listDetailItems").addEventListener("click",e=>{const up=e.target.closest("[data-rank-up]"),down=e.target.closest("[data-rank-down]"),remove=e.target.closest("[data-rank-remove]");if(up){e.stopPropagation();moveListAnime(up.dataset.rankUp,-1);return}if(down){e.stopPropagation();moveListAnime(down.dataset.rankDown,1);return}if(remove){e.stopPropagation();const list=data.lists.find(l=>l.id===activeListId);if(list){list.animeIds=list.animeIds.filter(id=>id!==remove.dataset.rankRemove);save();renderListDetail()}return}const card=e.target.closest("[data-open-anime]");if(card){const animeId=card.dataset.openAnime;$("listDetailDialog").close();$("animeSelect").value=animeId;showTab("arcs")}});$("listDetailItems").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-open-anime]")){e.preventDefault();const animeId=e.target.dataset.openAnime;$("listDetailDialog").close();$("animeSelect").value=animeId;showTab("arcs")}});
$("listAddTitlesBtn").onclick=()=>{if(!data.anime.length){toast("Add anime to your library first");return}openListMembers(activeListId)};
$("listRowsBtn").onclick=()=>{listViewMode="rows";renderListDetail()};$("listGridBtn").onclick=()=>{listViewMode="grid";renderListDetail()};$("listEditBtn").onclick=editActiveList;$("listMoreBtn").onclick=listOptions;
$("saveListMembership").addEventListener("click",()=>{const selected=[...$("listMembershipOptions").querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value);if(membershipMode==="anime"){const anime=data.anime.find(a=>a.id===membershipAnimeId);if(!anime)return;(data.lists||[]).forEach(l=>{l.animeIds=l.animeIds.filter(id=>id!==membershipAnimeId);if(selected.includes(l.id))l.animeIds.push(membershipAnimeId)})}else{const list=data.lists.find(l=>l.id===membershipListId);if(!list)return;list.animeIds=[...list.animeIds.filter(id=>selected.includes(id)),...selected.filter(id=>!list.animeIds.includes(id))]}$("listMembershipDialog").close();save();toast("Anime lists updated")});
$("arcAnimeBanner").addEventListener("click",e=>{const b=e.target.closest("[data-gallery-kind]");if(b)openGallery("anime",b.dataset.anime)});
$("arcAnimeBanner").addEventListener("change",e=>{const input=e.target.closest("[data-total-episodes]");if(!input)return;const a=data.anime.find(x=>x.id===input.dataset.totalEpisodes);if(a){a.totalEpisodes=Math.max(1,+input.value||1);save();renderArcs();toast("Total episode count updated")}});
$("arcForm").addEventListener("submit",async e=>{e.preventDefault();const a=selectedAnime(),start=+$("arcStart").value,end=+$("arcEnd").value;if(!a||end<start){toast("Check the episode range");return}const arc={id:uid(),name:$("arcName").value.trim(),start,end,current:0,status:"Planned",rating:0,imageIds:[]};a.arcs.push(arc);const files=[...$("newArcPhotos").files];$("arcName").value="";$("newArcPhotos").value="";closeArcForm();save();if(files.length)await addFiles(arc,files);toast("Story arc added")});
$("arcList").addEventListener("change",e=>{const card=e.target.closest("[data-arc]");if(!card)return;const a=selectedAnime(),arc=a?.arcs.find(x=>x.id===card.dataset.arc);if(!arc)return;const f=e.target.dataset.field;if(f==="current"){const len=Math.max(1,arc.end-arc.start+1);arc.current=Math.min(len,Math.max(0,+e.target.value||0));arc.status=arc.current>=len?"Completed":arc.current>0?"Watching":"Planned"}if(f==="rating")arc.rating=Math.min(10,Math.max(0,+e.target.value||0));if(f==="status"){arc.status=e.target.value;if(arc.status==="Completed")arc.current=arc.end}save()});
$("arcList").addEventListener("click",e=>{const g=e.target.closest("[data-gallery-kind]");if(g){openGallery("arc",g.dataset.anime,g.dataset.item);return}const b=e.target.closest("[data-delete]");if(!b)return;const a=selectedAnime();if(confirm("Delete this story arc and its gallery photos?")){const old=a.arcs.find(x=>x.id===b.dataset.delete);(old?.imageIds||[]).forEach(id=>deleteImage(id).catch(()=>{}));a.arcs=a.arcs.filter(x=>x.id!==b.dataset.delete);save()}});
$("galleryUpload").addEventListener("change",async e=>{const item=itemByTarget();if(item)await addFiles(item,e.target.files);e.target.value="";renderGallery()});
$("galleryGrid").addEventListener("click",async e=>{const item=itemByTarget();if(!item)return;const cover=e.target.closest("[data-cover]");if(cover){item.coverImageId=cover.dataset.cover;save();renderGallery();return}const remove=e.target.closest("[data-remove-image]");if(remove){const id=remove.dataset.removeImage;item.imageIds=item.imageIds.filter(x=>x!==id);if(item.coverImageId===id)item.coverImageId=item.imageIds[0]||null;await deleteImage(id).catch(()=>{});save();renderGallery()}});
$("backupBtn").onclick=()=>$("backupDialog").showModal();
$("exportBtn").onclick=async()=>{try{const images=await allImages(),backup={format:"anime-arc-tracker-backup-v2",data,images};const blob=new Blob([JSON.stringify(backup)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="anime-arc-tracker-full-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Full backup with gallery photos downloaded")}catch{toast("Backup could not be created")}};
$("importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const raw=JSON.parse(await f.text()),d=raw.data||raw;if(!Array.isArray(d.anime))throw Error();data=d;for(const rec of raw.images||[])await putImage(rec);save();$("backupDialog").close();toast("Backup restored with photos")}catch{alert("That backup file is not valid.")}e.target.value=""});
if("serviceWorker" in navigator)window.addEventListener("load",async()=>{try{const reg=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});reg.update();}catch(err){console.warn("Service worker update failed",err);}});
render();
