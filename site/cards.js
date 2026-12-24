(() => {
  const random = n => Math.floor(Math.random() * n);
  const die = () => 1 + random(6);
  function shuffledDeck() {
    const deck = Array.from({length: 24}, (_, i) => i);
    for (let i = 23; i; i--) {
      const j = random(i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }
  // Vault order doesn't affect future scores. Cache each remaining hand once.
  const vaultMemo = new Map();
  function vaultGain(v, roll) {
    return v > 0 ? (roll + v) * (v === roll || roll + v === 7 ? 2 : 1) : 0;
  }
  function vaultValue(hand, i, roll) {
    const next = hand.slice();
    if (hand[i]) next.splice(i, 1);
    else next[i] = roll;
    return vaultGain(hand[i], roll) + expectedVaultScore(next);
  }
  function expectedVaultScore(hand) {
    if (!hand.length) return 0;
    const key = hand.sort().join("");
    if (!vaultMemo.has(key)) {
      let total = 0;
      for (let roll = 1; roll <= 6; roll++) {
        let best = 0;
        for (let i = 0; i < hand.length; i++) {
          if (!i || hand[i] !== hand[i-1]) best = Math.max(best, vaultValue(hand, i, roll));
        }
        total += best;
      }
      vaultMemo.set(key, total / 6);
    }
    return vaultMemo.get(key);
  }
  // Estimate win chances for Ember Run from public scores only. Smaller
  // targets are solved first. Repeat to account for turns ending on a one.
  let emberPolicy;
  function emberBank(target, rival, pot){
    if(pot>=target)return true;
    if(!pot)return false;
    if(!emberPolicy){
      const win=new Float64Array(46*46).fill(0.5);
      const turn=new Float64Array(51);
      emberPolicy=new Uint8Array(46*46*45);
      for(let pass=0;pass<16;pass++){
        for(let need=1;need<=45;need++)for(let other=1;other<=45;other++){
          const state=need*46+other;
          const bust=1-win[other*46+need];
          turn.fill(1,need,need+6);
          for(let risk=need-1;risk>=0;risk--){
            let roll=bust;
            for(let die=2;die<=6;die++)roll+=turn[risk+die];
            roll/=6;
            const bank=risk?1-win[other*46+need-risk]:0;
            turn[risk]=Math.max(bank,roll);
            emberPolicy[state*45+risk]=bank>=roll;
          }
          win[state]=turn[0];
        }
      }
    }
    return !!emberPolicy[(target*46+rival)*45+pot];
  }

  const games = [
    {
      id: "ember-run", title: "Ember Run", frTitle: "Braise vive", category: "dice",
      rules: "Roll to collect sparks. A one burns your unbanked sparks and ends your turn. Bank to keep your sparks and pass. Reach 45 banked sparks to win.",
      frRules: "Lancez le dé pour accumuler des étincelles. Un 1 efface les gains du tour et passe la main. Encaissez pour garder les gains et passer la main. Atteignez 45 points.",
      init: () => ({pot: 0, last: 0}),
      view(s,t) {
        return [s.last ? "⚀⚁⚂⚃⚄⚅"[s.last-1] : "✧", t("At risk","En jeu")+" +"+s.pot+" · "+t("Target","But")+" 45"];
      },
      actions(s,t,expert=false) {
        const target = 45 - s.points[s.turn];
        const stop = expert ? emberBank(target,45-s.points[1-s.turn],s.pot) : s.pot>=target;
        const moves = [{text:t("Roll","Lancer"),value: stop ? 0 : 2}];
        if(s.pot){
          const wins=s.pot>=target;
          const text=wins?t("Bank to win","Encaisser pour gagner"):t("Bank","Encaisser");
          moves.push({text:text+" +"+s.pot,value:1,wins});
        }
        return moves;
      },
      play(s,i,t) {
        if(i===1){
          s.points[s.turn]+=s.pot;
          s.note=t("Banked","Encaissé")+" +"+s.pot;
        } else {
          s.last=die();
          if(s.last!==1){
            s.pot+=s.last;
            s.note=t("Rolled","Résultat")+" "+s.last;
            return;
          }
          s.note=t("Rolled 1 · Burned","Résultat 1 · Perdu")+" −"+s.pot;
        }
        s.pot=0;
        s.over=s.points[s.turn]>=45;
        s.turn=1-s.turn;
      }
    },
    {
      id:"orchard-auction",title:"Orchard Row",frTitle:"Le verger",category:"cards",
      rules:"Each suit has one card of each rank from 1 to 6. Pick a card from the row. It scores its rank plus 2 per card of that suit you already own. With two hearts, the 5 of hearts scores 9. Refill the row until the deck runs out. Highest score after 24 picks wins.",
      frRules:"Chaque symbole figure sur six cartes numérotées de 1 à 6. Prenez une carte de la rangée. Elle rapporte sa valeur plus 2 points par carte du même symbole déjà en main. Avec deux cœurs, le 5 de cœur vaut 9 points. La rangée se remplit tant que la pioche dure. Le meilleur score après 24 choix gagne.",
      describe(s,i,t){
        const card=s.row[i],suit=card%4,rank=1+Math.floor(card/4);
        const name=t(["spades","hearts","clubs","diamonds"],["pique","cœur","trèfle","carreau"])[suit];
        const bonus=2*s.sets[s.turn][suit];
        return rank+t(" of "," de ")+name+t(", bonus ",", prime ")+bonus+", total "+(rank+bonus);
      },
      init:()=>{const deck=shuffledDeck();return {row:deck.splice(0,4),deck,sets:[[0,0,0,0],[0,0,0,0]]};},
      view(s,t){
        return [t("Harvest","Récolte")+" "+(24-s.row.length-s.deck.length)+"/24",""];
      },
      actions(s,t,expert=false){
        let replacement;
        if(expert&&s.deck.length===1){
          // Deduce the final draw from public information. Each suit has
          // ranks 1–6, and n collected cards add n*(n-1) bonus points.
          const bonuses=s.sets.flat().reduce((sum,n)=>sum+n*(n-1),0);
          const shown=s.row.reduce((sum,c)=>sum+1+Math.floor(c/4),0);
          const rank=4*21-s.points[0]-s.points[1]+bonuses-shown;
          const suit=s.sets[0].findIndex((n,i)=>n+s.sets[1][i]+s.row.filter(c=>c%4===i).length===5);
          replacement=4*(rank-1)+suit;
        }
        return s.row.map((card,index)=>{
          const suit=card%4,rank=1+Math.floor(card/4);
          const gain=rank+2*s.sets[s.turn][suit];
          let value=gain+s.sets[1-s.turn][suit]*0.65;
          if(!s.deck.length||replacement!==undefined){
            const sets=s.sets.map(counts=>counts.slice());
            sets[s.turn][suit]++;
            const row=s.row.filter((_,i)=>i!==index);
            if(replacement!==undefined)row.push(replacement);
            const replies=this.actions({row,sets,deck:[],turn:1-s.turn});
            value=gain-(replies.length?Math.max(...replies.map(move=>move.value)):0);
          }
          // Only the real position has scores. Recursive replies evaluate margins.
          const finalRow=!!s.points&&!s.deck.length&&s.row.length<=3;
          const wins=finalRow&&s.points[s.turn]+value>s.points[1-s.turn];
          const draws=finalRow&&s.points[s.turn]+value===s.points[1-s.turn];
          return {text:"♠♥♣♦"[suit]+" "+rank+" · +"+gain,value,gain,wins,draws};
        });
      },
      play(s,i,t){
        const move=this.actions(s)[i];
        s.points[s.turn]+=move.gain;
        s.note=t("Picked","Choix")+" "+move.text;
        s.sets[s.turn][s.row.splice(i,1)[0]%4]++;
        if(s.deck.length)s.row.push(s.deck.pop());
        s.turn=1-s.turn;
        s.over=!s.row.length;
      }
    },
    {
      id:"sky-vault",title:"Sky Vault",frTitle:"Coffre céleste",category:"dice",
      rules:"Place each die into one of your four vaults. Each vault holds two dice. The first scores nothing. The second scores their sum, doubled for a pair or a sum of seven. Highest score after eight dice each wins.",
      frRules:"Placez chaque dé dans un de vos quatre coffres. Le deuxième dé d’un coffre rapporte la somme des deux dés. Une paire ou un total de 7 double les points. Le meilleur score après huit dés chacun gagne.",
      init:()=>({roll:die(),vaults:[[0,0,0,0],[0,0,0,0]],count:0}),
      view(s,t){return ["⚀⚁⚂⚃⚄⚅"[s.roll-1],t("Die","Dé")+" "+(1+Math.floor(s.count/2))+"/8 · "+t("Choose a vault","Choisissez un coffre")];},
      actions(s,t,expert=false){
        return s.vaults[s.turn].map((v,i)=>{
          const gain=vaultGain(v,s.roll);
          const doubled=gain>v+s.roll;
          const bonus=doubled?(v===s.roll?t(", pair, double points",", paire, points doublés"):
            t(", sum of seven, double points",", somme de sept, points doublés")):"";
          const text=v<0?t("Closed","Fermé"):v?"⚀⚁⚂⚃⚄⚅"[v-1]+(doubled?" ×2 +":" → +")+gain:t("Open","Ouvrir");
          const rest=s.vaults[s.turn].filter((x,j)=>j!==i&&x>=0);
          let value=v<0?0:vaultValue([v,...rest],0,s.roll);
          // Score wins minus losses, breaking ties with expected points.
          let wins=false;
          if((s.count===13||(expert&&s.count===12))&&v>0){
            const rival=1-s.turn;
            const open=s.vaults[rival].filter(x=>x>=0);
            const lead=s.points[s.turn]+gain-s.points[rival];
            function finals(last,cost){
              let outcome=0;
              for(let mine=1;mine<=6;mine++){
                for(let theirs=1;theirs<=6;theirs++){
                  outcome+=Math.sign(lead-cost+vaultGain(rest[0],mine)-vaultGain(last,theirs));
                }
              }
              return outcome;
            }
            if(s.count===13){
              const outcome=finals(open[0],0);
              // Only override easy mode randomness if all 36 roll pairs win.
              wins=outcome===36;
              if(expert||wins)value+=100*outcome;
            }
            else{
              // The opponent sees their next roll before choosing a vault.
              for(let roll=1;roll<=6;roll++){
                value+=100*(open.length===1?finals(roll,0):Math.min(
                  finals(open[1],vaultGain(open[0],roll)),
                  finals(open[0],vaultGain(open[1],roll))
                ));
              }
            }
          }
          const label=t("Vault ","Coffre ")+(i+1)+", "+(v<0?text:v===0
            ?t("Open with die ","Ouvrir avec le dé ")+s.roll
            :t("die ","dé ")+v+t(" and die "," et dé ")+s.roll+bonus+", "+gain+" points");
          return {text:(i+1)+" · "+text,disabled:v<0,gain,value,label,wins};
        });
      },
      play(s,i,t){
        const move=this.actions(s,t)[i];
        s.points[s.turn]+=move.gain;
        const first=s.vaults[s.turn][i];
        s.note=t("Vault","Coffre")+" "+(i+1)+" · "+
          (first?first+" + "+s.roll+(move.gain>first+s.roll?" (×2)":"")+" · +"+move.gain:t("Die ","Dé ")+s.roll);
        s.vaults[s.turn][i]=move.gain?-1:s.roll;
        s.turn=1-s.turn;
        s.over=++s.count===16;
        if(!s.over)s.roll=die();
      }
    },
    {
      id:"tidal-take",title:"Tidal Take",frTitle:"Marée haute",category:"cards",
      rules:"Take the left or right card from the line. Every third pick scores double, whoever takes it. Plan ahead to deny your rival the high cards. Most points after 12 picks wins.",
      frRules:"Prenez la carte de gauche ou de droite. Chaque troisième choix rapporte le double. Prévoyez les choix de votre adversaire. Le plus de points après 12 choix gagne.",
      init:()=>({line:shuffledDeck().slice(0,12).map(n=>1+n%9)}),
      view(s,t){return [s.line.join("  "),s.line.length%3===1?t("Double tide ×2","Marée double ×2"):t("Next double in","Double dans")+" "+(s.line.length%3||3)];},
      actions(s,t){
        // Each remaining line is a contiguous interval of the visible cards.
        const memo=s.line.map(()=>[]);
        function best(left,right){
          if(left>right)return 0;
          const factor=(right-left)%3===0?2:1;
          return memo[left][right]??=Math.max(
            s.line[left]*factor-best(left+1,right),
            s.line[right]*factor-best(left,right-1)
          );
        }
        return (s.line.length===1?[0]:[0,1]).map(i=>{
          const card=s.line.at(i?-1:0),double=s.line.length%3===1;
          const gain=card*(double?2:1);
          const value=gain-best(i?0:1,s.line.length-1-i);
          const wins=s.line.length<=3&&s.points[s.turn]+value>s.points[1-s.turn];
          const draws=s.line.length<=3&&s.points[s.turn]+value===s.points[1-s.turn];
          const text=(i?t("Right","Droite"):t("Left","Gauche"))+" +"+gain;
          const label=text+t(", card ",", carte ")+card+(double?t(", double points",", points doublés"):"");
          return {text,label,gain,value,wins,draws};
        });
      },
      play(s,i,t){
        const move=this.actions(s,t)[i];
        s.note=s.line.length%3===1
          ?(i?t("Right","Droite"):t("Left","Gauche"))+" "+s.line.at(i?-1:0)+" ×2 · +"+move.gain
          :move.text;
        s.points[s.turn]+=move.gain;
        if(i)s.line.pop();else s.line.shift();
        s.turn=1-s.turn;
        s.over=!s.line.length;
      }
    }
  ];
  for(const game of games){
    registerGame({...game,start(api){
      const t=(en,fr)=>api.fr?fr:en;
      const s=api.saved||{turn:0,points:[0,0],note:"",over:false,...game.init()};
      const root=api.root;
      root.innerHTML=`<style>
        .trdeck{max-width:620px;margin:12px auto;text-align:center}
        .trdeck .scores,.trdeck .picks{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
        .trdeck .scores b{flex:1;padding:12px;border-radius:10px;background:#e2e8e2;color:#203d33;overflow-wrap:anywhere}
        .trdeck .scores b.current{background:#244e44;color:#ffdf95}
        .trdeck .felt{background:#183932;color:#fbefcd;border:5px double #b99d66;border-radius:16px;padding:20px 8px;margin:14px 0}
        .trdeck .felt strong{display:block;font:700 clamp(20px,4vw,32px) Georgia,serif;white-space:pre-wrap}
        .trdeck .felt strong.dieface{font:70px/1 sans-serif}
        .trdeck .felt span{display:block;margin-top:12px;line-height:1.6}
        .trdeck .felt .suit-counts{display:block;margin:0;overflow-wrap:anywhere;white-space:pre-wrap}
        .trdeck .picks button{background:#ffebba;color:#273b33;border:1px solid #a9844d;min-height:58px;flex:1;min-width:110px;font-weight:750;border-radius:10px}
        .trdeck .picks button:enabled:hover{background:#ffcf72;transform:translateY(-2px)}
        .trdeck .picks button:focus-visible{outline:3px solid #244e44;outline-offset:2px}
        .trdeck .picks button:disabled{opacity:.58}
      </style><div class="trdeck"><div class="scores"><b></b><b></b></div><div class="felt"><strong></strong><span></span></div><div class="picks"></div><p aria-live="polite" aria-atomic="true" style="overflow-wrap:anywhere"></p></div>`;
      const panel=root.querySelector(".trdeck");
      // A hint or turn change can move focus while Enter is still held.
      panel.onkeydown=event=>{
        if(event.key==="Enter"&&event.repeat)event.preventDefault();
      };
      const picks=panel.querySelector(".picks");
      picks.setAttribute("role","group");
      picks.setAttribute("aria-label",t("Actions, use left and right arrows","Actions, utilisez les flèches gauche et droite"));
      let dismissHint,toggleHint;
      picks.onkeydown=e=>{
        if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
        if(e.key==="Escape"&&dismissHint){
          e.preventDefault();
          dismissHint();
          return;
        }
        const enabled=Array.from(picks.children).filter(button=>!button.disabled);
        const index=enabled.indexOf(e.target);
        if(index<0)return;
        if(toggleHint&&(e.key==="h"||e.key==="H")&&!e.isComposing){
          e.preventDefault();
          if(!e.repeat)toggleHint(e.target);
          return;
        }
        let next;
        switch(e.key){
          case "ArrowLeft":next=(index+enabled.length-1)%enabled.length;break;
          case "ArrowRight":next=(index+1)%enabled.length;break;
          case "Home":next=0;break;
          case "End":next=enabled.length-1;break;
          default:return;
        }
        e.preventDefault();
        enabled[next].focus();
      };
      const history=document.createElement("ol");
      history.className="recent-turns";
      panel.append(history);
      // Translate only recognized move suffixes. Names and stored history stay intact.
      function localMove(text){
        if(typeof text!=="string")return text;
        const words=[
          ["Banked","Encaissé"],["Rolled","Résultat"],["Burned","Perdu"],
          ["Vault","Coffre"],["Die","Dé"],["Left","Gauche"],["Right","Droite"],
          ["Picked","Choix"],["of","de"],["bonus","prime"],["spades","pique"],
          ["hearts","cœur"],["clubs","trèfle"],["diamonds","carreau"]
        ];
        const suffix=/(^| · )((?:Banked|Encaissé) \+\d+|(?:Rolled|Résultat) \d(?: · (?:Burned|Perdu) −\d+)?|(?:Vault|Coffre) \d · (?:(?:Die|Dé) \d|\d \+ \d(?: \(×2\))? · \+\d+)|(?:Left|Gauche|Right|Droite) (?:\d ×2 · )?\+\d+|(?:Picked|Choix) [♠♥♣♦] \d · \+\d+|\d (?:of|de) \p{L}+, (?:bonus|prime) \d+, total \d+)$/u;
        return text.replace(suffix,(_,sep,move)=>sep+move.replace(/\p{L}+/gu,word=>{
          const pair=words.find(parts=>parts.includes(word));
          return pair?t(...pair):word;
        }));
      }
      // A damaged move log must not block a saved turn.
      const restoredMove=Array.isArray(s.recent)&&typeof s.recent[0]==="string"?s.recent[0]:null;
      s.recent=Array.isArray(s.recent)?s.recent.filter(entry=>typeof entry==="string").slice(0,5):[];
      const status=panel.querySelector("p");
      status.tabIndex=-1;
      let preferredAction=-1;
      function paint(returnFocus=false,lastMove=restoredMove||s.note){
        history.replaceChildren(...s.recent.map(text=>{
          const item=document.createElement("li");
          item.textContent=localMove(text);
          return item;
        }));
        const bot=api.bot&&s.turn===1;
        panel.querySelectorAll(".scores b").forEach((el,i)=>{
          el.textContent=api.tokens[i]+" "+api.names[i]+" · "+s.points[i];
          el.className=s.turn===i&&!s.over?"current":"";
        });
        const [face,hint]=game.view(s,t);
        const title=panel.querySelector("strong");
        const pip=s.over?0:"⚀⚁⚂⚃⚄⚅".indexOf(face)+1;
        const cards=!s.over&&game.id==="tidal-take";
        title.role=pip||cards?"img":null;
        title.ariaLabel=cards?(s.line.length===1?t("Last card ","Dernière carte "):
          t("Cards from left to right, ","Cartes de gauche à droite, "))+s.line.join(", "):pip?t("Die ","Dé ")+pip:null;
        title.className=!cards&&!s.over&&face.length===1?"dieface":"";
        title.textContent=s.over?t("Round complete","Manche terminée"):face;
        const detail=panel.querySelector(".felt span");
        detail.textContent=s.over?"":hint;
        if(game.id==="orchard-auction"&&!s.over){
          const suits=t(["spades","hearts","clubs","diamonds"],["pique","cœur","trèfle","carreau"]);
          detail.replaceChildren(...s.sets.map((counts,p)=>{
            const row=document.createElement("span");
            row.className="suit-counts";
            row.textContent=api.tokens[p]+" "+api.names[p]+" · "+counts.map((n,i)=>"♠♥♣♦"[i]+n).join("  ");
            row.setAttribute("role","img");
            row.setAttribute("aria-label",t("Player ","Joueur ")+(p+1)+", "+api.names[p]+", "+counts.map((n,i)=>suits[i]+" "+n).join(", "));
            return row;
          }));
        }
        const next=s.over?t("Final score","Score final")+" · "+s.points.join(" – "):t("Turn","Tour")+" · "+api.names[s.turn];
        status.textContent=[localMove(lastMove),next].filter(Boolean).join(" | ");
        dismissHint=toggleHint=null;
        picks.replaceChildren();
        if(s.over){
          api.finish(s.points[0]===s.points[1]?-1:s.points[0]>s.points[1]?0:1);
          // Focus the result heading so Tab reaches Play again without auto-activating it.
          if(returnFocus){
            const result=document.getElementById?.("result")??title;
            result.tabIndex=-1;
            result.focus();
          }
          return;
        }
        const moves=game.actions(s,t,bot&&api.hard);
        function play(i){
          if(!api.active()||!panel.isConnected||s.over||moves[i].disabled)return;
          // Keep a stable side or vault across the bot turn, never a changing card slot.
          if(!bot&&api.bot&&(game.id==="tidal-take"||game.id==="sky-vault"))preferredAction=i;
          const player=s.turn;
          const description=game.describe?.(s,i,t);
          game.play(s,i,t);
          s.recent.unshift(api.names[player]+" · "+(description??s.note));
          s.recent.length=Math.min(5,s.recent.length);
          api.sound();
          if(!s.over)api.save(s);
          paint(bot ? document.activeElement===status : document.activeElement===picks.children[i],s.recent[0]);
        }
        moves.forEach((move,i)=>{
          const button=document.createElement("button");
          button.textContent=move.text;
          const label=move.label??game.describe?.(s,i,t);
          if(label)button.setAttribute("aria-label",label);
          button.disabled=bot||!!move.disabled;
          button.onclick=()=>play(i);
          picks.append(button);
        });
        if(returnFocus){
          // Keep keyboard navigation inside the game unless the player moved away.
          const bankWin=game.id==="ember-run"&&moves[1]?.wins;
          const previous=moves[preferredAction]&&!moves[preferredAction].disabled?picks.children[preferredAction]:null;
          const target=bot ? status : bankWin ? picks.children[1] : previous??picks.querySelector("button:enabled");
          target?.focus();
        }
        if(!bot){
          const tips=document.createElement("button");
          const label=t("Suggest action (H)","Suggérer une action (H)");
          tips.textContent=label;
          tips.setAttribute("aria-keyshortcuts","H Escape");
          toggleHint=origin=>{
            if(dismissHint)return dismissHint();
            const options=game.actions(s,t,true);
            const best=options.reduce((pick,m,i)=>!m.disabled&&(pick<0||m.value>options[pick].value)?i:pick,-1);
            if(best>=0){
              const choice=picks.children[best];
              choice.classList.add("suggestion");
              const previous=status.textContent;
              tips.textContent=t("Hide hint","Masquer l’indice");
              dismissHint=()=>{
                dismissHint=null;
                choice.classList.remove("suggestion");
                tips.textContent=label;
                status.textContent=previous;
                origin.focus();
              };
              status.textContent=next+" | "+t("Suggested move","Action suggérée")+" · "+(moves[best].label??game.describe?.(s,best,t)??choice.textContent);
              choice.focus();
            }
          };
          const toggle=toggleHint;
          tips.onclick=()=>toggle(tips);
          picks.append(tips);
        }
        if(bot){
          const possible=moves.map((m,i)=>i).filter(i=>!moves[i].disabled);
          const best=possible.reduce((a,b)=>moves[a].value>=moves[b].value?a:b);
          setTimeout(()=>play(api.hard||moves[best].wins||moves[best].draws?best:possible[random(possible.length)]),550);
        }
      }
      if(!s.over)api.save(s);
      paint();
    }});
  }
})();
