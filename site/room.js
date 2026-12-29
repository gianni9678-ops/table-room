"use strict";
const games=[];
function registerGame(game){games.push(game)}
const el=id=>document.getElementById(id);
function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
const fr=read("tr-lang","en")==="fr";
const t=(en,french)=>fr?french:en;
const categoryLabels={all:["All games","Tous"],saved:["Saved games","Sauvegardes"],star:["Favorites","Favoris"],strategy:["Strategy","Stratégie"],cards:["Cards","Cartes"],dice:["Dice","Dés"],puzzle:["Puzzles","Casse-têtes"],property:["Trading","Commerce"]};
const categories=Object.fromEntries(Object.entries(categoryLabels).map(([id,labels])=>[id,t(...labels)]));
let filter="all",sounds=read("tr-sound",false),audio,current,lastSettings,roundTimer,session=0;
const favorites=new Set();
syncFavorites();
const classics=[
 ["deed","Deed & District","Deed & District","property","Buy lots, negotiate trades and build up districts. Choose your rules or play a quick match.","Achetez, négociez et construisez des quartiers. Choisissez les règles ou jouez une partie rapide."],
 ["lines","Signal Lines","Lignes de signal","strategy","Connect four marks in any direction on a 5 × 5 grid. Block your rival before they finish a line.","Alignez quatre symboles dans une grille de 5 × 5. Bloquez votre rival."],
 ["lights","Lantern Grove","Jardin des lanternes","puzzle","Turn every lantern gold. A tap also flips the four surrounding lights.","Allumez toutes les lanternes. Chaque geste inverse aussi les quatre lumières voisines."]
];
for(const [id,title,frTitle,category,rules,frRules] of classics)registerGame({id,title,frTitle,category,rules,frRules,classic:true});
function sound(){
 if(!sounds||!window.AudioContext)return;
 audio??=new AudioContext();
 const tone=audio.createOscillator(),volume=audio.createGain();
 tone.frequency.value=520;
 volume.gain.setValueAtTime(.05,audio.currentTime);
 volume.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.13);
 tone.connect(volume).connect(audio.destination);tone.start();tone.stop(audio.currentTime+.14);
}
const titleOf=g=>t(...gameNames[g.id]);
const normalizeSearch=value=>value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const rulesOf=g=>t(g.rules,g.frRules);
const stats=g=>{
 const saved=read("tr-stats-"+g.id,{});
 const st=typeof saved==="object"&&!Array.isArray(saved)?saved:{};
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 if(!valid(st.wins))st.wins=0;
 if(!valid(st.played))st.played=st.wins;
 st.wins=Math.min(st.wins,st.played);
 for(const key of ["bestEasy","bestHard"])if(!valid(st[key]))delete st[key];
 return st;
};
const shelfSaves=new Map();
function syncFavorites(){
 let stored;
 try{stored=JSON.parse(localStorage.getItem("tr-favs"))??[]}catch{return null}
 if(!Array.isArray(stored))return null;
 const next=new Set(stored);
 if(next.size===favorites.size&&stored.every(id=>favorites.has(id)))return false;
 favorites.clear();
 for(const id of next)favorites.add(id);
 return true;
}
function refreshShelf(key){
 const starsChanged=(key===null||key==="tr-favs")&&syncFavorites();
 if(el("lobby").hidden)return;
 const changed=games.some(g=>(key===null||key===saveKey(g))&&shelfSaves.get(g.id)!==hasSavedRound(g));
 if(!changed&&!starsChanged)return;
 const active=document.activeElement;
 const card=active?.closest("#library .game");
 const selector=active?.matches(".star")?".star":active?.matches(".card-actions button:not(.primary)")?".card-actions button:not(.primary)":".primary";
 const shelf=el("library");
 const inside=shelf.contains(active);
 const slot=card?Array.from(shelf.children).indexOf(card):0;
 catalogue();
 if(inside){
  const next=card&&cardFor({id:card.dataset.game});
  const retained=next?.querySelector(selector)||next?.querySelector(".primary");
  if(retained)retained.focus({preventScroll:true});
  else{
   // Stay near the removed card, or offer Show all games on an empty shelf.
   const nearby=shelf.children[slot]||shelf.lastElementChild;
   const target=nearby?.querySelector(".primary")||nearby?.querySelector("button");
   target?.focus();
  }
 }
}
function catalogue(){
 const words=normalizeSearch(el("search").value.trim()).split(/\s+/).filter(Boolean);
 el("library").replaceChildren();
 const art=["⚄ ⚂","● × ●","☀ ✧","❄ ◆","♣ ♣","▥ ▧","≈ ◆","⚀ ⚅","♠ ♡","☁ ◆","♢ ♣","◐ ◒","◈ ◇","✶ ✶","▤ ▥","● ◯","⁙ ⁙"];
 const hues=["#f4c97d","#a6d6ce","#f3b491","#bdd6ed","#c7dca8","#c6bde0"];
 games.forEach((g,i)=>{
  const resumable=hasSavedRound(g);
  shelfSaves.set(g.id,resumable);
  if(filter==="saved"?!resumable:filter==="star"?!favorites.has(g.id):filter!=="all"&&filter!==g.category)return;
  const searchText=normalizeSearch([...gameNames[g.id],g.title,g.frTitle,...categoryLabels[g.category]].join(" "));
  if(!words.every(word=>words.length===1&&word==="des"?g.category==="dice":searchText.includes(word)))return;
  const item=document.createElement("article");
  item.className="game";item.dataset.game=g.id;
  const st=stats(g);
  item.innerHTML=`<div class="art" aria-hidden="true" style="--tint:${hues[i%6]}"><span>${g.art||art[i]}</span></div><button class="star" aria-pressed="${favorites.has(g.id)}">${favorites.has(g.id)?"★":"☆"}</button><h3></h3><small></small><p></p><button class="primary">${t("Play","Jouer")}</button>`;
  item.querySelector("h3").textContent=titleOf(g);
  item.querySelector("p").textContent=rulesOf(g);
  item.querySelector("small").textContent=categories[g.category]+(st.played?" · "+st.wins+"/"+st.played+t(" wins"," victoires"):"");
  const star=item.querySelector(".star");
  star.setAttribute("aria-label",t("Favorite ","Favori ")+titleOf(g));
  const wasFavorite=favorites.has(g.id);
  let warning;
  star.onclick=()=>{
   const readable=syncFavorites()!==null;
   const next=new Set(favorites);
   if(wasFavorite)next.delete(g.id);
   else next.add(g.id);
   if(!readable||!write("tr-favs",[...next])){
    if(!warning){
     warning=document.createElement("p");
     warning.setAttribute("role","alert");
     item.append(warning);
    }
    warning.textContent=t("Couldn’t update favorites. Check browser storage and try the star again.","Impossible de modifier les favoris. Vérifiez le stockage du navigateur et réessayez avec l’étoile.");
    return;
   }
   if(wasFavorite)favorites.delete(g.id);
   else favorites.add(g.id);
   catalogue();
   (cardFor(g)?.querySelector(".star")||el("filters").querySelector('[aria-pressed="true"]')).focus({preventScroll:true});
  };
  const play=item.querySelector(".primary");
  play.onclick=()=>openGame(g);
  if(resumable) {
   play.textContent=t("Continue","Reprendre");
   play.onclick=()=>openGame(g,true);
   const settings=document.createElement("button");
   settings.type="button";settings.textContent=t("Game options","Options");
   settings.onclick=()=>openGame(g);
   const actions=document.createElement("div");
   actions.className="card-actions";
   actions.append(play);if(!g.arcade)actions.append(settings);
   item.append(actions);
  }
  play.setAttribute("aria-label",play.textContent+" · "+titleOf(g));
  el("library").append(item);
 });
 const count=el("library").children.length;
 el("shelf-count").textContent=" · "+count;
 if(!count){
  const panel=document.createElement("div"),note=document.createElement("p"),reset=document.createElement("button");
  panel.style.gridColumn="1 / -1";
  note.setAttribute("role","status");
  note.textContent=words.length?t("No matches. Try another name or clear your filters.","Aucun résultat. Essayez un autre nom ou effacez les filtres."):
   filter==="saved"?t("No saved games on this device yet.","Aucune partie sauvegardée sur cet appareil."):
   t("Tap a star to add a favorite.","Touchez une étoile pour ajouter un favori.");
  reset.type="button";
  reset.textContent=t("Show all games","Voir tous les jeux");
  reset.onclick=()=>{el("search").value="";el("filters").firstElementChild.click();el("filters").firstElementChild.focus()};
  panel.append(note,reset);
  el("library").append(panel);
 }
}
function saveKey(g){
 if(g.arcade)return "tr-arcade-"+g.arcade;
 if(!g.classic)return "tr-save-"+g.id;
 return g.id==="deed"?"deed-district-v1":"tr-round-"+g.id;
}
function intactRound(g,p){
 const pair=a=>Array.isArray(a)&&a.length===2&&a.every(x=>typeof x==="string")
 return !!p&&typeof p.state==="object"&&p.state!==null&&pair(p.settings?.names)&&pair(p.settings.tokens)&&
 (!g.valid||g.valid(p.state,p.settings.hard))
}
function hasSavedRound(g){
 const saved=read(saveKey(g),null);
 if(g.arcade)return g.arcadeValid(saved);if(!g.classic)return intactRound(g,saved);
 return !!saved&&!saved.finished&&saved.phase!=="done";
}
function cardFor(g){return Array.from(el("library").children).find(card=>card.dataset.game===g.id)}
function focusHeading(id){
 const target=el(id);
 target.tabIndex=-1;
 target.focus({preventScroll:true});
}
function openGame(g,resume=false){
 if(g.arcade){location.href="arcade.html?game="+g.arcade+"&lang="+t("en","fr");return}
 if(g.classic){location.href="classics.html?game="+g.id+"&lang="+t("en","fr");return}
 current=g;session++;clearTimeout(roundTimer);
 el("lobby").hidden=true;el("play").hidden=false;
 el("gameTitle").textContent=titleOf(g);el("rules").textContent=rulesOf(g);
 el("options").hidden=false;el("players").hidden=!!g.solo;
 el("arena").replaceChildren();el("end").hidden=true;
 el("resume").hidden=!hasSavedRound(g);
 el("opponent").onchange();
 focusHeading("gameTitle");window.scrollTo(0,0);
 if(resume)begin(true);
}
function begin(resume,reuseSettings=false){
 const g=current,key="tr-save-"+g.id;
 const prior=read(key,null)
 let damaged=false
 try{
  const raw=localStorage.getItem(key)
  damaged=raw!==null&&raw!=="null"&&!intactRound(g,prior)
  if(damaged){
   if(resume||!confirm(t("Damaged save. Keep a backup and start over?","Sauvegarde endommagée. Garder une copie et recommencer ?")))return
   localStorage.setItem(key+"-backup-"+Date.now(),raw)
  }
 }catch{
  if(damaged){alert(t("Backup failed. Original kept.","Copie impossible. Original conservé."));return}
 }
 const past=resume?prior:null;
 if(resume && (past?.state==null || !Array.isArray(past.settings?.tokens) || !Array.isArray(past.settings?.names))){
  const notice=document.createElement("p");
  notice.tabIndex=-1;
  notice.textContent=t("Couldn’t load this save. Try Resume again or start a new game.","Impossible de charger cette sauvegarde. Réessayez avec Reprendre ou commencez une nouvelle partie.");
  el("resume").hidden=false;
  el("arena").replaceChildren(notice);
  notice.focus();
  return;
 }
 clearTimeout(roundTimer);
 const id=++session;
 const settings=past?.settings||(reuseSettings?lastSettings:null)||{names:[el("first").value,el("second").value],tokens:[el("one").value,el("two").value],bot:el("opponent").selectedIndex===0,hard:!el("difficulty").hidden&&el("difficulty").selectedIndex===1};
 if(settings.tokens[0]===settings.tokens[1])settings.tokens[1]=settings.tokens[0]==="●"?"▲":"●";
 if(settings.bot&&!past&&!reuseSettings)settings.names[1]=t("Bot","Robot");
 lastSettings=settings;
 // Keep display labels separate from the names in saved rounds.
 const names=[0,1].map(i=>{
  const raw=settings.names[i];
  const fallback=i===1&&settings.bot?t("Bot","Robot"):t("Player ","Joueur ")+(i+1);
  return typeof raw==="string"&&raw.trim()?raw.trim():fallback;
 });
 const nameKey=name=>name.normalize().toLowerCase().replace(/\s+/g," ");
 if(nameKey(names[0])===nameKey(names[1])){
  names[0]+=" (1)";
  if(!settings.bot)names[1]+=" (2)";
 }
 // Let the first successful save replace the previous round in one write.
 // Clearing it first loses the recoverable save if storage is full.
 el("options").hidden=true;el("end").hidden=true;
 const root=document.createElement("div");
 const tools=document.createElement("div");
 tools.className="round-tools";
 const reset=document.createElement("button");
 reset.textContent=t("Restart","Recommencer");
 reset.onclick=()=>{if(confirm(t("Start a fresh round?","Recommencer la partie ?")))begin(false,true)};
 const options=document.createElement("button");
 options.textContent=t("Game options","Options");
 options.onclick=()=>openGame(g);
 const buttons=document.createElement("div");
 buttons.className="card-actions";
 buttons.append(options,reset);
 const elapsed=document.createElement("span");
 const started=Date.now()-(past?.elapsed||0);
 function tick(){
  const seconds=Math.floor((Date.now()-started)/1000);
  elapsed.textContent=Math.floor(seconds/60)+" min "+String(seconds%60).padStart(2,"0")+" s";
  if(id===session)roundTimer=setTimeout(tick,1000);
 }
 tick();
 tools.append(elapsed,buttons);
 el("arena").replaceChildren(tools,root);
 focusHeading("gameTitle");window.scrollTo(0,0);
 const active=()=>id===session;
 const saveWarning=document.createElement("p");
 saveWarning.setAttribute("role","alert");
 saveWarning.hidden=true;
 tools.after(saveWarning);
 g.start({...settings,names,fr,root,active,sound,saved:past?.state??null,
 save(state){
  if(!active())return;
  const saved=write(key,{settings,state,elapsed:Date.now()-started});
  if(!saved&&saveWarning.hidden){
   saveWarning.hidden=false;
   saveWarning.textContent=t("Couldn’t save this round. Keep this tab open and stay in the game to avoid losing progress.","Impossible de sauvegarder la partie. Gardez cet onglet ouvert et restez dans la partie pour éviter de perdre votre progression.");
  }else if(saved)saveWarning.hidden=true;
 },
 finish(winner,{assisted=false}={}){
  if(!active())return;
  session++;saveWarning.hidden=true;clearTimeout(roundTimer);tick();
  const cleared=write(key,null);
  const st=stats(g);st.played++;if(winner===0)st.wins++;
  const duration=Date.now()-started;
  let bestText="";
  if(g.solo&&winner===0&&!assisted){
   const best=settings.hard?"bestHard":"bestEasy";
   st[best]=Math.min(st[best]??Infinity,duration);
   bestText=t(" · Best "," · Record ")+Math.floor(st[best]/1000)+" s";
  }
  const recorded=write("tr-stats-"+g.id,st);
  if(recorded)elapsed.textContent+=bestText;
  if(!cleared||!recorded){
   const warnings=[];
   if(!recorded)warnings.push(t("This round didn’t count toward your saved stats.","Cette partie n’a pas été enregistrée dans vos statistiques."));
   if(!cleared)warnings.push(t("An older save may still appear under Saved games.","Une ancienne sauvegarde peut encore apparaître dans Sauvegardes."));
   saveWarning.textContent=warnings.join(" ");
   saveWarning.hidden=false;
  }
  el("result").textContent=g.solo?(winner===0?t("Puzzle solved!","Défi réussi !"):t("Round over","Manche terminée")):winner===-1?t("Draw","Égalité"):names[winner]+t(" wins!"," gagne !");
  el("end").hidden=false;sound();
  // Let the final board render settle before moving focus to the result.
  const finishedSession=session;
  queueMicrotask(()=>{
   if(session!==finishedSession||el("end").hidden||document.hidden)return;
   const focused=document.activeElement;
   if(focused&&focused!==document.body&&!el("arena").contains(focused))return;
   focusHeading("result");
   el("end").scrollIntoView?.({block:"nearest"});
  });
 }});
}
function launch(){
 document.documentElement.lang=t("en","fr");
 const labels={tag:t("FEATURED · 2–6 PLAYERS","À LA UNE · 2 À 6 JOUEURS"),pitch:t("Build a neighborhood, win auctions and trade with friends or bots. Play free on one screen.","Construisez un quartier et négociez avec vos amis ou des robots sur le même écran."),featured:t("Play free →","Jouer gratuitement →"),title:t("Game shelf","Ludothèque"),return:t("← All games","← Tous les jeux"),new:t("Start new game","Nouvelle partie"),resume:t("Resume saved game","Reprendre"),again:t("Play again","Rejouer"),preferences:t("Privacy settings","Confidentialité"),explain:t("Optional advertising is currently inactive. You can store a preference for future ads on this device. No ad or analytics script runs here.","La publicité est inactive. Enregistrez votre choix pour les annonces futures sur cet appareil. Aucun script publicitaire ou analytique ne fonctionne ici."),reject:t("Decline","Refuser"),allow:t("Allow","Accepter"),lang:t("FR","EN")};
 for(const [id,value] of Object.entries(labels))el(id).textContent=value;
 document.querySelectorAll("footer a").forEach((a,i)=>a.textContent=t(["About","Contact","Privacy","Terms"],["À propos","Contact","Confidentialité","Conditions"])[i]);
 el("search").placeholder=t("Search games","Rechercher");el("search").setAttribute("aria-label",el("search").placeholder);
 const total=document.createElement("span");
 total.id="shelf-count";
 el("title").setAttribute("aria-live","polite");
 el("title").setAttribute("aria-atomic","true");
 el("title").append(total);
 el("search").oninput=catalogue;
 for(const [key,value] of Object.entries(categories)){
  const btn=document.createElement("button");btn.textContent=value;btn.setAttribute("aria-pressed",key===filter);
  btn.onclick=()=>{filter=key;for(const other of el("filters").children)other.setAttribute("aria-pressed",other===btn);catalogue()};
  el("filters").append(btn);
 }
 const city=el("city");city.innerHTML="<span>♜</span>";
 for(let i=0;i<24;i++)city.innerHTML+='<i style="--c:'+["#f49f80","#7db3c9","#edc559","#95ad89"][Math.floor(i/3)%4]+'"></i>';
 el("lang").onclick=()=>{write("tr-lang",t("fr","en"));location.href="index.html"};
 function volume(){el("sound").textContent=sounds?t("Sound on","Son activé"):t("Sound off","Son coupé")}
 volume();el("sound").onclick=()=>{sounds=!sounds;write("tr-sound",sounds);volume();sound()};
 el("featured-title").textContent=titleOf(games[0]);
 el("featured").onclick=()=>openGame(games[0]);
 el("return").onclick=()=>{
  session++;clearTimeout(roundTimer);
  el("play").hidden=true;el("lobby").hidden=false;catalogue();
  // A finished game disappears from Saved. Avoid opening the phone keyboard.
  const shelf=el("library");
  const target=cardFor(current)?.querySelector(".primary")||
   shelf.querySelector(".primary")||shelf.querySelector("button")||el("filters").firstElementChild;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"center"});
 };
 function startFresh(reuseSettings){
  if(hasSavedRound(current)&&!confirm(t("Replace your saved game with a new round?","Remplacer votre sauvegarde par une nouvelle partie ?")))return;
  begin(false,reuseSettings);
 }
 el("options").onsubmit=e=>{e.preventDefault();startFresh(false)};
 el("resume").onclick=()=>begin(true);
 el("again").onclick=()=>startFresh(true);
 el("result-settings").textContent=t("Game options","Options");
 el("result-settings").onclick=()=>openGame(current);
 const shelfButton=document.createElement("button");
 shelfButton.type="button";
 shelfButton.textContent=el("return").textContent;
 shelfButton.onclick=el("return").onclick;
 shelfButton.style.display="block";
 shelfButton.style.marginTop="12px";
 el("result-settings").after(shelfButton);
 el("opponent").setAttribute("aria-label",t("Opponent","Adversaire"));
 el("difficulty").setAttribute("aria-label",t("Difficulty","Difficulté"));
 el("opponent").options[1].textContent=t("Same screen","Même écran");
 el("difficulty").options[0].textContent=t("Easy","Facile");
 for(const [i,k] of ["first","second"].entries()){
  el(k).value=t("Player ","Joueur ")+(i+1);el(k).setAttribute("aria-label",el(k).value);
  const select=el(i?"two":"one");select.setAttribute("aria-label",t("Token ","Pion ")+(i+1));
  for(const [glyph,name] of [
   ["●",t("Circle","Cercle")],["▲","Triangle"],["★",t("Star","Étoile")],
   ["◆",t("Diamond","Losange")],["♥",t("Heart","Cœur")],["■",t("Square","Carré")]
  ]){
   const option=new Option(glyph,glyph);
   option.setAttribute("aria-label",name);
   select.add(option);
  }
  select.selectedIndex=i;
 }
 el("opponentLabel").textContent=t("Opponent ","Adversaire ");
 el("opponent").options[0].textContent=t("Bot","Robot");
 const botLabel=document.createElement("span");
 botLabel.textContent=t("Bot token","Pion du robot");
 el("two").before(botLabel);
 const tokenNotice=document.createElement("span");
 tokenNotice.setAttribute("role","status");
 el("players").append(tokenNotice);
 el("opponent").onchange=()=>{
  tokenNotice.textContent="";
  botLabel.hidden=el("opponent").selectedIndex!==0;
  const bot=el("opponent").selectedIndex===0;
  el("two").setAttribute("aria-label",bot?botLabel.textContent:t("Token 2","Pion 2"));
  el("second").disabled=bot||!!current?.solo;
  el("first").disabled=!!current?.solo;
  el("second").hidden=bot;
  el("difficulty").hidden=!bot&&!current?.solo;
 };
 for(const id of ["one","two"]){
  el(id).onchange=()=>{
   const other=el(id==="one"?"two":"one");
   if(other.value!==el(id).value){
    tokenNotice.textContent="";
    return;
   }
   other.selectedIndex=(el(id).selectedIndex+1)%other.options.length;
   const shape=other.options[other.selectedIndex].getAttribute("aria-label");
   const player=id==="two"?t("Player 1","Joueur 1"):botLabel.hidden?t("Player 2","Joueur 2"):t("Bot","Robot");
   tokenNotice.textContent=t("Duplicate token. New shape for ","Pion en double. Nouvelle forme pour ")+player+" — "+shape+" "+other.value+".";
  };
 }
 el("preferences").onclick=()=>el("consent").showModal();
 for(const choice of ["allow","reject"])el(choice).onclick=()=>{write("tr-ads",choice);el("consent").close()};
 window.addEventListener("storage",event=>refreshShelf(event.key));
 window.addEventListener("pageshow",event=>{if(event.persisted)refreshShelf(null)});
 catalogue();
}
