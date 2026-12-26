(() => {
  const range = n => Array.from({length:n}, (_,i)=>i);
  const pick = items => items[Math.floor(Math.random()*items.length)];
  function mix(items){
    for(let end=items.length-1;end>0;end--){
      const j=Math.floor(Math.random()*(end+1));
      [items[end],items[j]]=[items[j],items[end]];
    }
    return items;
  }
  const signs = ["◆","●","▲","★","☀","♣","♥","✚","☂","♫","✿","☾"];
  function game(id,title,frTitle,rules,frRules,play){
    registerGame({id,title,frTitle,rules,frRules,solo:true,category:"puzzle",start(api){
      const t=(en,fr)=>api.fr?fr:en;
      const root=api.root;
      root.innerHTML=`<style>
        .solo-pz{width:min(100%,510px);margin:14px auto;line-height:1.4;text-align:center}
        .solo-pz .pz-status{border-radius:10px;padding:12px;background:#203d40;color:#fff5dc;font-weight:650;margin:10px 0}
        /* Reserve room for translated feedback so the next tap stays on target. */
        .solo-pz:is([data-puzzle="ridge-post"],[data-puzzle="vault-echo"],[data-puzzle="twin-orbit"]){container-type:inline-size}
        :is([data-puzzle="vault-echo"],[data-puzzle="twin-orbit"]) .pz-status{display:grid;align-items:center;overflow-wrap:anywhere;min-height:calc(24px + 2.8em)}
        [data-puzzle="ridge-post"] .pz-status{display:grid;align-items:center;overflow-wrap:anywhere;box-sizing:border-box}
        @container (max-width:26em){
          [data-puzzle="ridge-post"] .pz-status{min-height:calc(24px + 2.8em)}
        }
        @container (max-width:16em){
          [data-puzzle="ridge-post"] .pz-status{min-height:calc(24px + 4.2em)}
        }
        @container (max-width:29em){
          [data-puzzle="twin-orbit"] .pz-status{min-height:calc(24px + 4.2em)}
        }
        @container (max-width:21em){
          [data-puzzle="twin-orbit"] .pz-status{min-height:calc(24px + 5.6em)}
        }
        @container (max-width:16em){
          [data-puzzle="twin-orbit"] .pz-status{min-height:calc(24px + 7em)}
        }
        [data-puzzle="vault-echo"] .pz-status{min-height:calc(24px + 4.2em)}
        @container (max-width:26em){
          [data-puzzle="vault-echo"] .pz-status{min-height:calc(24px + 5.6em)}
        }
        @container (max-width:20em){
          [data-puzzle="vault-echo"] .pz-status{min-height:calc(24px + 7em)}
        }
        @container (max-width:16em){
          [data-puzzle="vault-echo"] .pz-status{min-height:calc(24px + 8.4em)}
        }
        .solo-pz .pz-grid{display:grid;gap:clamp(3px,1vw,7px);padding:10px;background:#d7e1d6;border-radius:15px}
        .solo-pz button{cursor:pointer;color:#173e37;background:#fffbf1;border:1px solid #99ac9b;padding:9px;border-radius:9px;font:650 15px/1.1 system-ui;min-width:0}
        .solo-pz .pz-grid button{padding:1px;aspect-ratio:1;font-size:clamp(15px,4.6vw,26px)}
        .solo-pz button.pz-on{background:#246357;color:white;border-color:#256356}
        .solo-pz button.pz-tip{background:#ffd177;border-color:#b37819;color:#372611}
        .solo-pz button.pz-mark{background:#c6d6ea;color:#193462}
        .solo-pz button:disabled{opacity:1;cursor:default}
        .solo-pz button:enabled:hover{box-shadow:inset 0 0 0 2px #b37229}
        .solo-pz button:enabled:active{transform:scale(.94)}
        .solo-pz .pz-actions{display:flex;justify-content:center;gap:7px;flex-wrap:wrap;margin:10px 0}
        .solo-pz .pz-history{background:#f1ede2;color:#173e37;border-radius:8px;max-height:185px;overflow:auto}
        .solo-pz .pz-history div:focus-visible{outline:3px solid #243f39;outline-offset:-3px}
        .solo-pz .pz-history div{padding:7px;border-bottom:1px solid #ccd2c6;font-size:14px}
      </style><section class="solo-pz" data-puzzle="${id}"><div role="status" class="pz-status"></div><div class="pz-grid"></div><div class="pz-actions"></div><div class="pz-history"></div></section>`;
      const find=k=>root.querySelector(".pz-"+k);
      const grid=find("grid"),actions=find("actions"),history=find("history");
      // A redraw can focus the next tile or Check while Enter is still held.
      root.onkeydown=event=>{
        if(event.key==="Enter" && event.repeat)event.preventDefault();
      };
      let ended=false;
      function show(columns,status){
        find("status").textContent=status;
        grid.style.gridTemplateColumns="repeat("+columns+",minmax(0,1fr))";
        grid.replaceChildren();
        actions.replaceChildren();
        history.replaceChildren();
      }
      function button(label,click,theme="",action=false){
        const item=document.createElement("button");
        item.type="button";
        item.textContent=label;
        item.disabled=!click;
        if(theme)item.className="pz-"+theme;
        item.onclick=event=>{
          if(ended||!api.active()||!click)return;
          api.sound();
          click(event);
          if(ended && event?.detail===0){
            const result=find("status");
            result.tabIndex=-1;
            result.focus();
          }
        };
        (action?actions:grid).append(item);
        return item;
      }
      function finish(win,message){
        ended=true;
        find("status").textContent=message;
        root.querySelectorAll(".solo-pz button").forEach(b=>b.disabled=true);
        api.finish(win?0:1);
      }
      play({t,show,button,finish,history,status:find("status"),save:api.save,initial:api.saved,hard:api.hard});
    }});
  }
  game("twin-orbit","Twin Orbit","Orbites jumelles",
    "Reveal two tiles at a time. Match every pair before your turns run out. After a miss, choose a new tile to hide the previous pair. Use arrow keys to move and Enter to reveal.",
    "Retourne deux tuiles à la fois. Trouve toutes les paires avant la fin des tours. Après une erreur, choisis une autre tuile pour cacher les deux précédentes. Utilise les flèches pour te déplacer et Entrée pour retourner une tuile.",
    ({t,show,button,finish,initial,save,hard})=>{
      const n=hard?12:8,columns=hard?6:4;
      const arrows={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns};
      const s=initial??{deck:mix([...range(n),...range(n)]),found:[],open:[],left:hard?22:18};
      const symbols=t(["diamond","circle","triangle","star","sun","club","heart","plus","umbrella","music notes","flower","crescent moon"],
        ["losange","cercle","triangle","étoile","soleil","trèfle","cœur","plus","parapluie","notes de musique","fleur","croissant de lune"]);
      function reveal(i,event){
        if(s.open.length===2)s.open=[];
        s.open.push(i);
        if(s.open.length===2){
          s.left--;
          if(s.deck[s.open[0]]===s.deck[i]){
            s.found.push(...s.open);
            s.open=[];
          }
        }
        draw(event?.detail===0?i:-1,s.found.includes(i)?t("Pair found! ","Paire trouvée ! ")+symbols[s.deck[i]]:"");
      }
      function draw(after=-1,message=""){
        save(s);
        const tiles=[];
        if(s.open.length)message=s.open.map(i=>symbols[s.deck[i]]).join(" + ")+(s.open.length===2?t(" — no match"," — paire différente"):"");
        const won=s.found.length===2*n;
        const score=t("Pairs ","Paires ")+s.found.length/2+"/"+n;
        const detail=message?" · "+message:"";
        show(columns,score+" · "+t("Turns left ","Tours restants ")+s.left+detail);
        s.deck.forEach((v,i)=>{
          const found=s.found.includes(i),open=s.open.includes(i);
          const tile=button(found||open?signs[v]:"?",found||open?null:event=>reveal(i,event),found?"on":open?"tip":"");
          tiles.push(tile);
          if(!tile.disabled){
            tile.setAttribute("aria-keyshortcuts",Object.keys(arrows).join(" "));
            tile.onkeydown=e=>{
              if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!Object.hasOwn(arrows,e.key))return;
              e.preventDefault();
              const step=arrows[e.key];
              // Prefer a straight move, then the nearest occupied row or column of hidden tiles.
              let best=Infinity,target;
              tiles.forEach((candidate,j)=>{
                if(candidate.disabled)return;
                const x=j%columns-i%columns,y=Math.floor(j/columns)-Math.floor(i/columns);
                const horizontal=Math.abs(step)===1;
                const forward=(horizontal?x:y)*Math.sign(step);
                if(forward<=0)return;
                const score=Math.abs(horizontal?y:x)*columns+forward;
                if(score<best){best=score;target=candidate;}
              });
              target?.focus();
            };
          }
          const description=found?symbols[v]+t(", matched",", paire trouvée"):open?symbols[v]:t("hidden","cachée");
          const position=t("Row ","Ligne ")+(Math.floor(i/columns)+1)+t(", column ",", colonne ")+(i%columns+1);
          tile.setAttribute("aria-label",position+", "+description);
        });
        if(s.open.length===2)button(t("Hide pair","Masquer la paire"),event=>{const last=s.open[1];s.open=[];draw(event?.detail===0?last:-1);},"",true);
        if(won || !s.left){
          const result=won?t("All pairs found!","Toutes les paires trouvées !"):t("Out of turns.","Plus de tours.");
          finish(won,result+" · "+score+detail);
        }
        else if(after>=0){
          const ordered=tiles.slice(after+1).concat(tiles.slice(0,after+1));
          ordered.find(tile=>!tile.disabled)?.focus();
        }
      }
      draw();
    });

  game("vault-echo","Vault Echo","Écho du coffre",
    "Find the secret sequence of different symbols. Each guess reports how many are in the right spot and how many belong elsewhere. Focus a puzzle button, then type a symbol’s number to select it. Backspace undoes the last pick. On a puzzle button, Delete clears the current guess.",
    "Trouve la suite secrète de symboles différents. Chaque essai indique combien sont à la bonne place et combien sont mal placés. Quand un bouton du jeu est sélectionné, tape le numéro du symbole ou utilise Retour arrière pour annuler. Sur un bouton du jeu, Suppr efface l’essai en cours.",
    ({t,show,button,finish,initial,save,hard,history,status})=>{
      const pool=signs.slice(0,hard?7:6),length=hard?5:4;
      const s=initial??{secret:mix(pool.slice()).slice(0,length),guess:[],past:[]};
      const labels=t(["diamond","circle","triangle","star","sun","club","heart"],["losange","cercle","triangle","étoile","soleil","trèfle","cœur"]);
      const describe=sequence=>sequence.map(v=>labels[pool.indexOf(v)]).join(", ");
      function score({exact,other}){
        return exact+t(" exact",exact>1?" bien placés":" bien placé")+" · "+
          other+t(" misplaced",other>1?" mal placés":" mal placé");
      }
      function check(event){
        const exact=s.guess.filter((v,i)=>s.secret[i]===v).length;
        const other=s.guess.filter(v=>s.secret.includes(v)).length-exact;
        s.past.unshift({guess:s.guess.join(" "),exact,other});
        s.guess=[];
        draw(event);
      }
      function draw(event){
        save(s);
        const remaining=10-s.past.length;
        const slots=[...s.guess,...Array(length-s.guess.length).fill("＿")].join(" ");
        const count=remaining+(remaining===1?t(" guess left"," essai restant"):t(" guesses left"," essais restants"));
        const last=s.past[0];
        const feedback=last&&!s.guess.length?t("Last guess","Dernier essai")+" · "+score(last)+" · ":"";
        const order=s.guess.length?" · "+describe(s.guess):"";
        const duplicate=s.guess.length===length&&s.past.find(row=>row.guess===slots);
        const attempt=row=>t("Guess ","Essai ")+(s.past.length-s.past.indexOf(row));
        const prompt=duplicate?attempt(duplicate)+" · "+t("Already tried. Use Undo.","Déjà essayé. Utilise Annuler.")+" · "+score(duplicate):feedback+slots;
        show(pool.length,prompt+order+" · "+count);
        const choices=pool.map((v,i)=>{
          const selected=s.guess.includes(v);
          const key=button(v,selected||s.guess.length===length?null:e=>{s.guess.push(v);draw(e);},selected?"mark":"");
          key.setAttribute("aria-label",(i+1)+", "+labels[i]+(selected?t(", selected",", sélectionné"):""));
          const digit=document.createElement("small");
          digit.style.cssText="display:block;font-size:11px";
          digit.textContent=i+1;
          key.append(digit);
          return key;
        });
        const undo=button(t("Undo","Annuler"),s.guess.length?e=>{s.guess.pop();draw(e);}:null,"",true);
        const submit=button(t("Check","Vérifier"),s.guess.length===length&&!duplicate?check:null,"on",true);
        const clear=button(t("Clear guess","Effacer"),s.guess.length?e=>{s.guess=[];draw(e);}:null,"",true);
        clear.setAttribute("aria-keyshortcuts","Delete");
        undo.setAttribute("aria-keyshortcuts","Backspace");
        const guessShortcut=e=>{
          if(e.isComposing||e.defaultPrevented)return;
          if(e.key==="Delete" && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey){
            e.preventDefault();
            if(!e.repeat && !clear.disabled)clear.click();
            return;
          }
          // Some layouts use Shift to type the printed digits.
          if(e.altKey||e.metaKey||e.ctrlKey||(e.shiftKey&&e.key==="Backspace"))return;
          const target=e.key==="Backspace"?undo:/^[1-7]$/.test(e.key)?choices[Number(e.key)-1]:null;
          if(!target)return;
          e.preventDefault();
          if(e.repeat)return;
          if(!target.disabled)target.click();
          else if(target!==undo && s.guess.length<length){
            const symbol=labels[Number(e.key)-1];
            status.textContent=slots+" · "+symbol+t(" already selected. Choose another."," · Symbole déjà sélectionné. Choisis-en un autre.")+" · "+count;
          }
        };
        for(const key of [...choices,undo,submit,clear])key.onkeydown=guessShortcut;
        if(event?.detail===0&&s.past.length<10&&s.past[0]?.exact!==length){
          (duplicate?undo:submit.disabled?choices.find(key=>!key.disabled):submit).focus();
        }
        if(s.past.length){
          history.setAttribute("role","region");
          history.setAttribute("aria-label",t("Guess history, use up and down arrows","Historique des essais, utilisez les flèches haut et bas"));
          history.scrollTop=0;
        }
        for(const [index,row] of s.past.entries()){
          const line=document.createElement("div");
          const prefix=attempt(row)+" · ";
          line.textContent=prefix+row.guess+" · "+score(row);
          line.setAttribute("role","group");
          line.setAttribute("aria-label",prefix+describe(row.guess.split(" "))+" · "+score(row));
          line.tabIndex=index===0?0:-1;
          line.onkeydown=e=>{
            if(e.key==="Backspace"||/^[1-7]$/.test(e.key))return guessShortcut(e);
            if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
            const rows=history.children;
            let next;
            switch(e.key){
              case "ArrowUp":next=index-1;break;
              case "ArrowDown":next=index+1;break;
              case "Home":next=0;break;
              case "End":next=rows.length-1;break;
              default:return;
            }
            e.preventDefault();
            if(!rows[next])return;
            line.tabIndex=-1;
            rows[next].tabIndex=0;
            rows[next].focus();
          };
          history.append(line);
        }
        if(s.past[0]?.exact===length)finish(true,t("Vault unlocked! ","Coffre ouvert ! ")+s.secret.join(" ")+" · "+describe(s.secret));
        else if(s.past.length===10)finish(false,t("Secret sequence ","Suite secrète ")+s.secret.join(" ")+" · "+describe(s.secret));
      }
      draw();
    });

  game("tidal-loom","Tidal Loom","Tissage des marées",
    "Make each row match the symbol on its left. Use the arrows to shift a row right or a column down. The last tile wraps around. Use arrow keys to select a shift, Enter to apply it and Backspace to undo. Home and End jump to the first and last available arrows.",
    "Aligne chaque rangée avec son symbole de gauche. Les flèches décalent une rangée vers la droite ou une colonne vers le bas. La dernière case revient au début. Au clavier, utilise les flèches pour choisir un décalage, Entrée pour l’appliquer et Retour arrière pour annuler. Début et Fin vont à la première et à la dernière flèche disponible.",
    ({t,show,button,finish,initial,save,hard,history})=>{
      history.setAttribute("role","status");
      const n=hard?4:3;
      const s=initial??{tiles:range(n*n).map(i=>Math.floor(i/n)),history:[]};
      if(!Array.isArray(s.history)){
        s.history=[];
        s.historyRecovered=true;
      }
      const validShift=k=>Number.isInteger(k)&&k>=0&&k<2*n;
      const line=k=>range(n).map(j=>k<n?k*n+j:j*n+k-n);
      const changes=k=>new Set(line(k).map(i=>s.tiles[i])).size>1;
      function shift(k,reverse=false,board=s.tiles){
        const indices=line(k);
        const values=indices.map(i=>board[i]);
        indices.forEach((i,j)=>board[i]=values[(j+(reverse?1:n-1))%n]);
      }
      const validBoard=board=>Array.isArray(board)&&board.length===n*n&&
        range(n).every(symbol=>board.filter(v=>v===symbol).length===n);
      if(initial&&!validBoard(s.tiles)){
        // Replay only a complete log. A recovered log may omit earlier moves.
        if(!validBoard(s.original)||s.historyRecovered||!s.history.every(validShift)){
          show(n+1,t("Cannot rebuild this board. Your save is unchanged. Start a new game to play.",
            "Impossible de reconstruire la grille. Ta sauvegarde reste intacte. Lance une nouvelle partie pour jouer."));
          return;
        }
        s.tiles=s.original.slice();
        for(const k of s.history)shift(k);
      }
      // A different board with no recorded moves cannot be a fresh start.
      if(initial && !s.history.length && validBoard(s.original) && s.tiles.some((v,i)=>v!==s.original[i])){
        s.historyRecovered=true;
      }
      // Keep inconsistent records intact, but only undo shifts made after resuming.
      let undoBoundary=0;
      if(initial && !s.historyRecovered && s.history.length && validBoard(s.original)){
        const replay=s.original.slice();
        for(const k of s.history){
          if(!validShift(k)){undoBoundary=s.history.length;break;}
          shift(k,false,replay);
        }
        if(replay.some((v,i)=>v!==s.tiles[i]))undoBoundary=s.history.length;
        // Trust only moves that reproduce the saved board from the recovery point.
        const cp=s.undoCheckpoint;
        if(undoBoundary && Number.isInteger(cp?.index) && cp.index>0 &&
           cp.index<s.history.length && validBoard(cp.tiles)){
          const moves=s.history.slice(cp.index);
          if(moves.every(validShift)){
            const board=cp.tiles.slice();
            for(const k of moves)shift(k,false,board);
            if(board.every((v,i)=>v===s.tiles[i]))undoBoundary=cp.index;
          }
        }
      }
      const solved=()=>s.tiles.every((v,i)=>v===Math.floor(i/n));
      if(!initial){
        for(let i=0;i<(hard?12:6);i++)shift(pick(range(n*2).filter(changes)));
        if(solved())shift(n);
        s.original=s.tiles.slice();
      }
      const names=t(["diamond","circle","triangle","star"],["losange","cercle","triangle","étoile"]);
      function draw(event,previous){
        save(s);
        const misplaced=s.tiles.filter((v,i)=>v!==Math.floor(i/n)).length;
        show(n+1,(s.historyRecovered?t("Moves since recovery ","Coups depuis la reprise "):t("Moves ","Coups "))+s.history.length+t(" · Misplaced tiles "," · Cases mal placées ")+misplaced);
        const controls=[],tiles=[];
        function arrow(k,label,description){
          const enabled=changes(k);
          const key=button(label,enabled?e=>{
            if(undoBoundary && s.history.length===undoBoundary)
              s.undoCheckpoint={index:undoBoundary,tiles:s.tiles.slice()};
            shift(k);s.history.push(k);draw(e,k);
          }:null,enabled?"on":"mark");
          key.setAttribute("aria-label",description+", "+line(k).map(i=>names[s.tiles[i]]).join(", "));
          controls[k]=key;
        }
        button("↘",null,"mark");
        for(let j=0;j<n;j++)arrow(n+j,"↓",t("Shift down, column ","Décaler vers le bas, colonne ")+(j+1));
        for(let i=0;i<n;i++){
          arrow(i,signs[i]+"→",t("Shift right, row ","Décaler vers la droite, rangée ")+(i+1)+t(", target ",", objectif ")+names[i]);
          for(let j=0;j<n;j++){
            const v=s.tiles[i*n+j],tile=button(signs[v],null,i===v?"tip":"");
            tile.setAttribute("aria-label",t("Row ","Rangée ")+(i+1)+t(", column ",", colonne ")+(j+1)+", "+names[v]+
              (i===v?t(", correct",", bien placée"):t(", target ",", objectif ")+names[i]));
            tiles.push(tile);
          }
        }
        let undoFocus=2*n;
        const canUndo=s.history.length>undoBoundary;
        const undoLabel=undoBoundary&&!canUndo?t("Undo unavailable · incomplete history","Annulation indisponible · historique incomplet"):t("Undo","Annuler");
        controls[2*n]=button(undoLabel,canUndo?e=>{
          if(!validShift(s.history.at(-1))){
            history.textContent=t("Cannot undo this saved move. Your board is unchanged.","Impossible d’annuler ce coup enregistré. Ta grille reste intacte.");
            return;
          }
          const undone=s.history.pop();
          if(s.history.length===undoBoundary)delete s.undoCheckpoint;
          shift(undone,true);
          // If Undo or the selected arrow becomes disabled, return to the shift just reversed.
          const keepFocus=undoFocus===2*n?s.history.length>undoBoundary:changes(undoFocus);
          draw(e,keepFocus?undoFocus:undone);
        }:null,"",true);
        let highlighted=false;
        const highlightLabel=t("Highlight misplaced tiles (H)","Repérer les erreurs (H)");
        const highlight=button(highlightLabel,()=>{
          highlighted=!highlighted;
          if(!highlighted){
            for(const tile of tiles)tile.classList.remove("suggestion");
            history.replaceChildren();
            highlight.textContent=highlightLabel;
            return;
          }
          highlight.textContent=t("Hide highlights (H)","Masquer les indices (H)");
          const rows=[];
          for(let i=0;i<n;i++){
            const columns=[];
            for(let j=0;j<n;j++){
              if(s.tiles[i*n+j]===i)continue;
              tiles[i*n+j].classList.add("suggestion");
              columns.push(j+1);
            }
            if(columns.length)rows.push(t("Row ","Rangée ")+(i+1)+
              (columns.length===1?t(", column ",", colonne "):t(", columns ",", colonnes "))+columns.join(", "));
          }
          const hint=document.createElement("div");
          hint.textContent=t("Misplaced tiles. ","Cases mal placées. ")+rows.join(" · ");
          history.replaceChildren();
          history.append(hint);
        },"",true);
        function hintKey(e){
          if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return false;
          if(e.key!=="h"&&e.key!=="H"&&!(highlighted&&e.key==="Escape"))return false;
          e.preventDefault();
          if(!e.repeat)highlight.click();
          return true;
        }
        const undo=controls[2*n];
        for(const control of [highlight,undo]){
          control.setAttribute("aria-keyshortcuts","H Escape Backspace");
          control.onkeydown=e=>{
            if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
            if(hintKey(e)||e.key!=="Backspace")return;
            e.preventDefault();
            if(!e.repeat&&!undo.disabled)undo.click();
          };
        }
        const intact=validBoard(s.original);
        const checkpoint=s.historyRecovered&&!intact;
        const canReset=s.history.length||(s.historyRecovered&&intact);
        button(checkpoint?t("Return to recovered board","Revenir à la grille récupérée"):t("Reset","Réinitialiser"),canReset?e=>{
          const prompt=checkpoint?t("Undo all moves since recovery?","Annuler tous les coups depuis la reprise ?"):
            t("Reset this puzzle and erase all your moves?","Réinitialiser ce casse-tête et effacer tous tes coups ?");
          if(!window.confirm(prompt))return;
          if(intact)s.tiles=s.original.slice();
          else{
            // Recover a missing starting board by reversing the recorded shifts.
            if(!s.history.every(validShift)){
              history.textContent=t("Cannot restore the starting board. Your moves are unchanged.","Impossible de restaurer la grille de départ. Tes coups sont conservés.");
              return;
            }
            for(let i=s.history.length-1;i>=0;i--)shift(s.history[i],true);
            if(!checkpoint)s.original=s.tiles.slice();
          }
          undoBoundary=0;
          delete s.undoCheckpoint;
          if(!checkpoint)delete s.historyRecovered;
          s.history=[];
          draw(e);
        }:null,"",true);
        // Follow the L-shaped edge from the bottom row up to the rightmost column.
        const edge=controls.slice(0,n).reverse().concat(controls.slice(n,2*n)).filter(c=>!c.disabled);
        edge.forEach((control,index)=>{
          control.setAttribute("aria-keyshortcuts","ArrowUp ArrowRight ArrowDown ArrowLeft Home End H Escape Backspace");
          control.onkeydown=e=>{
            if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||control.disabled)return;
            if(e.key==="Home"||e.key==="End"){
              e.preventDefault();
              edge[e.key==="Home"?0:edge.length-1].focus();
              return;
            }
            if(hintKey(e))return;
            if(e.key==="Backspace"){
              e.preventDefault();
              if(!e.repeat&&!controls[2*n].disabled){
                // Stay on the board so the next arrow or Backspace still works.
                undoFocus=controls.indexOf(control);
                controls[2*n].click();
              }
              return;
            }
            const step=["ArrowUp","ArrowRight"].includes(e.key)?1:["ArrowDown","ArrowLeft"].includes(e.key)?-1:0;
            if(!step)return;
            e.preventDefault();
            edge[(index+step+edge.length)%edge.length].focus();
          };
        });
        if(event?.detail===0&&misplaced){
          const key=controls[previous];
          (key&&!key.disabled?key:controls.find(c=>!c.disabled)).focus();
        }
        if(solved())finish(true,s.historyRecovered?t("Rows aligned!","Rangées alignées !"):t("Rows aligned in ","Rangées alignées en ")+s.history.length+t(" moves!"," coups !"));
      }
      draw();
    });

  game("ridge-post","Ridge Post","Postes des crêtes",
    "Start at 1. Visit every square once, moving up, down, left or right. Reach numbered posts in order and finish on the last post. Tap the current square to backtrack. On a keyboard, use the arrows to move and Backspace to undo. Page Up and Page Down preview moves without playing them.",
    "Pars de 1. Passe une fois par case, sans diagonale. Suis les postes dans l’ordre et termine au dernier. Touche la case actuelle pour reculer. Au clavier, utilise les flèches pour avancer et Retour arrière pour annuler. Page précédente et Page suivante permettent d’examiner les coups sans jouer.",
    ({t,show,button,finish,initial,save,hard})=>{
      const n=hard?6:5,total=n*n;
      const adjacent=(a,b)=>Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n))===1;
      function generate(){
        let route=range(total).map(i=>Math.floor(i/n)%2?i+n-1-2*(i%n):i);
        for(let j=0;j<75;j++){
          const i=pick(range(total).filter(i=>i>1&&adjacent(route[0],route[i])));
          if(i!==undefined)route=[...route.slice(0,i).reverse(),...route.slice(i)];
          route.reverse();
        }
        return {route,path:[route[0]]};
      }
      const s=initial??generate();
      const posts=s.route.filter((_,i)=>i%(hard?7:4)===0||i===total-1);
      function draw(event){
        save(s);
        const next=posts.find(i=>!s.path.includes(i)),last=s.path.at(-1);
        const valid=range(total).filter(i=>adjacent(last,i)&&!s.path.includes(i)&&(!posts.includes(i)||i===next)&&(i!==posts.at(-1)||s.path.length===total-1));
        // After leaving the current square, the remaining path must stay connected.
        const open=range(total).filter(i=>!s.path.includes(i));
        const remaining=new Set(open);
        const stack=valid.slice(0,1);
        while(stack.length){
          const square=stack.pop();
          if(!remaining.delete(square))continue;
          for(const neighbor of remaining)if(adjacent(square,neighbor))stack.push(neighbor);
        }
        // Only the next step and the final post can be endpoints of the unvisited path.
        const ends=open.filter(i=>i!==posts.at(-1)&&open.filter(j=>adjacent(i,j)).length===1);
        const trapped=ends.length>1||ends.some(i=>!valid.includes(i));
        // Each consecutive pair must connect without crossing any other post.
        function blockedPost(){
          let from=last;
          for(const target of posts.filter(i=>!s.path.includes(i))){
            const reachable=new Set([from]);
            for(const square of reachable){
              for(const i of open){
                if(adjacent(square,i) && (i===target || !posts.includes(i)))reachable.add(i);
              }
              if(reachable.has(target))break;
            }
            if(!reachable.has(target))return true;
            from=target;
          }
          return false;
        }
        const message=!valid.length?t("Retrace your steps","Reviens en arrière"):
          remaining.size?t("Path split. Undo a move.","Zones séparées. Annule un coup."):
          trapped?t("Dead end ahead. Undo a move.","Impasse en vue. Annule un coup."):
          blockedPost()?t("Post blocked. Undo a move.","Poste bloqué. Annule un coup."):
          t("Next post ","Prochain poste ")+(posts.indexOf(next)+1);
        show(n,s.path.length+"/"+total+" · "+message);
        const tiles=[];
        function undo(e){s.path.pop();draw(e);}
        for(let i=0;i<total;i++){
          const used=s.path.includes(i),current=i===last;
          const action=current&&s.path.length>1?undo:valid.includes(i)?e=>{s.path.push(i);draw(e);}:null;
          const label=posts.includes(i)?String(posts.indexOf(i)+1):current?"●":used?"·":"";
          const tile=button(label,action,current?"tip":used?"on":valid.includes(i)?"mark":"");
          tiles.push(tile);
          const detail=current?t(", current",", actuelle"):used?t(", visited",", visitée"):action?t(", available",", disponible"):"";
          const position=t("Row ","Ligne ")+(Math.floor(i/n)+1)+t(", column ",", colonne ")+(i%n+1);
          let labelText=position+(posts.includes(i)?t(", post ",", poste ")+label:"")+detail;
          if(current && action){
            labelText+=t(". Activate to undo.",". Activer pour annuler.");
            const directions=valid.map(j=>j===i-1?t("left","gauche"):j===i+1?t("right","droite"):
              j<i?t("up","haut"):t("down","bas"));
            if(directions.length)labelText+=t(" Available moves · "," Coups possibles · ")+directions.join(", ");
          }
          tile.setAttribute("aria-label",labelText);
        }
        const back=button(t("Undo","Annuler"),s.path.length>1?undo:null,"",true);
        const post=button(t("Back to last post","Dernier poste"),s.path.length>1?e=>{
          s.path.pop();
          while(s.path.length>1&&!posts.includes(s.path.at(-1)))s.path.pop();
          draw(e);
        }:null,"",true);
        const reset=button(t("Reset","Réinitialiser"),s.path.length>1?e=>{
          if(!window.confirm(t("Erase your route and return to the start?","Effacer ton parcours et revenir au départ ?")))return;
          s.path=[s.route[0]];
          draw(e);
        }:null,"",true);
        const steps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n};
        for(const control of [...tiles,back,post,reset]){
          if(!control.disabled)control.setAttribute("aria-keyshortcuts","ArrowLeft ArrowRight ArrowUp ArrowDown Backspace PageUp PageDown");
          control.onkeydown=navigate;
        }
        function navigate(e){
          if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
          if(e.key==="PageDown" || e.key==="PageUp"){
            e.preventDefault();
            const index=valid.indexOf(tiles.indexOf(e.currentTarget));
            const forward=e.key==="PageDown";
            const start=index<0?(forward?-1:0):index;
            const next=valid.length?valid[(start+(forward?1:-1)+valid.length)%valid.length]:last;
            tiles[next].focus();
            return;
          }
          if(e.key!=="Backspace"&&!Object.hasOwn(steps,e.key))return;
          e.preventDefault();
          if(e.repeat)return;
          const dest=last+steps[e.key];
          if(e.key==="Backspace")back.click();
          else if(valid.includes(dest))tiles[dest].click();
        }
        if(event?.detail===0&&s.path.length<total)tiles[s.path.length===1?valid[0]:last].focus();
        if(s.path.length===total)finish(true,t("All posts connected!","Tous les postes reliés !"));
      }
      draw();
    });
})();
