const KEY="animeArcTracker.v1", DB_NAME="animeArcTrackerImages", STORE="images";
let data=load(), galleryTarget=null, dbPromise=null, membershipAnimeId=null, membershipListId=null, membershipMode="anime", activeListId=null, listViewMode="grid", listEditMode=false, selectedDetailAnimeId=null, selectedArcId=null, appScreen="home", historyReady=false, favoritesEditMode=false, listReorderMode=false, pressTimer=null, suppressClickUntil=0;
const $=id=>document.getElementById(id);
function defaultLists(){return []}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.anime)){d.anime.forEach(a=>{a.arcs||=[];a.imageIds||=[];a.watchCount=Math.max(0,Number(a.watchCount)||((a.manuallyCompleted||a.status==="Completed")?1:0));if(a.watchlist===undefined)a.watchlist=true;a.totalEpisodes=Number(a.totalEpisodes)||0;if(a.format==="Movie"){a.durationMinutes=Number(a.durationMinutes)||Math.max(1,a.totalEpisodes*20);a.watchedMinutes=Number(a.watchedMinutes)||((a.manuallyCompleted||a.status==="Completed")?a.durationMinutes:0)}a.arcs.forEach(x=>{x.imageIds||=[];x.watchCount=Math.max(0,Number(x.watchCount)|| (x.status==="Completed"?1:0));let current=Math.max(0,Number(x.current)||0);const len=Math.max(1,(+x.end||1)-(+x.start||1)+1);if(!d.progressModelVersion){if(x.status==="Completed")current=len;else if((+x.start||1)>1)current=current>=(+x.start||1)?Math.min(len,current-(+x.start||1)+1):0;}x.current=Math.min(len,current);ensureArcEpisodes(x)})});if(!Array.isArray(d.lists))d.lists=defaultLists();d.lists.forEach(l=>{l.animeIds||=[];l.imageIds||=[]});d.favoriteAnimeIds=Array.isArray(d.favoriteAnimeIds)?d.favoriteAnimeIds:[];d.favoriteArcIds=Array.isArray(d.favoriteArcIds)?d.favoriteArcIds:[];d.progressModelVersion=2;return d}}catch{}return{anime:[],lists:defaultLists(),favoriteAnimeIds:[],favoriteArcIds:[],progressModelVersion:2}}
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
function ensureArcEpisodes(x){
 const start=+x.start||1,end=Math.max(start,+x.end||start),len=end-start+1;
 if(!Array.isArray(x.episodes)){const oldCount=x.status==="Completed"?len:Math.min(len,Math.max(0,+x.current||0));x.episodes=Array.from({length:len},(_,i)=>({number:start+i,title:`Episode ${start+i}`,watched:i<oldCount,rating:0}));}
 else{const byNumber=new Map(x.episodes.map(ep=>[+ep.number,ep]));x.episodes=Array.from({length:len},(_,i)=>{const n=start+i,ep=byNumber.get(n)||{};return {...ep,number:n,title:ep.title||`Episode ${n}`,watched:!!ep.watched,rating:Math.max(0,Math.min(10,+ep.rating||0))}})}
 x.current=x.episodes.filter(ep=>ep.watched).length;
 if(x.current>=len)x.status="Completed";else if(x.current>0&&x.status!=="Dropped")x.status="Watching";else if(x.status==="Completed")x.status="Planned";
 return x.episodes;
}
function watchedEpisodeNumbers(a){const watched=new Set();(a.arcs||[]).forEach(x=>ensureArcEpisodes(x).forEach(ep=>{if(ep.watched)watched.add(+ep.number)}));return watched}
function watchedCount(a){return watchedEpisodeNumbers(a).size}
function animeFullyCompleted(a){if(a.format==="Movie")return !!a.manuallyCompleted||(Number(a.durationMinutes)>0&&Number(a.watchedMinutes)>=Number(a.durationMinutes));return !!a.manuallyCompleted||(Number(a.totalEpisodes)>0&&watchedCount(a)>=Number(a.totalEpisodes))}
function statusForAnime(a){if(animeFullyCompleted(a))return"Completed";const arcs=a.arcs||[];if(arcs.some(x=>x.status==="Watching"||(+x.current||0)>0))return"Watching";if(arcs.length&&arcs.every(x=>x.status==="Dropped"))return"Dropped";return"Planned"}
function formatMinutes(mins){mins=Math.max(0,Math.floor(Number(mins)||0));const h=Math.floor(mins/60),m=mins%60;return h?`${h}h ${m}min`:`${m}min`}
function animeWatchMinutes(a){return a.format==="Movie"?Math.max(0,Number(a.watchedMinutes)||0):watchedCount(a)*20}
function formatWatchTime(episodes){return formatMinutes(episodes*20)}
function syncCompletionCounts(){for(const a of data.anime){if(animeFullyCompleted(a))a.watchCount=Math.max(1,Number(a.watchCount)||0);for(const x of (a.arcs||[])){const len=Math.max(1,(+x.end||1)-(+x.start||1)+1);if(x.status==="Completed"||Number(x.current)>=len)x.watchCount=Math.max(1,Number(x.watchCount)||0)}}}
function updateSummary(){syncCompletionCounts();const arcs=allArcs(),completedArcs=arcs.filter(x=>x.status==="Completed").length,completedAnime=data.anime.filter(a=>a.format!=="Movie"&&animeFullyCompleted(a)).length,episodes=data.anime.filter(a=>a.format!=="Movie").reduce((n,a)=>n+watchedCount(a),0),movies=data.anime.filter(a=>a.format==="Movie"&&animeFullyCompleted(a)).length,totalMinutes=data.anime.reduce((n,a)=>n+animeWatchMinutes(a),0);$("summaryArcs").textContent=completedArcs;$("summaryAnime").textContent=completedAnime;$("summaryEpisodes").textContent=episodes;$("summaryHours").textContent=formatMinutes(totalMinutes);$("summaryMovies").textContent=movies}
function titleHasStarted(a){if(a.format==="Movie")return Number(a.watchedMinutes)>0;return watchedCount(a)>0||(a.arcs||[]).some(x=>x.status==="Watching"||x.status==="Completed"||Number(x.current)>0)}
function renderTitleCards(items,gridId,emptyId,buttonLabel){const grid=$(gridId);if(!grid)return;$(emptyId).classList.toggle("hidden",items.length>0);grid.innerHTML=items.map(a=>{const movie=a.format==="Movie",watched=movie?Math.min(Number(a.watchedMinutes)||0,Number(a.durationMinutes)||0):watchedCount(a),total=movie?(Number(a.durationMinutes)||0):(Number(a.totalEpisodes)||0),pct=total?Math.min(100,watched/total*100):0,progressText=movie?`${watched} / ${total||"?"} minutes watched · ${formatMinutes(watched)}`:`${watched} / ${total||"?"} episodes watched · ${formatWatchTime(watched)}`;return `<article class="watching-card"><div class="watching-poster">${a.coverImageId?imageMarkup(a.coverImageId):`<div class="poster-placeholder">${esc(a.title.slice(0,1))}</div>`}</div><div class="watching-info"><strong>${esc(a.title)}</strong><small>${progressText}</small><div class="bar"><span style="width:${pct}%"></span></div><button type="button" class="small-btn" data-watch-open="${a.id}">${buttonLabel||(titleHasStarted(a)?"Continue watching":"Start watching")}</button></div></article>`}).join("");hydrateImages()}
function renderCurrentlyWatching(){const active=data.anime.filter(a=>!animeFullyCompleted(a));renderTitleCards(active,"watchingGrid","watchingEmpty","")}

function renderFavorites(){
 const animeIds=data.favoriteAnimeIds||[],arcIds=data.favoriteArcIds||[];
 const anime=animeIds.map(id=>data.anime.find(a=>a.id===id)).filter(Boolean);
 const arcs=arcIds.map(id=>{for(const a of data.anime){const arc=(a.arcs||[]).find(x=>x.id===id);if(arc)return{anime:a,arc}}return null}).filter(Boolean);
 $("toggleFavoritesEdit").textContent=favoritesEditMode?"Done":"Edit ranking";
 $("favoriteAnimeEmpty").classList.toggle("hidden",anime.length>0);
 $("favoriteArcEmpty").classList.toggle("hidden",arcs.length>0);
 $("favoriteAnimeGrid").innerHTML=anime.map((a,i)=>`<article class="favorite-rank-card"><button class="favorite-card" type="button" data-fav-open-anime="${a.id}" aria-label="Open favourite anime ${esc(a.title)}">${a.coverImageId?imageMarkup(a.coverImageId):`<span class="poster-placeholder">${esc(a.title.slice(0,1))}</span>`}</button><span class="favorite-rank">${i+1}</span>${favoritesEditMode?`<div class="favorite-reorder"><button type="button" data-fav-anime-up="${a.id}" ${i===0?"disabled":""}>↑</button><button type="button" data-fav-anime-down="${a.id}" ${i===anime.length-1?"disabled":""}>↓</button></div>`:""}</article>`).join("");
 $("favoriteArcGrid").innerHTML=arcs.map(({anime:a,arc},i)=>`<article class="favorite-rank-card"><button class="favorite-card" type="button" data-fav-open-anime="${a.id}" aria-label="Open favourite story arc ${esc(arc.name)} from ${esc(a.title)}">${arc.coverImageId?imageMarkup(arc.coverImageId):`<span class="poster-placeholder">${esc(arc.name.slice(0,1))}</span>`}</button><span class="favorite-rank">${i+1}</span>${favoritesEditMode?`<div class="favorite-reorder"><button type="button" data-fav-arc-up="${arc.id}" ${i===0?"disabled":""}>↑</button><button type="button" data-fav-arc-down="${arc.id}" ${i===arcs.length-1?"disabled":""}>↓</button></div>`:""}</article>`).join("");
 hydrateImages();
}
function toggleFavoriteAnime(id){data.favoriteAnimeIds||=[];data.favoriteAnimeIds=data.favoriteAnimeIds.includes(id)?data.favoriteAnimeIds.filter(x=>x!==id):[...data.favoriteAnimeIds,id];save();renderArcs();renderFavorites();toast(data.favoriteAnimeIds.includes(id)?"Anime added to favourites":"Anime removed from favourites")}
function toggleFavoriteArc(id){data.favoriteArcIds||=[];data.favoriteArcIds=data.favoriteArcIds.includes(id)?data.favoriteArcIds.filter(x=>x!==id):[...data.favoriteArcIds,id];save();renderArcs();renderFavorites();toast(data.favoriteArcIds.includes(id)?"Arc added to favourites":"Arc removed from favourites")}
function imageMarkup(id,cls=""){return id?`<img class="${cls}" data-image-id="${esc(id)}" alt="Artwork">`:`<div class="poster-placeholder ${cls}">✦<small>ADD ARTWORK</small></div>`}
function hydrateImages(){document.querySelectorAll("img[data-image-id]").forEach(async img=>{try{const rec=await getImage(img.dataset.imageId);if(rec&&img.isConnected)img.src=rec.src}catch{}})}
function listMembers(list){return (list?.animeIds||[]).map(id=>data.anime.find(a=>a.id===id)).filter(Boolean)}
function listCoverMarkup(list){if(list?.coverImageId)return `<span class="list-thumb custom-list-cover">${imageMarkup(list.coverImageId)}</span>`;const members=listMembers(list);return members.slice(0,2).map((a,i)=>a.coverImageId?`<span class="list-thumb rank-cover rank-cover-${i+1}">${imageMarkup(a.coverImageId)}</span>`:`<span class="list-thumb list-thumb-empty rank-cover rank-cover-${i+1}">${esc(a.title.slice(0,1).toUpperCase())}</span>`).join("")||'<span class="list-thumb list-thumb-empty">✦</span>'}
function listCountLabel(members){const movies=members.filter(a=>a.format==="Movie").length;if(members.length&&movies===members.length)return `${members.length} ${members.length===1?"Movie":"Movies"}`;if(movies===0)return `${members.length} ${members.length===1?"Anime":"Anime"}`;return `${members.length} Titles`}
function renderLists(){
 const grid=$("listsGrid");if(!grid)return;
 const visible=data.lists||[];
 $("listCount").textContent=visible.length;
 const reorderToggle=$("toggleListReorderBtn");if(reorderToggle){reorderToggle.textContent=listReorderMode?"✓":"↕";reorderToggle.setAttribute("aria-label",listReorderMode?"Finish list reordering":"Reorder lists");reorderToggle.title=listReorderMode?"Finish reordering":"Reorder lists";reorderToggle.classList.toggle("active",listReorderMode)}
 $("emptyLists").classList.toggle("hidden",visible.length>0);
 grid.innerHTML=visible.map((list,i)=>{const members=listMembers(list);return `<div class="list-card-shell ${listReorderMode?"reorder-active":""}"><button type="button" class="list-card" data-open-list="${list.id}"><span class="list-cover-stack">${listCoverMarkup(list)}</span><span class="list-summary-text"><strong>${esc(list.name)}</strong><small>${listCountLabel(members)}</small></span></button><button type="button" class="list-card-menu" data-list-menu="${list.id}" aria-label="Options for ${esc(list.name)}">⋮</button>${listReorderMode?`<span class="list-reorder"><button type="button" data-list-up="${list.id}" ${i===0?"disabled":""} aria-label="Move list up">↑</button><button type="button" data-list-down="${list.id}" ${i===visible.length-1?"disabled":""} aria-label="Move list down">↓</button></span>`:""}</div>`}).join("");
 hydrateImages();
}
function bindLongPress(container,selector,callback){container.addEventListener("pointerdown",e=>{const target=e.target.closest(selector);if(!target||e.target.closest("button[data-rank-up],button[data-rank-down],button[data-rank-remove],button[data-list-up],button[data-list-down],input,select,label"))return;clearTimeout(pressTimer);pressTimer=setTimeout(()=>{suppressClickUntil=Date.now()+900;callback(target);},560)});["pointerup","pointerleave","pointercancel"].forEach(type=>container.addEventListener(type,()=>clearTimeout(pressTimer)));container.addEventListener("contextmenu",e=>{if(e.target.closest(selector)){e.preventDefault();const target=e.target.closest(selector);suppressClickUntil=Date.now()+900;callback(target)}});container.addEventListener("click",e=>{if(Date.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true)}
function openListDetail(listId, push=true){const list=data.lists.find(l=>l.id===listId);if(!list)return;activeListId=listId;listViewMode="grid";listEditMode=false;renderListDetail();if(push){history.pushState({animeArcScreen:"list",listId},"");}appScreen="list";$("listDetailDialog").showModal()}
function renderListDetail(){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const members=listMembers(list);$("listDetailName").textContent=list.name;$("listDetailCount").textContent=members.length;$("listDetailCountLabel").textContent=listCountLabel(members);$("listDetailCover").innerHTML=listCoverMarkup(list);$("listDetailEmpty").classList.toggle("hidden",members.length>0);$("listDetailItems").className=`list-detail-items ${listViewMode}-view ${listEditMode?"edit-mode":""}`;$("listRowsBtn").classList.toggle("active",listViewMode==="rows");$("listGridBtn").classList.toggle("active",listViewMode==="grid");$("listDetailItems").innerHTML=members.map((a,i)=>{const controls=listEditMode?`<div class="ranked-reorder"><button type="button" data-rank-up="${a.id}" ${i===0?"disabled":""} aria-label="Move up">↑</button><button type="button" data-rank-down="${a.id}" ${i===members.length-1?"disabled":""} aria-label="Move down">↓</button><button type="button" data-rank-remove="${a.id}" aria-label="Remove from list">×</button></div>`:"";return listViewMode==="grid"?`<article class="ranked-anime-card"><button type="button" class="ranked-poster" data-open-anime="${a.id}" aria-label="Open ${esc(a.title)} details">${a.coverImageId?imageMarkup(a.coverImageId):`<div class="poster-placeholder">${esc(a.title.slice(0,1))}</div>`}<span class="rank-badge">${i+1}</span></button>${controls}</article>`:`<article class="ranked-anime-row"><button type="button" class="rank-row-open" data-open-anime="${a.id}"><span class="rank-badge">${i+1}</span><span class="rank-row-cover">${a.coverImageId?imageMarkup(a.coverImageId):"✦"}</span><strong>${esc(a.title)}</strong></button>${controls}</article>`}).join("");hydrateImages()}
function moveListAnime(animeId,delta){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const i=list.animeIds.indexOf(animeId),j=i+delta;if(i<0||j<0||j>=list.animeIds.length)return;[list.animeIds[i],list.animeIds[j]]=[list.animeIds[j],list.animeIds[i]];save();renderListDetail()}
function moveList(listId,delta){const i=data.lists.findIndex(l=>l.id===listId),j=i+delta;if(i<0||j<0||j>=data.lists.length)return;[data.lists[i],data.lists[j]]=[data.lists[j],data.lists[i]];save();renderLists()}
function editActiveList(){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const name=prompt("Rename this list",list.name);if(name===null)return;const clean=name.trim();if(!clean){toast("List name cannot be empty");return}if(data.lists.some(x=>x.id!==list.id&&x.name.toLowerCase()===clean.toLowerCase())){toast("A list with that name already exists");return}list.name=clean;save();renderListDetail();toast("List renamed")}
function listOptions(){const list=data.lists.find(l=>l.id===activeListId);if(!list)return;const action=prompt("List options:\n1 Rename list\n2 Move list up\n3 Move list down\n4 Delete list\nEnter 1–4");if(action===null)return;if(action==="1"){editActiveList();return}if(action==="2"||action==="3"){const i=data.lists.findIndex(x=>x.id===activeListId),j=i+(action==="2"?-1:1);if(j<0||j>=data.lists.length){toast("List is already at that position");return}[data.lists[i],data.lists[j]]=[data.lists[j],data.lists[i]];save();toast("List order updated");return}if(action==="4"&&confirm(`Delete “${list.name}”? Your anime library will stay unchanged.`)){data.lists=data.lists.filter(x=>x.id!==activeListId);$("listDetailDialog").close();save();toast("List deleted")}}
function renderMembershipOptions(){const options=$("listMembershipOptions");const items=membershipMode==="anime"?(data.lists||[]).map(l=>({id:l.id,name:l.name,checked:(l.animeIds||[]).includes(membershipAnimeId)})):data.anime.map(a=>({id:a.id,name:a.title,checked:(data.lists.find(l=>l.id===membershipListId)?.animeIds||[]).includes(a.id)}));options.innerHTML=items.map(x=>`<label class="list-check"><input type="checkbox" value="${x.id}" ${x.checked?"checked":""}><span>${esc(x.name)}</span></label>`).join("")||(membershipMode==="anime"?'<p class="list-empty">Create a list first.</p>':'<p class="list-empty">Add an anime to your collection first.</p>');filterMembershipOptions()}
function filterMembershipOptions(){const query=$("membershipSearch").value.trim().toLowerCase();let shown=0;$("listMembershipOptions").querySelectorAll(".list-check").forEach(label=>{const match=label.textContent.toLowerCase().includes(query);label.hidden=!match;if(match)shown++});let empty=$("membershipNoResults");if(!empty){empty=document.createElement("p");empty.id="membershipNoResults";empty.className="list-empty";empty.textContent="No matching results.";$("listMembershipOptions").append(empty)}empty.hidden=!query||shown>0}
function openMembership(animeId){membershipMode="anime";membershipAnimeId=animeId;membershipListId=null;const anime=data.anime.find(a=>a.id===animeId);if(!anime)return;$("listMembershipTitle").textContent=`Lists · ${anime.title}`;$("membershipSearch").value="";renderMembershipOptions();$("listMembershipDialog").showModal()}
function openListMembers(listId){membershipMode="list";membershipListId=listId;membershipAnimeId=null;const list=data.lists.find(l=>l.id===listId);if(!list)return;$("listMembershipTitle").textContent=`Add anime · ${list.name}`;$("membershipSearch").value="";renderMembershipOptions();$("listMembershipDialog").showModal()}
async function deleteAnimeEverywhere(animeId){
 const a=data.anime.find(x=>x.id===animeId);if(!a)return;
 if(!confirm(`Delete “${a.title}” everywhere? This permanently removes its progress, story arcs, watch time, favourites and list memberships.`))return;
 const imageIds=new Set([...(a.imageIds||[]),a.coverImageId,...(a.arcs||[]).flatMap(x=>[...(x.imageIds||[]),x.coverImageId])].filter(Boolean));
 data.anime=data.anime.filter(x=>x.id!==animeId);
 data.favoriteAnimeIds=(data.favoriteAnimeIds||[]).filter(id=>id!==animeId);
 const removedArcIds=new Set((a.arcs||[]).map(x=>x.id));
 data.favoriteArcIds=(data.favoriteArcIds||[]).filter(id=>!removedArcIds.has(id));
 (data.lists||[]).forEach(list=>{list.animeIds=(list.animeIds||[]).filter(id=>id!==animeId)});
 if(selectedDetailAnimeId===animeId)selectedDetailAnimeId=null;
 if(selectedArcId&&removedArcIds.has(selectedArcId))selectedArcId=null;
 if(data.anime.length){$("animeSelect").value=data.anime[0].id}else{$("animeSelect").value=""}
 $("animeDetailDialog").close();
 if($("arcDetailDialog").open)$("arcDetailDialog").close();
 if(appScreen==="arcs"){if(data.anime.length)renderArcs();else showCurrentlyWatching(true)}
 for(const id of imageIds){try{await deleteImage(id)}catch{}}
 save();renderFavorites();renderCurrentlyWatching();renderLists();
 toast("Anime and all related data deleted");
}
function renameAnimeTitle(animeId){const a=data.anime.find(x=>x.id===animeId);if(!a)return;const value=prompt("Rename anime",a.title);if(value===null)return;const name=value.trim();if(!name){toast("Anime name cannot be empty");return}if(data.anime.some(x=>x.id!==animeId&&x.title.toLowerCase()===name.toLowerCase())){toast("An anime with that name already exists");return}a.title=name;if($("animeDetailDialog").open)$("animeDetailDialog").close();save();openAnimeDetail(animeId);toast("Anime renamed")}
function renameArc(arcId){const a=selectedAnime(),arc=a?.arcs.find(x=>x.id===arcId);if(!arc)return;const value=prompt("Rename story arc",arc.name);if(value===null)return;const name=value.trim();if(!name){toast("Arc name cannot be empty");return}if(a.arcs.some(x=>x.id!==arcId&&x.name.toLowerCase()===name.toLowerCase())){toast("An arc with that name already exists in this title");return}arc.name=name;if($("arcDetailDialog").open)$("arcDetailDialog").close();save();renderArcs();openArcDetail(arcId);toast("Story arc renamed")}
async function deleteArc(arcId){const a=selectedAnime(),arc=a?.arcs.find(x=>x.id===arcId);if(!arc)return;if(!confirm(`Delete the arc “${arc.name}”? Its episode progress, rating and photos will be removed.`))return;const imageIds=new Set([...(arc.imageIds||[]),arc.coverImageId].filter(Boolean));a.arcs=a.arcs.filter(x=>x.id!==arcId);data.favoriteArcIds=(data.favoriteArcIds||[]).filter(id=>id!==arcId);selectedArcId=null;$("arcDetailDialog").close();for(const id of imageIds){try{await deleteImage(id)}catch{}}save();renderArcs();renderFavorites();toast("Story arc deleted")}
let actionMenuContext=null;
function openActionMenu(context,id){
 actionMenuContext={context,id};
 const title=$("actionMenuTitle"),items=$("actionMenuItems");
 let actions=[];
 if(context==="anime"){
   const inList=activeListId&&data.lists.some(l=>l.id===activeListId&&(l.animeIds||[]).includes(id));
   if(inList)actions.push(["rank","Edit ranking"]);
   actions.push(["rename","Rename anime"],["delete","Delete anime"]);
   const a=data.anime.find(x=>x.id===id);title.textContent=a?.format==="Movie"?"Movie options":"Anime options";
 }else if(context==="arc"){
   actions=[["rename","Rename story arc"],["delete","Delete story arc"]];
   title.textContent="Story arc options";
 }else if(context==="list"){
   actions=[["rename","Rename list"],["rank","Edit anime order"],["up","Move list up"],["down","Move list down"],["delete","Delete list"]];
   title.textContent="List options";
 }
 items.innerHTML=actions.map(([action,label])=>`<button type="button" class="action-menu-item ${action==="delete"?"danger-text":""}" data-menu-action="${action}">${label}</button>`).join("");
 $("actionMenuDialog").showModal();
}
function runActionMenu(action){
 const ctx=actionMenuContext;if(!ctx)return;
 $("actionMenuDialog").close();
 if(ctx.context==="anime"){
   if(action==="rename"){renameAnimeTitle(ctx.id);return}
   if(action==="delete"){deleteAnimeEverywhere(ctx.id);return}
   if(action==="rank"){
     if(!$("listDetailDialog").open&&activeListId)openListDetail(activeListId,false);
     if($("listDetailDialog").open){$("animeDetailDialog").close();listEditMode=true;renderListDetail();toast("Anime ranking controls are visible")}
     return;
   }
 }else if(ctx.context==="arc"){
   if(action==="rename"){renameArc(ctx.id);return}
   if(action==="delete"){deleteArc(ctx.id);return}
 }else if(ctx.context==="list"){
   activeListId=ctx.id;
   if(action==="rename"){editActiveList();return}
   if(action==="rank"){
     if(!$("listDetailDialog").open)openListDetail(ctx.id,false);
     listEditMode=true;renderListDetail();toast("Anime ranking controls are visible");return;
   }
   if(action==="up"||action==="down"){
     const i=data.lists.findIndex(x=>x.id===ctx.id),j=i+(action==="up"?-1:1);
     if(j<0||j>=data.lists.length){toast("List is already at that position");return}
     [data.lists[i],data.lists[j]]=[data.lists[j],data.lists[i]];save();toast("List order updated");return;
   }
   if(action==="delete"){
     const list=data.lists.find(x=>x.id===ctx.id);if(!list)return;
     if(confirm(`Delete “${list.name}”? Your anime library will stay unchanged.`)){
       data.lists=data.lists.filter(x=>x.id!==ctx.id);
       if($("listDetailDialog").open)$("listDetailDialog").close();
       activeListId=null;save();toast("List deleted");
     }
   }
 }
}
function openAnimeDetail(animeId){const a=data.anime.find(x=>x.id===animeId);if(!a)return;selectedDetailAnimeId=animeId;$("animeDetailName").textContent=a.title;$("animeDetailPoster").innerHTML=a.coverImageId?imageMarkup(a.coverImageId):`<div class="poster-placeholder">${esc(a.title.slice(0,1))}</div>`;$("animeDetailMeta").textContent=a.format==="Movie"?`Movie · ${a.durationMinutes||0} min runtime`:`${a.format||"TV"} · ${a.totalEpisodes||"?"} episodes`;$("animeDetailProgress").textContent=a.format==="Movie"?`${a.watchedMinutes||0} minutes watched`:`${watchedCount(a)} episodes watched`;$ ("animeDetailsBtn").classList.toggle("hidden",a.format==="Movie");$("animeRewatchCount").textContent=`Watched (${Math.max(0,Number(a.watchCount)||0)}x)`;$("animeRewatchBtn").textContent="＋ Rewatch";$("animeRewatchBtn").classList.toggle("hidden",(Number(a.watchCount)||0)===0&&!animeFullyCompleted(a));hydrateImages();$("animeDetailDialog").showModal()}
function rewatchAnime(animeId){const a=data.anime.find(x=>x.id===animeId);if(!a)return;a.watchCount=Math.max(1,Number(a.watchCount)||0)+1;a.manuallyCompleted=false;a.watchlist=true;if(a.format==="Movie")a.watchedMinutes=0;else (a.arcs||[]).forEach(x=>{x.watchCount=Math.max(1,Number(x.watchCount)||0)+1;x.current=0;x.status="Planned"});save();if(a.format!=="Movie"){$("animeSelect").value=a.id;renderArcs()}openAnimeDetail(a.id);toast(`Rewatch ${a.watchCount} started`)}
function rewatchArc(arcId){const a=selectedAnime(),x=a?.arcs.find(v=>v.id===arcId);if(!x)return;x.watchCount=Math.max(1,Number(x.watchCount)||0)+1;x.current=0;x.status="Planned";save();toast(`${x.name}: rewatch ${x.watchCount} started`)}

function profileStats(){
 const watched=data.anime.filter(a=>animeFullyCompleted(a)).length;
 const lists=(data.lists||[]).length;
 const episodes=data.anime.filter(a=>a.format!=="Movie").reduce((n,a)=>n+watchedCount(a),0);
 const profile=data.profile||{};
 $("profileNameDisplay").textContent=profile.name||"My Profile";
 $("profileHandleDisplay").textContent=profile.handle||"@myanime";
 $("profileAvatarDisplay").innerHTML=profile.avatar?`<img src="${profile.avatar}" alt="Profile photo">`:"<span>✦</span>";$("profileAvatarMini").innerHTML=profile.avatar?`<img src="${profile.avatar}" alt="">`:"✦";$("headerProfileName").textContent=profile.name||"My Profile";
 $("profileWatchedStat").textContent=watched;
 $("profileEpisodeStat").textContent=episodes;
 $("profileListsStat").textContent=lists;
 $("profileNameInput").value=profile.name||"";
 $("profileHandleInput").value=profile.handle||"";
}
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
 updateSummary();renderCurrentlyWatching();profileStats();
 hydrateImages();
}
function renderArcs(){
 const a=selectedAnime();
 if(!a){$("arcList").innerHTML="";$("emptyArcs").classList.remove("hidden");$("arcAnimeBanner").classList.add("hidden");return}
 $("emptyArcs").classList.toggle("hidden",a.arcs.length>0);$("arcAnimeBanner").classList.remove("hidden");
 $("arcAnimeBanner").innerHTML=`${a.coverImageId?imageMarkup(a.coverImageId):'<div class="arc-banner-placeholder">✦</div>'}<div><strong>${esc(a.title)}</strong><small>${a.arcs.length} story arcs · ${watchedCount(a)}/${a.totalEpisodes||"?"} episodes watched</small><label class="total-episodes-edit">Total anime episodes<input data-total-episodes="${a.id}" type="number" min="1" max="10000" value="${a.totalEpisodes||""}" placeholder="Set total"></label></div><div class="anime-actions"><button class="small-btn" data-gallery-kind="anime" data-anime="${a.id}">Anime gallery</button><button class="small-btn ${data.favoriteAnimeIds?.includes(a.id)?"is-favourite":""}" data-fav-anime="${a.id}">${data.favoriteAnimeIds?.includes(a.id)?"♥ Favourite":"♡ Favourite"}</button><button class="small-btn complete-anime-btn" data-complete-anime="${a.id}">${animeFullyCompleted(a)?"✓ Anime completed":"Mark anime completed"}</button></div>`;
 $("arcList").innerHTML=a.arcs.map(x=>{const eps=ensureArcEpisodes(x),len=eps.length,done=eps.filter(ep=>ep.watched).length,progress=len?done/len*100:0;return `<button type="button" class="arc-row-card" data-open-arc="${x.id}"><span class="arc-row-cover">${imageMarkup(x.coverImageId)}</span><span class="arc-row-main"><strong>${esc(x.name)}</strong><small>Episodes ${x.start}–${x.end} · ${done}/${len} watched · ${formatMinutes(done*20)}</small><span class="arc-row-progress"><i style="width:${progress}%"></i></span></span><span class="arc-row-end"><span class="status ${x.status}">${x.status}</span><span class="arc-row-chevron">›</span></span></button>`}).join("");
 hydrateImages();
}
function openArcDetail(arcId){
 const a=selectedAnime(),arc=a?.arcs.find(x=>x.id===arcId);if(!a||!arc)return;
 ensureArcEpisodes(arc);selectedArcId=arcId;
 $("arcDetailTitle").textContent=arc.name;$("arcDetailAnimeName").textContent=a.title;
 $("arcDetailPoster").innerHTML=arc.coverImageId?imageMarkup(arc.coverImageId):'<div class="arc-detail-placeholder">✦</div>';
 $("arcDetailRange").textContent=`Episodes ${arc.start}–${arc.end}`;
 $("arcDetailWatched").textContent=`${arc.episodes.filter(ep=>ep.watched).length} / ${arc.episodes.length} watched`;
 $("arcDetailTime").textContent=formatMinutes(arc.episodes.filter(ep=>ep.watched).length*20);
 $("arcDetailRewatchCount").textContent=`Watched (${Math.max(0,Number(arc.watchCount)||0)}x)`;
 $("arcDetailRating").value=Number(arc.rating)||0;$("arcDetailStatus").value=arc.status||"Planned";
 $("arcDetailFavourite").classList.toggle("is-favourite",(data.favoriteArcIds||[]).includes(arc.id));
 $("arcDetailFavourite").textContent=(data.favoriteArcIds||[]).includes(arc.id)?"♥ Favourite":"♡ Favourite";
 $("arcDetailEpisodes").innerHTML=arc.episodes.map(ep=>`<article class="arc-episode-row"><label class="episode-watch"><input type="checkbox" data-episode-watched="${ep.number}" ${ep.watched?"checked":""}><span class="episode-number">EP ${ep.number}</span></label><input class="episode-title-input" type="text" maxlength="120" data-episode-title="${ep.number}" value="${esc(ep.title||`Episode ${ep.number}`)}" aria-label="Episode ${ep.number} title"><small class="episode-duration">20 min</small><span class="episode-state ${ep.watched?"watched":""}">${ep.watched?"Watched":"Not watched"}</span></article>`).join("");
 $("arcDetailDialog").showModal();hydrateImages();
}
function renderArcDetail(){
 const arc=selectedAnime()?.arcs.find(x=>x.id===selectedArcId);if(!arc)return;ensureArcEpisodes(arc);
 $("arcDetailWatched").textContent=`${arc.episodes.filter(ep=>ep.watched).length} / ${arc.episodes.length} watched`;
 $("arcDetailTime").textContent=formatMinutes(arc.episodes.filter(ep=>ep.watched).length*20);
 $("arcDetailRewatchCount").textContent=`Watched (${Math.max(0,Number(arc.watchCount)||0)}x)`;
 $("arcDetailStatus").value=arc.status||"Planned";
 $("arcDetailEpisodes").querySelectorAll("[data-episode-watched]").forEach(input=>{const ep=arc.episodes.find(x=>x.number===+input.dataset.episodeWatched);if(ep){input.checked=ep.watched;const row=input.closest(".arc-episode-row");row.querySelector(".episode-state").textContent=ep.watched?"Watched":"Not watched";row.querySelector(".episode-state").classList.toggle("watched",ep.watched)}});
}

function showTab(tab, push=true){
 const arcs=tab==="arcs";
 $("favoritesSection").classList.add("hidden");
 $("myListsSection").classList.toggle("hidden",arcs);
 $("watchingSection").classList.add("hidden");
 $("arcsPanel").classList.toggle("hidden",!arcs);
 $("homeScreenBtn").classList.toggle("active",!arcs);$("watchingScreenBtn").classList.remove("active");$("favoritesScreenBtn").classList.remove("active");
 if(arcs){
   if(!data.anime.length){toast("Add an anime first");return;}
   renderArcs();appScreen="arcs";
   if(push)history.pushState({animeArcScreen:"arcs",listId:activeListId,animeId:$("animeSelect").value},"");
 }else{returnToHome();}
 window.scrollTo({top:0,behavior:"instant"});
}
function returnToHome(){
 if($("listDetailDialog").open)$("listDetailDialog").close();
 $("arcsPanel").classList.add("hidden");$("watchingSection").classList.add("hidden");$("favoritesSection").classList.add("hidden");
 $("myListsSection").classList.remove("hidden");
 $("homeScreenBtn").classList.add("active");$("watchingScreenBtn").classList.remove("active");$("favoritesScreenBtn").classList.remove("active");
 appScreen="home";activeListId=null;
 window.scrollTo({top:0,behavior:"instant"});
}
function showCurrentlyWatching(push=true){if($("listDetailDialog").open)$("listDetailDialog").close();$("favoritesSection").classList.add("hidden");$("myListsSection").classList.add("hidden");$("arcsPanel").classList.add("hidden");$("watchingSection").classList.remove("hidden");$("homeScreenBtn").classList.remove("active");$("watchingScreenBtn").classList.add("active");$("favoritesScreenBtn").classList.remove("active");appScreen="watching";renderCurrentlyWatching();if(push)history.pushState({animeArcScreen:"watching"},"",location.href);window.scrollTo({top:0,behavior:"instant"})}
function showFavorites(push=true){if($("listDetailDialog").open)$("listDetailDialog").close();$("myListsSection").classList.add("hidden");$("watchingSection").classList.add("hidden");$("arcsPanel").classList.add("hidden");$("favoritesSection").classList.remove("hidden");$("homeScreenBtn").classList.remove("active");$("watchingScreenBtn").classList.remove("active");$("favoritesScreenBtn").classList.add("active");appScreen="favorites";renderFavorites();if(push)history.pushState({animeArcScreen:"favorites"},"",location.href);window.scrollTo({top:0,behavior:"instant"})}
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

function moveFavorite(kind,id,delta){const key=kind==="anime"?"favoriteAnimeIds":"favoriteArcIds",arr=data[key]||[],i=arr.indexOf(id),j=i+delta;if(i<0||j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];data[key]=arr;save();renderFavorites()}
$("backToListsBtn").onclick=()=>handleAppBack();
$("homeScreenBtn").onclick=()=>{if(appScreen!=="home"){history.pushState({animeArcScreen:"home"},"",location.href);returnToHome()}};
$("watchingScreenBtn").onclick=()=>showCurrentlyWatching(true);$("favoritesScreenBtn").onclick=()=>showFavorites(true);
$("favoriteAnimeGrid").addEventListener("click",e=>{const b=e.target.closest("[data-fav-open-anime]");if(b){const id=b.dataset.favOpenAnime;$("animeSelect").value=id;showTab("arcs")}});$("favoriteArcGrid").addEventListener("click",e=>{const b=e.target.closest("[data-fav-open-anime]");if(b){const id=b.dataset.favOpenAnime;$("animeSelect").value=id;showTab("arcs")}});
$("watchingGrid").addEventListener("click",e=>{const b=e.target.closest("[data-watch-open]");if(!b)return;const animeId=b.dataset.watchOpen;activeListId=null;const a=data.anime.find(x=>x.id===animeId);if(a?.format==="Movie"){openAnimeDetail(animeId);return}$("animeSelect").value=animeId;showTab("arcs")});
history.replaceState({animeArcScreen:"watching"},"",location.href);
window.addEventListener("popstate",e=>{
 const state=e.state||{animeArcScreen:"home"};
 if(state.animeArcScreen==="favorites"){if($("listDetailDialog").open)$("listDetailDialog").close();$("myListsSection").classList.add("hidden");$("watchingSection").classList.add("hidden");$("arcsPanel").classList.add("hidden");$("favoritesSection").classList.remove("hidden");$("homeScreenBtn").classList.remove("active");$("watchingScreenBtn").classList.remove("active");$("favoritesScreenBtn").classList.add("active");appScreen="favorites";renderFavorites()}
 else if(state.animeArcScreen==="watching"){if($("listDetailDialog").open)$("listDetailDialog").close();$("favoritesSection").classList.add("hidden");$("myListsSection").classList.add("hidden");$("arcsPanel").classList.add("hidden");$("watchingSection").classList.remove("hidden");$("homeScreenBtn").classList.remove("active");$("watchingScreenBtn").classList.add("active");$("favoritesScreenBtn").classList.remove("active");appScreen="watching";renderCurrentlyWatching()}
 else if(state.animeArcScreen==="list"){
   $("favoritesSection").classList.add("hidden");$("watchingSection").classList.add("hidden");$("arcsPanel").classList.add("hidden");$("myListsSection").classList.add("hidden");
   activeListId=state.listId||activeListId;appScreen="list";
   if(activeListId&&data.lists.some(l=>l.id===activeListId)){
     renderListDetail();if(!$("listDetailDialog").open)$("listDetailDialog").showModal();
   }else returnToHome();
 }else if(state.animeArcScreen==="arcs"){
   if($("listDetailDialog").open)$("listDetailDialog").close();
   $("favoritesSection").classList.add("hidden");$("watchingSection").classList.add("hidden");$("myListsSection").classList.add("hidden");$("arcsPanel").classList.remove("hidden");
   if(state.animeId)$("animeSelect").value=state.animeId;
   activeListId=state.listId||activeListId;appScreen="arcs";renderArcs();
 }else returnToHome();
});
$("listDetailDialog").addEventListener("cancel",e=>{e.preventDefault();handleAppBack()});
$("listDetailDialog").querySelector(".list-back").onclick=()=>handleAppBack();
$("addAnimeBtn").onclick=()=>$("animeDialog").showModal();
$("animeFormat").addEventListener("change",()=>{const movie=$("animeFormat").value==="Movie";$("totalEpisodesField").classList.toggle("hidden",movie);$("movieRuntimeField").classList.toggle("hidden",!movie);$("animeTotalEpisodes").required=!movie;$("movieRuntimeMinutes").required=movie});
$("toggleFavoritesEdit").onclick=()=>{favoritesEditMode=!favoritesEditMode;renderFavorites()};
$("favoriteAnimeGrid").addEventListener("click",e=>{const up=e.target.closest("[data-fav-anime-up]"),down=e.target.closest("[data-fav-anime-down]");if(up){moveFavorite("anime",up.dataset.favAnimeUp,-1);return}if(down)moveFavorite("anime",down.dataset.favAnimeDown,1)});
$("favoriteArcGrid").addEventListener("click",e=>{const up=e.target.closest("[data-fav-arc-up]"),down=e.target.closest("[data-fav-arc-down]");if(up){moveFavorite("arc",up.dataset.favArcUp,-1);return}if(down)moveFavorite("arc",down.dataset.favArcDown,1)});
$("watchingGrid").addEventListener("change",e=>{const input=e.target.closest("[data-movie-minutes]");if(!input)return;const a=data.anime.find(x=>x.id===input.dataset.movieMinutes);if(!a)return;a.watchedMinutes=Math.min(Number(a.durationMinutes)||1000,Math.max(0,Number(input.value)||0));save();});
$("watchingGrid").addEventListener("click",e=>{const b=e.target.closest("[data-movie-complete]");if(!b)return;const a=data.anime.find(x=>x.id===b.dataset.movieComplete);if(!a)return;a.watchedMinutes=Number(a.durationMinutes)||0;a.manuallyCompleted=true;save();toast("Movie marked watched")});
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$("animeForm").addEventListener("submit",async e=>{e.preventDefault();const format=$("animeFormat").value,movie=format==="Movie";const a={id:uid(),title:$("animeTitle").value.trim(),format,status:"Planned",watchlist:true,totalEpisodes:movie?0:Math.max(1,+$("animeTotalEpisodes").value||1),durationMinutes:movie?Math.max(1,+$("movieRuntimeMinutes").value||1):0,watchedMinutes:0,arcs:[],imageIds:[]};data.anime.push(a);const files=[...$("newAnimePhotos").files];$("animeDialog").close();$("animeTitle").value="";$("animeTotalEpisodes").value="";$("movieRuntimeMinutes").value="";$("animeFormat").value="TV";$("totalEpisodesField").classList.remove("hidden");$("movieRuntimeField").classList.add("hidden");$("animeTotalEpisodes").required=true;$("movieRuntimeMinutes").required=false;$("newAnimePhotos").value="";save();if(files.length)await addFiles(a,files);showCurrentlyWatching(true);toast("Anime added to your collection")});
$("animeSelect").addEventListener("change",()=>{closeArcForm();renderArcs()});
function closeArcForm(){$("arcForm").classList.add("hidden");$("toggleArcFormBtn").setAttribute("aria-expanded","false")}
$("toggleArcFormBtn").addEventListener("click",()=>{const opening=$("arcForm").classList.contains("hidden");$("arcForm").classList.toggle("hidden",!opening);$("toggleArcFormBtn").setAttribute("aria-expanded",String(opening));if(opening){$("arcName").focus();$("arcForm").scrollIntoView({behavior:"smooth",block:"nearest"})}});
$("createListBtn").addEventListener("click",()=>{$("createListForm").classList.toggle("hidden");if(!$("createListForm").classList.contains("hidden"))$("newListName").focus()});
$("toggleListReorderBtn").addEventListener("click",()=>{listReorderMode=!listReorderMode;renderLists();toast(listReorderMode?"List reorder mode · use ↑ and ↓":"List order saved")});
$("createListForm").addEventListener("submit",async e=>{e.preventDefault();const name=$("newListName").value.trim();if(!name)return;if(data.lists.some(l=>l.name.toLowerCase()===name.toLowerCase())){toast("A list with that name already exists");return}const list={id:uid(),name,animeIds:[],imageIds:[],system:false,visibility:"Personal"};data.lists.push(list);$("newListName").value="";$("createListForm").classList.add("hidden");listReorderMode=false;save();renderLists();toast("List created")});
$("listsGrid").addEventListener("click",e=>{const menu=e.target.closest("[data-list-menu]");if(menu){e.stopPropagation();openActionMenu("list",menu.dataset.listMenu);return}const up=e.target.closest("[data-list-up]"),down=e.target.closest("[data-list-down]");if(up){e.stopPropagation();moveList(up.dataset.listUp,-1);return}if(down){e.stopPropagation();moveList(down.dataset.listDown,1);return}const card=e.target.closest("[data-open-list]");if(card)openListDetail(card.dataset.openList)});bindLongPress($("listsGrid"),"[data-open-list]",()=>{listReorderMode=true;renderLists();toast("List reorder mode · use ↑ and ↓")});
$("listDetailItems").addEventListener("click",e=>{const up=e.target.closest("[data-rank-up]"),down=e.target.closest("[data-rank-down]"),remove=e.target.closest("[data-rank-remove]");if(up){e.stopPropagation();moveListAnime(up.dataset.rankUp,-1);return}if(down){e.stopPropagation();moveListAnime(down.dataset.rankDown,1);return}if(remove){e.stopPropagation();const list=data.lists.find(l=>l.id===activeListId);if(list){list.animeIds=list.animeIds.filter(id=>id!==remove.dataset.rankRemove);save();renderListDetail()}return}const card=e.target.closest("[data-open-anime]");if(card){const animeId=card.dataset.openAnime;openAnimeDetail(animeId)}});bindLongPress($("listDetailItems"),".ranked-anime-card,.ranked-anime-row",()=>{listEditMode=true;renderListDetail();toast("Anime reorder mode · use ↑ and ↓")});$("listDetailItems").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-open-anime]")){e.preventDefault();const animeId=e.target.dataset.openAnime;openAnimeDetail(animeId)}});
$("listAddTitlesBtn").onclick=()=>{if(!data.anime.length){toast("Add a title to your library first");return}openListMembers(activeListId)};
$("listRowsBtn").onclick=()=>{listViewMode="rows";renderListDetail()};$("listGridBtn").onclick=()=>{listViewMode="grid";renderListDetail()};$("listMoreBtn").onclick=()=>openActionMenu("list",activeListId);
$("animeDetailsBtn").onclick=()=>{const id=selectedDetailAnimeId;if(!id)return;$("animeDetailDialog").close();$("listDetailDialog").close();$("animeSelect").value=id;showTab("arcs")};
$("animeRewatchBtn").onclick=()=>{if(selectedDetailAnimeId)rewatchAnime(selectedDetailAnimeId)};
$("animeMoreBtn").onclick=()=>{if(selectedDetailAnimeId)openActionMenu("anime",selectedDetailAnimeId)};
$("membershipSearch").addEventListener("input",filterMembershipOptions);
$("saveListMembership").addEventListener("click",()=>{const selected=[...$("listMembershipOptions").querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value);if(membershipMode==="anime"){const anime=data.anime.find(a=>a.id===membershipAnimeId);if(!anime)return;(data.lists||[]).forEach(l=>{l.animeIds=l.animeIds.filter(id=>id!==membershipAnimeId);if(selected.includes(l.id))l.animeIds.push(membershipAnimeId)})}else{const list=data.lists.find(l=>l.id===membershipListId);if(!list)return;list.animeIds=[...list.animeIds.filter(id=>selected.includes(id)),...selected.filter(id=>!list.animeIds.includes(id))]}$("listMembershipDialog").close();save();toast("Anime lists updated")});
$("arcAnimeBanner").addEventListener("click",e=>{const b=e.target.closest("[data-gallery-kind]");if(b){openGallery("anime",b.dataset.anime);return}const f=e.target.closest("[data-fav-anime]");if(f){toggleFavoriteAnime(f.dataset.favAnime);return}const c=e.target.closest("[data-complete-anime]");if(c){const a=data.anime.find(x=>x.id===c.dataset.completeAnime);if(a){a.manuallyCompleted=!a.manuallyCompleted;if(a.manuallyCompleted)a.watchCount=Math.max(1,Number(a.watchCount)||0);save();renderArcs();toast(a.manuallyCompleted?"Anime marked fully completed":"Anime completion mark removed")}return}});
$("arcAnimeBanner").addEventListener("change",e=>{const input=e.target.closest("[data-total-episodes]");if(!input)return;const a=data.anime.find(x=>x.id===input.dataset.totalEpisodes);if(a){a.totalEpisodes=Math.max(1,+input.value||1);save();renderArcs();toast("Total episode count updated")}});
$("arcForm").addEventListener("submit",async e=>{e.preventDefault();const a=selectedAnime(),start=+$("arcStart").value,end=+$("arcEnd").value;if(!a||end<start){toast("Check the episode range");return}const arc={id:uid(),name:$("arcName").value.trim(),start,end,current:0,status:"Planned",rating:0,imageIds:[],episodes:Array.from({length:end-start+1},(_,i)=>({number:start+i,title:`Episode ${start+i}`,watched:false,rating:0}))};a.arcs.push(arc);const files=[...$("newArcPhotos").files];$("arcName").value="";$("newArcPhotos").value="";closeArcForm();save();if(files.length)await addFiles(arc,files);toast("Story arc added")});
$("arcList").addEventListener("change",e=>{const card=e.target.closest("[data-arc]");if(!card)return;const a=selectedAnime(),arc=a?.arcs.find(x=>x.id===card.dataset.arc);if(!arc)return;const f=e.target.dataset.field;if(f==="current"){const len=Math.max(1,arc.end-arc.start+1);arc.current=Math.min(len,Math.max(0,+e.target.value||0));arc.status=arc.current>=len?"Completed":arc.current>0?"Watching":"Planned";if(arc.status==="Completed")arc.watchCount=Math.max(1,Number(arc.watchCount)||0)}if(f==="rating")arc.rating=Math.min(10,Math.max(0,+e.target.value||0));if(f==="status"){arc.status=e.target.value;if(arc.status==="Completed"){arc.current=Math.max(1,arc.end-arc.start+1);arc.watchCount=Math.max(1,Number(arc.watchCount)||0)}}save()});
$("arcList").addEventListener("click",e=>{const row=e.target.closest("[data-open-arc]");if(row)openArcDetail(row.dataset.openArc)});
$("arcDetailEpisodes").addEventListener("change",e=>{
 const arc=selectedAnime()?.arcs.find(x=>x.id===selectedArcId);if(!arc)return;
 const toggle=e.target.closest("[data-episode-watched]");if(!toggle)return;
 const ep=arc.episodes.find(x=>x.number===+toggle.dataset.episodeWatched);if(!ep)return;
 ep.watched=toggle.checked;arc.current=arc.episodes.filter(x=>x.watched).length;
 arc.status=arc.current>=arc.episodes.length?"Completed":arc.current>0?"Watching":"Planned";
 if(arc.status==="Completed")arc.watchCount=Math.max(1,Number(arc.watchCount)||0);
 save();renderArcDetail();renderArcs();
});
$("arcDetailEpisodes").addEventListener("input",e=>{
 const input=e.target.closest("[data-episode-title]");if(!input)return;
 const arc=selectedAnime()?.arcs.find(x=>x.id===selectedArcId),ep=arc?.episodes.find(x=>x.number===+input.dataset.episodeTitle);
 if(ep){ep.title=input.value;save()}
});
$("arcDetailRating").addEventListener("change",e=>{const arc=selectedAnime()?.arcs.find(x=>x.id===selectedArcId);if(arc){arc.rating=Math.max(0,Math.min(10,+e.target.value||0));save()}});
$("arcDetailStatus").addEventListener("change",e=>{const arc=selectedAnime()?.arcs.find(x=>x.id===selectedArcId);if(!arc)return;arc.status=e.target.value;if(arc.status==="Completed"){arc.episodes.forEach(ep=>ep.watched=true);arc.current=arc.episodes.length;arc.watchCount=Math.max(1,Number(arc.watchCount)||0)}else if(e.target.value==="Planned"){arc.episodes.forEach(ep=>ep.watched=false);arc.current=0}save();renderArcDetail();renderArcs()});
$("arcDetailFavourite").onclick=()=>{const arc=selectedAnime()?.arcs.find(x=>x.id===selectedArcId);if(!arc)return;toggleFavoriteArc(arc.id);$("arcDetailFavourite").classList.toggle("is-favourite",(data.favoriteArcIds||[]).includes(arc.id));$("arcDetailFavourite").textContent=(data.favoriteArcIds||[]).includes(arc.id)?"♥ Favourite":"♡ Favourite"};
$("arcDetailGallery").onclick=()=>{const a=selectedAnime(),arc=a?.arcs.find(x=>x.id===selectedArcId);if(a&&arc)openGallery("arc",a.id,arc.id)};
$("arcMoreBtn").onclick=()=>{if(selectedArcId)openActionMenu("arc",selectedArcId)};
$("arcDetailRewatch").onclick=()=>{const arc=selectedAnime()?.arcs.find(x=>x.id===selectedArcId);if(!arc)return;arc.watchCount=Math.max(1,Number(arc.watchCount)||0)+1;arc.episodes.forEach(ep=>ep.watched=false);arc.current=0;arc.status="Planned";save();openArcDetail(arc.id);toast(`${arc.name}: rewatch ${arc.watchCount} started`)};
$("galleryUpload").addEventListener("change",async e=>{const item=itemByTarget();if(item)await addFiles(item,e.target.files);e.target.value="";renderGallery()});
$("galleryGrid").addEventListener("click",async e=>{const item=itemByTarget();if(!item)return;const cover=e.target.closest("[data-cover]");if(cover){item.coverImageId=cover.dataset.cover;save();renderGallery();return}const remove=e.target.closest("[data-remove-image]");if(remove){const id=remove.dataset.removeImage;item.imageIds=item.imageIds.filter(x=>x!==id);if(item.coverImageId===id)item.coverImageId=item.imageIds[0]||null;await deleteImage(id).catch(()=>{});save();renderGallery()}});
$("actionMenuItems").addEventListener("click",e=>{const b=e.target.closest("[data-menu-action]");if(b)runActionMenu(b.dataset.menuAction)});$("backupBtn").onclick=()=>$("backupDialog").showModal();
$("profileBtn").onclick=()=>{profileStats();$("profileDialog").showModal()};
$("profileForm").addEventListener("submit",async e=>{e.preventDefault();data.profile=data.profile||{};data.profile.name=$("profileNameInput").value.trim()||"My Profile";let handle=$("profileHandleInput").value.trim()||"@myanime";data.profile.handle=handle.startsWith("@")?handle:"@"+handle;const file=$("profilePhotoInput").files[0];if(file){try{data.profile.avatar=await compressFile(file)}catch{toast("Could not load profile photo")}}save();profileStats();$("profileDialog").close();toast("Profile updated")});

$("exportBtn").onclick=async()=>{try{const images=await allImages(),backup={format:"anime-arc-tracker-backup-v2",data,images};const blob=new Blob([JSON.stringify(backup)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="anime-arc-tracker-full-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Full backup with gallery photos downloaded")}catch{toast("Backup could not be created")}};
$("importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const raw=JSON.parse(await f.text()),d=raw.data||raw;if(!Array.isArray(d.anime))throw Error();data=d;for(const rec of raw.images||[])await putImage(rec);save();$("backupDialog").close();toast("Backup restored with photos")}catch{alert("That backup file is not valid.")}e.target.value=""});
if("serviceWorker" in navigator)window.addEventListener("load",async()=>{try{const reg=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});reg.update();}catch(err){console.warn("Service worker update failed",err);}});
render();
showCurrentlyWatching(false);
