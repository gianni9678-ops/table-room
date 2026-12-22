(()=>{
const range=n=>Array.from({length:n},(_,i)=>i);
function reversi(){
 const board=Array(64).fill(-1);
 board[27]=board[36]=1;
 board[28]=board[35]=0;
 function captures(cells,i,p){
  if(cells[i]!==-1)return [];
  const flips=[];
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
   if(!dx&&!dy)continue;
   const line=[];
   let x=i%8+dx,y=Math.floor(i/8)+dy;
   while(x>=0&&x<8&&y>=0&&y<8){
    const j=y*8+x;
    if(cells[j]!==1-p){
     if(cells[j]===p)flips.push(...line);
     break;
    }
    line.push(j);x+=dx;y+=dy;
   }
  }
  return flips;
 }
 function moves(cells,p){
  const legal=[];
  for(let i=0;i<64;i++)if(cells[i]===-1&&captures(cells,i,p).length)legal.push(i);
  return legal;
 }
 function play(cells,i,p){
  const next=cells.slice();
  for(const j of [i,...captures(cells,i,p)])next[j]=p;
  return next;
 }
 const score=(cells,p)=>cells.filter(v=>v===p).length;
 function rate(cells,p){
  const corners=[0,7,56,63];
  const weight=side=>corners.filter(i=>cells[i]===side).length*70+moves(cells,side).length*4+score(cells,side);
  return weight(p)-weight(1-p);
 }
 return {board,moves,play,score,rate};
}
function kalah(){
 const board=Array(14).fill(4);board[6]=board[13]=0;
 const row=p=>range(6).map(i=>i+7*p);
 const moves=(cells,p)=>row(p).filter(i=>cells[i]>0);
 const score=(cells,p)=>cells[6+7*p];
 function play(cells,i,p){
  const next=cells.slice();
  let seeds=next[i];next[i]=0;
  while(seeds){
   i=(i+1)%14;
   if(i===13-7*p)continue;
   next[i]++;seeds--;
  }
  if(row(p).includes(i)&&next[i]===1&&next[12-i]){
   next[6+7*p]+=next[12-i]+1;
   next[i]=next[12-i]=0;
  }
  if(!moves(next,0).length||!moves(next,1).length){
   for(const side of [0,1])for(const slot of row(side)){
    next[6+side*7]+=next[slot];next[slot]=0;
   }
  }
  next.extra=i===6+7*p;
  return next;
 }
 const rate=(cells,p)=>score(cells,p)-score(cells,1-p);
 return {board,moves,play,score,rate};
}
function start(api,isDisk){
 const model=isDisk?reversi():kalah();
 const translate=(a,b)=>api.fr?b:a;
 const s=api.saved||{board:model.board,p:0,note:"",last:-1};
 const bonus=["Extra turn","Tour bonus"],pass=["Opponent passes","L’adversaire passe"];
 // Older saves store the turn message in the language used at the time.
 function turnNote(){
  const message=[bonus,pass].find(pair=>pair.includes(s.note));
  return message?translate(...message):s.note;
 }
 const root=api.root;
 root.innerHTML='<div class="duel-score"></div><p role="status"></p><div class="duel-board"></div><button class="suggest"></button>';
 const grid=root.querySelector(".duel-board");
 grid.tabIndex=-1;
 grid.setAttribute("role","group");
 grid.setAttribute("aria-label",isDisk?translate("Reversi board","Plateau de Reversi"):translate("Mancala board","Plateau de Mancala"));
 grid.classList.add(isDisk?"disks":"pits");
 function position(i){
  if(isDisk)return String.fromCharCode(65+i%8)+(1+Math.floor(i/8));
  if(i===6)return translate("Right store","Réserve de droite");
  if(i===13)return translate("Left store","Réserve de gauche");
  return (i<6?translate("Bottom row, pit ","Rangée du bas, case "):translate("Top row, pit ","Rangée du haut, case "))+
   (i<6?i+1:13-i)+translate(" from the left"," à partir de la gauche");
 }
 const hint=root.querySelector(".suggest");
 hint.textContent=translate("Show a strong move (H)","Suggérer un coup (H)");
 hint.setAttribute("aria-keyshortcuts","H");
 grid.onkeydown=event=>{
  // A held Enter can follow focus to the next player's tile.
  if(event.key==="Enter"&&event.repeat){
   event.preventDefault();
   return;
  }
  if(event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||hint.disabled||!api.active())return;
  if(event.key==="h"||event.key==="H"){
   event.preventDefault();
   if(!event.repeat)hint.click();
  }
 };
 // A forced pass consumes no placement. Only the final disc count decides a finished game.
 function diskValue(board,turn,left,alpha,beta){
  let moves=model.moves(board,turn);
  if(!moves.length){
   turn=1-turn;
   moves=model.moves(board,turn);
   if(!moves.length){
    const margin=model.score(board,s.p)-model.score(board,1-s.p);
    return Math.sign(margin)*1000+margin;
   }
  }
  if(!left)return model.rate(board,s.p);
  const maximize=turn===s.p;
  let best=maximize?-Infinity:Infinity;
  for(const move of moves){
   const score=diskValue(model.play(board,move,turn),1-turn,left-1,alpha,beta);
   if(maximize){best=Math.max(best,score);alpha=Math.max(alpha,best);}
   else{best=Math.min(best,score);beta=Math.min(beta,best);}
   if(alpha>=beta)break;
  }
  return best;
 }
 // Search five sowings normally. With six or fewer seeds in play, search to the final sweep.
 function pitValue(board,turn,left,alpha,beta){
  const margin=model.rate(board,s.p);
  const moves=model.moves(board,turn);
  if(!moves.length)return Math.sign(margin)*1000+margin;
  if(!left)return margin;
  const maximize=turn===s.p;
  let best=maximize?-Infinity:Infinity;
  for(const i of moves){
   const next=model.play(board,i,turn);
   const value=pitValue(next,next.extra?turn:1-turn,left-1,alpha,beta);
   if(maximize){best=Math.max(best,value);alpha=Math.max(alpha,best);}
   else{best=Math.min(best,value);beta=Math.min(beta,best);}
   if(alpha>=beta)break;
  }
  return best;
 }
 function choose(){
  const depth=isDisk&&s.board.filter(v=>v===-1).length<=8?8:2;
  const choices=model.moves(s.board,s.p);
  const remaining=isDisk?0:s.board.reduce((sum,v,i)=>i===6||i===13?sum:sum+v,0);
  // Between deposits, each seed can advance at most five pits.
  const pitDepth=remaining<=6?Infinity:4;
  function evaluate(i,alpha){
   const after=model.play(s.board,i,s.p);
   if(isDisk)return diskValue(after,1-s.p,depth-1,alpha,Infinity);
   return pitValue(after,after.extra?s.p:1-s.p,pitDepth,-Infinity,Infinity);
  }
  // Later moves only need to beat the best score already found.
  let best=-Infinity,pick;
  for(const i of choices){
   const value=evaluate(i,best);
   if(value>best){best=value;pick=i;}
  }
  return pick;
 }
 function take(i){
  if(!api.active()||!model.moves(s.board,s.p).includes(i))return;
  s.board=model.play(s.board,i,s.p);s.last=i;
  if(!s.board.extra)s.p=1-s.p;
  s.note=s.board.extra?translate(...bonus):"";
  if(!model.moves(s.board,s.p).length){
   s.p=1-s.p;s.note=translate(...pass);
  }
  api.sound();draw();
 }
 function draw(){
  const legal=model.moves(s.board,s.p),auto=api.bot&&s.p===1;
  const scores=[0,1].map(p=>model.score(s.board,p));
  root.querySelector(".duel-score").textContent=api.names.map((name,p)=>api.tokens[p]+" "+name+"  "+scores[p]).join("     ·     ");
  root.querySelector("p").textContent=legal.length?[turnNote(),translate("Turn · ","Tour · ")+api.names[s.p]].filter(Boolean).join(" / "):"";
  const keepFocus=document.activeElement===grid;
  grid.replaceChildren();
  const order=isDisk?range(64):[13,12,11,10,9,8,7,6,0,1,2,3,4,5];
  // Mancala's upper row runs in reverse slot order. Follow the displayed pits.
  const playable=order.filter(i=>legal.includes(i));
  const directions=new Map([["ArrowLeft",[-1,0]],["ArrowRight",[1,0]]]);
  if(isDisk){
   directions.set("ArrowUp",[0,-1]);
   directions.set("ArrowDown",[0,1]);
  }
  function navigate(event,i){
   if(!directions.has(event.key)||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||!api.active())return;
   event.preventDefault();
   const [dx,dy]=directions.get(event.key);
   let next=playable[playable.indexOf(i)+dx];
   if(isDisk){
    next=undefined;
    let best=Infinity;
    for(const j of playable){
     const x=j%8-i%8,y=Math.floor(j/8)-Math.floor(i/8);
     const forward=x*dx+y*dy;
     if(forward<=0)continue;
     // Prefer the same row or column, then the closest parallel one.
     const score=Math.abs(x*dy-y*dx)*8+forward;
     if(score<best){best=score;next=j;}
    }
   }
   if(next!==undefined)grid.children[order.indexOf(next)].focus();
  }
  for(const i of order){
   const button=document.createElement("button"),v=s.board[i];
   button.dataset.slot=i;
   button.disabled=auto||!legal.includes(i);
   if(!button.disabled){
    button.setAttribute("aria-keyshortcuts",[...directions.keys()].join(" "));
    button.onkeydown=event=>navigate(event,i);
   }
   button.className=isDisk?(v===0?"gold":v===1?"blue":""):i===6||i===13?"bank":i<6?"gold":"blue";
   button.textContent=isDisk?(v<0?legal.includes(i)?"·":"":api.tokens[v]):String(v);
   const detail=isDisk?(v<0?(legal.includes(i)?translate("legal move","coup possible"):translate("empty","vide")):api.names[v]):
    v+translate(v===1?" seed":" seeds",v>1?" graines":" graine");
   button.setAttribute("aria-label",position(i)+", "+detail);
   if(i===s.last)button.classList.add("last");
   button.onclick=event=>{
    // Keep keyboard focus on the persistent board while the bot plays.
    if(event?.detail===0)grid.focus({preventScroll:true});
    take(i);
   };
   grid.append(button);
  }
  if(keepFocus&&!auto&&legal.length)grid.querySelector("button:not(:disabled)").focus();
  hint.disabled=auto||!legal.length;
  const status=root.querySelector("p"),turnText=status.textContent;
  let suggested;
  hint.onclick=()=>{
   if(hint.disabled||!api.active())return;
   if(!suggested){
    const i=choose(),prefix=translate("Suggested move — ","Coup suggéré — ");
    suggested=grid.querySelector('[data-slot="'+i+'"]');
    suggested.classList.add("suggestion");
    suggested.setAttribute("aria-label",prefix+suggested.getAttribute("aria-label"));
    status.textContent=turnText+" · "+prefix+position(i);
   }
   suggested.focus();
  };
  if(!legal.length){api.finish(Math.sign(scores[0]-scores[1])===0?-1:scores[0]>scores[1]?0:1);return}
  api.save(s);
  if(auto)setTimeout(()=>{if(api.active())take(api.hard?choose():legal[Math.floor(Math.random()*legal.length)])},420);
 }
 draw();
}
registerGame({id:"reversi",title:"Reversi",frTitle:"Reversi",category:"strategy",rules:"Place a disc on a dot to sandwich rival discs in a straight line and flip them. Most discs wins when neither side can move.",frRules:"Encadrez les pions adverses en ligne droite pour les retourner. Quand personne ne peut jouer, la majorité gagne.",start:api=>start(api,true)});
registerGame({id:"kalah",title:"Mancala · Kalah",frTitle:"Mancala · Kalah",category:"strategy",rules:"Gold plays the bottom row toward the right store. Blue plays the top toward the left. Sow one seed per pit, skipping the opposing store. Finish in your store to go again, or in an empty home pit to capture opposite seeds. An empty row ends play. Most seeds wins.",frRules:"Or joue en bas vers la droite et Bleu en haut vers la gauche. Semez une graine par case en sautant la réserve adverse. Terminez dans votre réserve pour rejouer ou dans une case vide de votre côté pour capturer les graines en face. Une rangée vide termine la partie. La majorité gagne.",start:api=>start(api,false)});
})();
