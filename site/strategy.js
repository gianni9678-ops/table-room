(() => {
  const games = [
    {
      id: "frostwalk", title: "Frostwalk", frTitle: "Pas de glace", size: 5,
      rules: "Move your marker to a glowing tile, including diagonally. The ice you leave cracks forever. Trap your rival to win.",
      frRules: "Déplacez votre pion sur une case lumineuse, même en diagonale. La glace cède derrière vous. Bloquez votre rival pour gagner."
    },
    {
      id: "orchards", title: "Orchard Claim", frTitle: "Les vergers", size: 5,
      rules: "Expand from your corner by claiming a numbered plot next to your land, horizontally or vertically. Boxed in? Pick any free plot. Highest harvest total wins.",
      frRules: "Depuis votre coin, prenez une parcelle voisine à l’horizontale ou à la verticale. Si vous êtes bloqué, choisissez une case libre. La plus grande récolte gagne."
    },
    {
      id: "skyworks", title: "Skyworks", frTitle: "Tours jumelles", size: 6,
      rules: "Build on a lit foundation in any column. Gain 1 point for each of your touching neighbors, including diagonals. Score 2 extra on a rooftop. Most points wins.",
      frRules: "Construisez sur une case lumineuse. Chaque voisin de votre couleur vaut 1 point, même en diagonale. Un toit rapporte 2 points de plus. Le meilleur score gagne."
    },
    {
      id: "riverlink", title: "Riverlink", frTitle: "Les deux rives", size: 5,
      rules: "Claim any free crossing. Gold connects top to bottom, blue connects left to right. Link horizontally, vertically or along the ↗ and ↙ diagonals. First bridge wins.",
      frRules: "Prenez une case libre. Reliez le haut et le bas en or, la gauche et la droite en bleu. Les liens suivent les rangées, les colonnes et les diagonales ↗ et ↙. Le premier pont gagne."
    }
  ];
  const css = `
    .tactic-wrap{width:min(100%,460px);margin:auto}
    .tactic-wrap .tactic-grid{display:grid;gap:4px;padding:9px;border-radius:14px;background:#162e37}
    .tactic-grid button{border:1px solid #52656c;min-width:0;border-radius:9px;font:bold clamp(14px,4vw,25px)/1 system-ui;aspect-ratio:1;padding:0;color:#f5fbef;background:#28434c;position:relative}
    .tactic-grid button:disabled{opacity:1;cursor:default}
    .tactic-grid button:not(:disabled){border-color:#98dbcc;background:#345b60;cursor:pointer}
    .tactic-grid button:not(:disabled):hover,.tactic-grid button:focus-visible{background:#3b756b;outline:2px solid #fff}
    .tactic-grid button[data-only]{box-shadow:inset 0 0 0 3px #ffdf95}
    .tactic-grid button[data-side="0"]{background:#ffca70;color:#382701}
    .tactic-grid button[data-side="1"]{background:#91dafb;color:#0d354f}
    .tactic-grid button[data-side="2"]{background:#0e2027;color:#788c91}
    .tactic-grid button[data-last]{box-shadow:inset 0 0 0 3px #fff;animation:tactic-pop .25s ease-out}
    @keyframes tactic-pop{from{transform:scale(.86)}to{transform:scale(1)}}
    @media(prefers-reduced-motion:reduce){.tactic-grid button[data-last]{animation:none}}
    .riverlink button[data-path]{box-shadow:inset 0 0 0 4px #32251c,inset 0 0 0 6px #fff9df}
    .tactic-wrap .riverlink{border-block:5px solid #ffca70;border-inline:5px solid #91dafb}
    .tactic-wrap .tactic-tally{display:flex;gap:6px;margin:10px 0}
    .tactic-tally span{flex:1;overflow-wrap:anywhere;text-align:center;border-radius:8px;padding:8px;background:#ffca70;color:#382701;font-weight:700}
    .tactic-tally span+span{background:#91dafb;color:#0d354f}
    .tactic-wrap p{overflow-wrap:anywhere;font-weight:700;text-align:center}
  `;
  function engine(game) {
    const n = game.size, count = n*n;
    const frost = game.id === "frostwalk", farm = game.id === "orchards";
    const tower = game.id === "skyworks", bridge = game.id === "riverlink";
    const ids = Array.from({length:count}, (_,i)=>i);
    const row = i => Math.floor(i/n), col = i => i%n;
    const neighbors = ids.map(i=>ids.filter(j=>{
      const dx = col(i)-col(j), dy = row(i)-row(j);
      if(i===j || Math.abs(dx)>1 || Math.abs(dy)>1)return false;
      if(farm)return dx*dy===0;
      return !bridge || dx*dy<=0;
    }));
    function initial(){
      const cells = ids.map(()=>-1), yields = ids.map(()=>1+Math.floor(Math.random()*5));
      if(frost || farm){
        cells[0]=0;
        cells[count-1]=1;
      }
      for(let i=0;i<count/2;i++)yields[count-i-1]=yields[i];
      yields[Math.floor(count/2)]=7;
      return {cells,yields,side:0,last:-1,scores:[0,0]};
    }
    function touchesLand(state,i){
      return neighbors[i].some(j=>state.cells[j]===state.side);
    }
    function moves(state){
      const {cells}=state;
      const empty = ids.filter(i=>cells[i]===-1);
      if(tower)return empty.filter(i=>i+n>=count || cells[i+n]!==-1);
      if(bridge)return empty;
      const adjacent=empty.filter(i=>touchesLand(state,i));
      return farm && !adjacent.length ? empty : adjacent;
    }
    function pointsAt(state,i,side){
      if(farm)return state.yields[i];
      return neighbors[i].filter(j=>state.cells[j]===side).length+(row(i)===0?2:0);
    }
    function play(state,i){
      const {side}=state, cells=state.cells.slice(), scores=state.scores.slice();
      if(frost)cells[cells.indexOf(side)]=2;
      if(farm||tower)scores[side]+=pointsAt(state,i,side);
      cells[i]=side;
      return {...state,side:1-side,last:i,cells,scores};
    }
    function distance(state,side,path){
      const parent=path?[]:null;
      const costs=ids.map(()=>Infinity);
      const axis=side===0?row:col;
      const cost=i=>state.cells[i]===side?0:state.cells[i]===-1?1:Infinity;
      const queue=ids.filter(i=>axis(i)===0);
      for(const i of queue)costs[i]=cost(i);
      for(const i of queue){
        for(const j of neighbors[i]){
          const next=costs[i]+cost(j);
          if(next<costs[j]){if(parent)parent[j]=i;costs[j]=next;queue.push(j);}
        }
      }
      const ends=ids.filter(i=>axis(i)===n-1);
      if(path){
        let i=ends.find(i=>costs[i]===0);
        while(i!==undefined){path.add(i);i=parent[i];}
      }
      return Math.min(...ends.map(i=>costs[i]));
    }
    function result(state){
      if(bridge && distance(state,1-state.side)===0)return 1-state.side;
      if(moves(state).length)return null;
      if(frost)return 1-state.side;
      const [a,b]=state.scores;
      return a===b?-1:a>b?0:1;
    }
    function rate(state,side){
      const winner=result(state);
      if(winner!==null)return winner===-1?0:winner===side?10000:-10000;
      if(bridge)return distance(state,1-side)-distance(state,side);
      if(frost)return moves({...state,side}).length-moves({...state,side:1-side}).length;
      return state.scores[side]-state.scores[1-side];
    }
    // Search valuable plots first so weaker replies can be pruned early.
    function finalMargin(state,alpha=-Infinity,beta=Infinity){
      const options=moves(state);
      if(!options.length)return state.scores[state.side]-state.scores[1-state.side];
      if(farm)options.sort((a,b)=>state.yields[b]-state.yields[a]);
      for(const i of options){
        alpha=Math.max(alpha,-finalMargin(play(state,i),-beta,-alpha));
        if(alpha>=beta)break;
      }
      return alpha;
    }
    // Prefer faster wins and delay unavoidable losses in short tactical endings.
    function outcome(state,depth,cache){
      // Within a Riverlink turn, identical boards have the same depth and side.
      const key=cache&&state.cells.join("");
      if(cache?.has(key))return cache.get(key);
      const winner=result(state);
      if(winner!==null)return winner===-1?0:winner===state.side?12-depth:depth-12;
      let best=-Infinity;
      for(const i of moves(state)){
        best=Math.max(best,-outcome(play(state,i),depth+1,cache));
        if(best===11-depth)break;
      }
      cache?.set(key,best);
      return best;
    }
    // Two distinct finishing tiles cannot both be blocked in one turn.
    function fork(state,side){
      if(distance(state,side)!==1||distance(state,1-side)<=1)return false;
      let found=false;
      for(const tile of moves(state)){
        if(result(play({...state,side},tile))!==side)continue;
        if(found)return true;
        found=true;
      }
      return false;
    }
    function shortEnding(state){
      if(!frost)return state.cells.filter(cell=>cell===-1).length<=(tower?10:farm?9:8);
      // Both players leave broken ice behind, so unreachable tiles stay unreachable.
      const reachable=new Set();
      for(const side of [0,1]){
        for(const i of moves({...state,side}))reachable.add(i);
      }
      for(const i of reachable){
        if(reachable.size>10)return false;
        for(const j of neighbors[i])if(state.cells[j]===-1)reachable.add(j);
      }
      return true;
    }
    function choose(state,hard){
      let options=moves(state);
      if(!hard && (bridge || frost)){
        // Keep casual play varied among moves that survive the next reply.
        const safe=[];
        for(const i of options){
          const next=play(state,i);
          if(result(next)===state.side)return i;
          if(!moves(next).some(j=>result(play(next,j))===next.side))safe.push(i);
        }
        if(safe.length)options=safe;
        // Keep every forced crossing available late in casual Riverlink games.
        if(bridge && options.length>1 && shortEnding(state)){
          const cache=new Map();
          const winning=options.filter(i=>outcome(play(state,i),1,cache)<0);
          if(winning.length)options=winning;
        }
        // Two winning crossings guarantee a finish even after one is blocked.
        if(bridge && options.length>1 && distance(state,state.side)===2){
          const forks=options.filter(i=>fork(play(state,i),state.side));
          if(forks.length)options=forks;
        }
        // Avoid giving the opponent two winning crossings when a defense exists.
        if(bridge && options.length>1 && distance(state,1-state.side)===2){
          const defenses=options.filter(i=>{
            const next=play(state,i);
            return !moves(next).some(j=>fork(play(next,j),next.side));
          });
          if(defenses.length)options=defenses;
        }
        // With ten reachable tiles left, avoid forced traps but vary winning routes.
        if(frost && options.length>1 && shortEnding(state)){
          const winning=options.filter(i=>outcome(play(state,i),1)<0);
          if(winning.length)options=winning;
        }
      }
      // Keep casual play varied among moves that preserve a win or draw.
      if(!hard && (farm || tower) && state.cells.filter(cell=>cell===-1).length<=(tower?7:6)){
        const outcomes=options.map(i=>Math.sign(-finalMargin(play(state,i))));
        const bestOutcome=Math.max(...outcomes);
        options=options.filter((_,index)=>outcomes[index]===bestOutcome);
      }
      if(!hard && Math.random()<.55)return options[Math.floor(Math.random()*options.length)];
      const solve=hard && shortEnding(state);
      const cache=solve&&bridge?new Map():null;
      let best=-Infinity,pick;
      for(const i of options){
        const next=play(state,i);
        let score=solve ? ((frost || bridge) ? -outcome(next,1,cache) : -finalMargin(next)) : rate(next,state.side);
        if(hard && bridge && result(next)===state.side)return i;
        if(hard && !solve && result(next)===null){
          if(bridge&&fork(next,state.side))score=5000;
          else {
            const replies=moves(next).map(j=>{
              const reply=play(next,j);
              // Reward a forced trap only if every reply leaves a winning move.
              if(frost && moves(reply).some(k=>result(play(reply,k))===state.side))return 5000;
              return bridge&&fork(reply,next.side)?-5000:rate(reply,state.side);
            });
            score=.1*score+Math.min(...replies);
          }
        }
        score+=Math.random()*.05;
        if(score>best){best=score;pick=i;}
      }
      return pick;
    }
    return {initial,moves,touchesLand,pointsAt,play,result,choose,fork,n,farm,tower,bridge,row,col,distance};
  }
  function start(api,game){
    const model=engine(game);
    const {root,names,tokens,fr}=api;
    let state=api.saved || model.initial();
    root.innerHTML='<style>'+css+'</style><div class="tactic-wrap"><div class="tactic-tally"><span></span><span></span></div><p role="status" aria-atomic="true"></p><div class="tactic-grid"></div></div>';
    const grid=root.querySelector(".tactic-grid");
    grid.classList.add(game.id);
    grid.setAttribute("role","group");
    grid.setAttribute("aria-label",fr?
      "Plateau. Flèches pour se déplacer. Page précédente et Page suivante pour parcourir les coups possibles.":
      "Board. Use arrows to move or Page Up and Page Down to cycle through legal moves.");
    grid.style.gridTemplateColumns="repeat("+model.n+",minmax(0,1fr))";
    const assist=document.createElement("button");
    assist.style.maxWidth="100%";
    assist.style.whiteSpace="normal";
    const hintLabel=fr?"Suggérer un coup (H)":"Suggest move (H)";
    assist.setAttribute("aria-keyshortcuts","H Escape");
    let suggested,originalLabel,hintOrigin;
    function hideHint(){
      const tile=grid.children[suggested];
      tile.classList.remove("suggestion");
      tile.setAttribute("aria-label",originalLabel);
      suggested=undefined;
      assist.textContent=hintLabel;
      hintOrigin.focus();
    }
    assist.onclick=()=>{
      if(assist.disabled||!api.active())return;
      if(suggested!==undefined)return hideHint();
      showHint(assist);
    };
    function hintKey(event,origin){
      if(assist.disabled||!api.active()||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return false;
      if(event.key!=="h"&&event.key!=="H"&&!(event.key==="Escape"&&suggested!==undefined))return false;
      event.preventDefault();
      if(!event.repeat){
        if(suggested===undefined)showHint(origin);
        else hideHint();
      }
      return true;
    }
    assist.onkeydown=event=>{hintKey(event,assist);};
    function showHint(origin){
      if(suggested===undefined){
        hintOrigin=origin;
        suggested=model.choose(state,true);
        const tile=grid.children[suggested];
        const summary=model.tower||model.farm?tile.getAttribute("aria-label"):positionLabel(suggested);
        let outcomeText="";
        if(model.farm || model.tower){
          const total=state.scores[state.side]+model.pointsAt(state,suggested,state.side);
          outcomeText=(fr?" · Total après ce coup · ":" · Total after this move · ")+total+
            ((fr?total<=1:total===1)?" point":" points");
        }
        if(model.bridge){
          const next=model.play(state,suggested);
          if(model.result(next)===state.side){
            outcomeText=fr?" · Chemin gagnant":" · Winning connection";
          }else if(model.distance(state,next.side)===1){
            outcomeText=model.distance(next,next.side)>1
              ?(fr?" · Bloque la victoire immédiate de l’adversaire":" · Blocks an immediate win")
              :(fr?" · L’adversaire peut encore gagner au prochain coup":" · Opponent can still win next turn");
          }else if(model.fork(next,state.side)){
            outcomeText=fr?" · Deux cases gagnantes, victoire garantie au prochain tour":" · Two open crossings guarantee a win next turn";
          }else if(model.distance(next,state.side)===1){
            outcomeText=fr?" · Menace de gagner au prochain tour":" · Threatens a win next turn";
          }
        }
        if(game.id==="frostwalk"){
          const next=model.play(state,suggested), options=model.moves(next);
          const replies=options.length;
          if(!replies)outcomeText=fr?" · Coup gagnant, adversaire bloqué":" · Winning move, opponent trapped";
          else outcomeText=(fr?" · Adversaire · ":" · Opponent · ")+replies+
            (replies===1?(fr?" coup possible":" legal move"):(fr?" coups possibles":" legal moves"));
          if(options.some(i=>model.result(model.play(next,i))===next.side)){
            outcomeText+=fr?" · L’adversaire peut te bloquer au prochain coup":" · Opponent can trap you next move";
          }
        }
        originalLabel=tile.getAttribute("aria-label");
        assist.textContent=(fr?"Masquer l’indice":"Hide hint")+" · "+summary+outcomeText;
        tile.classList.add("suggestion");
        tile.setAttribute("aria-label",(fr?"Coup suggéré · ":"Suggested move · ")+tile.getAttribute("aria-label")+outcomeText);
      }
      grid.children[suggested].focus();
    }
    root.querySelector(".tactic-wrap").append(assist);
    const status=root.querySelector("p");
    status.tabIndex=-1;
    const directions=new Map([["ArrowLeft",[-1,0]],["ArrowRight",[1,0]],["ArrowUp",[0,-1]],["ArrowDown",[0,1]]]);
    function navigate(event,i,available){
      // Focus moves to another legal tile after a turn. A held Enter must not play it.
      if(event.repeat && event.key==="Enter"){
        event.preventDefault();
        return;
      }
      if(!api.active()||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      if(hintKey(event,grid.children[i]))return;
      if(event.key==="PageUp"||event.key==="PageDown"){
        event.preventDefault();
        const step=event.key==="PageDown"?1:-1;
        const index=(available.indexOf(i)+step+available.length)%available.length;
        grid.children[available[index]].focus();
        return;
      }
      if(event.key==="Home"||event.key==="End"){
        event.preventDefault();
        const index=event.key==="Home"?0:available.length-1;
        grid.children[available[index]].focus();
        return;
      }
      if(!directions.has(event.key))return;
      event.preventDefault();
      const [dx,dy]=directions.get(event.key);
      let next=i,best=Infinity;
      for(const j of available){
        const x=model.col(j)-model.col(i),y=model.row(j)-model.row(i);
        const forward=x*dx+y*dy;
        if(forward<=0)continue;
        // Prefer the same row or column, then the closest parallel one.
        const score=Math.abs(x*dy-y*dx)*model.n+forward;
        if(score<best){best=score;next=j;}
      }
      if(next!==i)grid.children[next].focus();
    }
    function take(i,origin){
      if(!api.active() || !model.moves(state).includes(i))return;
      state=model.play(state,i);
      api.sound();
      draw(origin);
    }
    function positionLabel(i){
      return (fr?"Ligne ":"Row ")+(model.row(i)+1)+(fr?", colonne ":", column ")+(model.col(i)+1);
    }
    function draw(origin){
      assist.textContent=hintLabel;
      const winner=model.result(state), auto=api.bot && state.side===1;
      const available=model.moves(state);
      const only=!auto&&winner===null&&available.length===1?available[0]:null;
      const path=model.bridge && winner!==null && winner>=0?new Set():null;
      if(path)model.distance(state,winner,path);
      const direction=side=>fr?(side?"de gauche à droite":"de haut en bas"):(side?"left to right":"top to bottom");
      assist.disabled=auto||winner!==null;
      root.querySelectorAll(".tactic-tally span").forEach((el,i)=>{
        const detail=model.bridge?(i?" ↔":" ↕"):model.tower||model.farm?" · "+state.scores[i]:"";
        el.textContent=tokens[i]+" "+names[i]+detail;
      });
      let message;
      if(winner===null){
        message=(fr?"Au tour de ":"Turn · ")+names[state.side]+" · "+available.length+(available.length===1?(fr?" coup possible":" legal move"):(fr?" coups possibles":" legal moves"));
        if(only!==null)message+=" · "+positionLabel(only);
        if(model.farm&&!auto&&!available.some(i=>model.touchesLand(state,i))){
          message+=fr?" · Aucune parcelle voisine libre. Choisissez toute autre case libre.":" · No open plots next to yours. Choose any free plot.";
        }
        if(model.tower&&!auto&&available.some(i=>model.row(i)===0)){
          message+=fr?" · Rangée du haut, bonus de 2 points inclus":" · Top row includes a 2-point bonus";
        }
        if(model.bridge)message+=" · "+direction(state.side);
      }else if(path){
        message=names[winner]+(fr?" gagne ! Chemin ":" wins! Path ")+direction(winner);
      }else if(model.tower||model.farm){
        const [a,b]=state.scores,margin=Math.abs(a-b);
        const score=Math.max(a,b)+"–"+Math.min(a,b);
        const unit=margin===1?" point":" points";
        message=winner<0?(fr?"Égalité · ":"Draw · ")+score:
          names[winner]+(fr?" gagne par ":" wins by ")+margin+unit+" · "+score;
      }else{
        message=winner<0?(fr?"Égalité":"Draw"):names[winner]+(fr?" gagne !":" wins!");
      }
      if((winner!==null || !auto) && state.last>=0){
        message+=" · "+names[1-state.side]+(fr?" a joué · ":" played · ")+positionLabel(state.last);
        if(model.farm||model.tower){
          const points=model.pointsAt(state,state.last,1-state.side);
          message+=" · +"+points+((fr?points<=1:points===1)?" point":" points");
        }
      }
      status.textContent=message;
      suggested=undefined;
      grid.replaceChildren();
      let tabStop;
      state.cells.forEach((owner,i)=>{
        const button=document.createElement("button");
        button.type="button";
        if(i===only)button.dataset.only="";
        button.dataset.side=String(owner);
        if(state.last===i)button.dataset.last="";
        const marker=owner===2?"×":owner>=0?tokens[owner]:model.farm?state.yields[i]:available.includes(i)?"·":"";
        const preview=model.tower && !auto && winner===null && available.includes(i);
        const bonus=preview&&model.row(i)===0
          ? (fr?" dont 2 points de bonus pour le toit":" including 2 rooftop bonus points") : "";
        const gain=preview?model.pointsAt(state,i,state.side):null;
        button.textContent=preview?"+"+gain:marker;
        const position=positionLabel(i);
        const detail=owner===2?(fr?"Glace brisée":"Broken ice"):owner>=0?names[owner]:
          preview?(fr?"Gain de ":"Gain of ")+gain+((fr?gain<=1:gain===1)?" point":" points")+bonus:
          model.farm?(fr?"Récolte ":"Harvest ")+marker:(fr?"Case libre":"Empty");
        const linked=path?.has(i);
        if(linked)button.dataset.path="";
        button.setAttribute("aria-label",position+" · "+(i===only?(fr?"Seul coup possible · ":"Only legal move · "):"")+detail+(state.last===i?(fr?" · Dernier coup":" · Last move"):"")+(linked?(fr?" · Chemin gagnant":" · Winning path"):""));
        button.disabled=winner!==null || auto || !available.includes(i);
        if(!button.disabled){
          // One Tab stop per board, including after hints and bot replies.
          tabStop??=button;
          button.tabIndex=button===tabStop?0:-1;
          button.onfocus=()=>{
            tabStop.tabIndex=-1;
            tabStop=button;
            button.tabIndex=0;
          };
          button.setAttribute("aria-keyshortcuts","ArrowLeft ArrowRight ArrowUp ArrowDown Home End PageUp PageDown H Escape");
          button.onkeydown=event=>navigate(event,i,available);
        }
        button.onclick=event=>take(i,event?.detail===0?i:undefined);
        grid.append(button);
      });
      if(winner!==null){
        api.finish(winner);
        if(origin!==undefined && document.activeElement!==status)status.focus();
        return;
      }
      api.save(state);
      if(origin!==undefined){
        if(auto)status.focus();
        else if(available.length){
          const distance=i=>Math.abs(model.row(i)-model.row(origin))+Math.abs(model.col(i)-model.col(origin));
          const nearest=available.reduce((a,b)=>distance(b)<distance(a)?b:a);
          grid.children[nearest].focus();
        }
      }
      if(auto)setTimeout(()=>{
        if(api.active())take(model.choose(state,api.hard),document.activeElement===status?origin:undefined);
      },380);
    }
    draw();
  }
  for(const game of games)registerGame({...game,category:"strategy",start:api=>start(api,game)});
})();
