"use strict";
const games=[];
function registerGame(game){games.push(game)}
const el=id=>document.getElementById(id);
function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
const fr=read("tr-lang","en")==="fr";
const t=(en,french)=>fr?french:en;
const categories={all:t("All games","Tous"),star:t("Favorites","Favoris"),strategy:t("Strategy","Strat�gie"),cards:t("Cards","Cartes"),dice:t("Dice","D�s"),puzzle:t("Puzzles","Casse-t�tes"),property:t("Trading","Commerce")};
let filter="all",sounds=read("tr-sound",false),audio,current,session=0;
const favorites=new Set(read("tr-favs",[]));
const classics=[
 ["deed","Deed & District","Deed & District","property","Buy lots, negotiate trades and build up districts. Choose your rules or play a quick match.","Achetez, n�gociez et construisez des quartiers. Choisissez les r�gles ou jouez une partie rapide."],
 ["lines","Signal Lines","Lignes de signal","strategy","Connect four marks in any direction on a 5 x 5 grid. Block your rival before they finish a line.","Alignez quatre symboles dans une grille de 5 x 5. Bloquez votre rival."],
 ["lights","Lantern Grove","Jardin des lanternes","puzzle","Turn every lantern gold. A tap also flips the four surrounding lights.","Allumez toutes les lanternes. Chaque geste inverse aussi les quatre lumi�res voisines."]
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
const titleOf=g=>t(g.title,g.frTitle);
const rulesOf=g=>t(g.rules,g.frRules);
const stats=g=>read("tr-stats-"+g.id,{played:0,wins:0});
function catalogue(){
 const query=el("search").value.trim().toLowerCase();
 el("library").replaceChildren();
 const art=["? ?","? x ?","? ?","? ?"," ","? ?","� ?","? ?"," ?","? ?","? ","? ?","? ?","? ?","? ?"];
 const hues=["#f4c97d","#a6d6ce","#f3b491","#bdd6ed","#c7dca8","#c6bde0"];
 games.forEach((g,i)=>{
  if(filter==="star"?!favorites.has(g.id):filter!=="all"&&filter!==g.category)return;
  if(![g.title,g.frTitle,categories[g.category]].join(" ").toLowerCase().includes(query))return;
  const item=document.createElement("article");
  item.className="game";
  const st=stats(g);
  item.innerHTML=`<div class="art" aria-hidden="true" style="--tint:${hues[i%6]}"><span>${art[i]}</span></div><button class="star" aria-pressed="${favorites.has(g.id)}">${favorites.has(g.id)?"?":"?"}</button><h3></h3><small></small><p></p><button class="primary">${t("Play","Jouer")}</button>`;
  item.querySelector("h3").textContent=titleOf(g);
  item.querySelector("p").textContent=rulesOf(g);
  item.querySelector("small").textContent=categories[g.category]+(st.played?" � "+st.wins+"/"+st.played+t(" wins"," victoires"):"");
  const star=item.querySelector(".star");
  star.setAttribute("aria-label",t("Favorite ","Favori ")+titleOf(g));
  star.onclick=()=>{if(favorites.has(g.id))favorites.delete(g.id);else favorites.add(g.id);write("tr-favs",[...favorites]);catalogue()};
  item.querySelector(".primary").onclick=()=>openGame(g);
  el("library").append(item);
 });
 if(!el("library").children.length)el("library").textContent=t("No games here yet. Try All games.","Aucun jeu ici. Essayez Tous.");
}
function openGame(g){
 if(g.classic){location.href="classics.html?game="+g.id+"&lang="+t("en","fr");return}
 current=g;session++;
 el("lobby").hidden=true;el("play").hidden=false;
 el("gameTitle").textContent=titleOf(g);el("rules").textContent=rulesOf(g);
 el("options").hidden=false;el("players").hidden=!!g.solo;
 el("arena").replaceChildren();el("end").hidden=true;
 el("resume").hidden=!read("tr-save-"+g.id,null);
 window.scrollTo(0,0);
}
function begin(resume){
 const g=current,id=++session,key="tr-save-"+g.id;
 const past=resume?read(key,null):null;
 const settings=past?.settings||{names:[el("first").value,el("second").value],tokens:[el("one").value,el("two").value],bot:el("opponent").selectedIndex===0,hard:el("difficulty").selectedIndex===1};
 if(settings.tokens[0]===settings.tokens[1])settings.tokens[1]=settings.tokens[0]==="?"?"":"?";
 if(settings.bot&&!past)settings.names[1]=t("Bot","Robot");
 if(!past)write(key,null);
 el("options").hidden=true;el("end").hidden=true;
 const root=document.createElement("div");el("arena").replaceChildren(root);
 const active=()=>id===session;
 g.start({...settings,fr,root,active,sound,saved:past?.state??null,
 save(state){if(active())write(key,{settings,state})},
 finish(winner){
  if(!active())return;
  session++;write(key,null);
  const st=stats(g);st.played++;if(winner===0)st.wins++;
  write("tr-stats-"+g.id,st);
  el("result").textContent=g.solo?(winner===0?t("Puzzle solved!","D�fi r�ussi !"):t("Round over","Manche termin�e")):winner===-1?t("Draw","�galit�"):settings.names[winner]+t(" wins!"," gagne !");
  el("end").hidden=false;sound();
 }});
}
function launch(){
 document.documentElement.lang=t("en","fr");
 const labels={tag:t("FEATURED � 2-6 PLAYERS","A LA UNE � 2 A 6 JOUEURS"),pitch:t("Build a neighborhood, win auctions and trade with friends or bots. Play free on one screen.","Construisez un quartier et n�gociez avec vos amis ou des robots sur le m�me �cran."),featured:t("Play free ","Jouer gratuitement "),title:t("Game shelf","Ludoth�que"),return:t(" All games"," Tous les jeux"),new:t("Start new game","Nouvelle partie"),resume:t("Resume saved game","Reprendre"),again:t("Play again","Rejouer"),preferences:t("Privacy settings","Confidentialit�"),explain:t("Optional advertising is currently inactive. You can store a preference for future ads on this device. No ad or analytics script runs here.","La publicit� est inactive. Enregistrez votre choix pour les annonces futures sur cet appareil. Aucun script publicitaire ou analytique ne fonctionne ici."),reject:t("Decline","Refuser"),allow:t("Allow","Accepter"),lang:t("FR","EN")};
 for(const [id,value] of Object.entries(labels))el(id).textContent=value;
 document.querySelectorAll("footer a").forEach((a,i)=>a.textContent=t(["About","Contact","Privacy","Terms"],["A propos","Contact","Confidentialit�","Conditions"])[i]);
 el("search").placeholder=t("Search games","Rechercher");el("search").setAttribute("aria-label",el("search").placeholder);
 el("search").oninput=catalogue;
 for(const [key,value] of Object.entries(categories)){
  const btn=document.createElement("button");btn.textContent=value;btn.setAttribute("aria-pressed",key===filter);
  btn.onclick=()=>{filter=key;for(const other of el("filters").children)other.setAttribute("aria-pressed",other===btn);catalogue()};
  el("filters").append(btn);
 }
 const city=el("city");city.innerHTML="<span>?</span>";
 for(let i=0;i<24;i++)city.innerHTML+='<i style="--c:'+["#f49f80","#7db3c9","#edc559","#95ad89"][Math.floor(i/3)%4]+'"></i>';
 el("lang").onclick=()=>{write("tr-lang",t("fr","en"));location.href="index.html"};
 function volume(){el("sound").textContent=sounds?t("Sound on","Son activ�"):t("Sound off","Son coup�")}
 volume();el("sound").onclick=()=>{sounds=!sounds;write("tr-sound",sounds);volume();sound()};
 el("featured").onclick=()=>openGame(games[0]);
 el("return").onclick=()=>{session++;el("play").hidden=true;el("lobby").hidden=false;catalogue()};
 el("options").onsubmit=e=>{e.preventDefault();begin(false)};
 el("resume").onclick=()=>begin(true);el("again").onclick=()=>openGame(current);
 el("opponent").setAttribute("aria-label",t("Opponent","Adversaire"));
 el("difficulty").setAttribute("aria-label",t("Difficulty","Difficult�"));
 el("opponent").options[1].textContent=t("Same screen","M�me �cran");
 el("difficulty").options[0].textContent=t("Easy","Facile");
 for(const [i,k] of ["first","second"].entries()){
  el(k).value=t("Player ","Joueur ")+(i+1);el(k).setAttribute("aria-label",el(k).value);
  const select=el(i?"two":"one");select.setAttribute("aria-label",t("Token ","Pion ")+(i+1));
  for(const glyph of ["?","","?","?","","�"])select.add(new Option(glyph,glyph));
  select.selectedIndex=i;
 }
 el("preferences").onclick=()=>el("consent").showModal();
 for(const choice of ["allow","reject"])el(choice).onclick=()=>{write("tr-ads",choice);el("consent").close()};
 catalogue();
}

