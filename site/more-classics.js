(() => {
  const list = n => Array.from({length:n}, (_, i) => i);
  const shuffled = values => {
    const result = values.slice();
    for (let i=result.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  };

  function checkerMoves(board, side, chain = -1) {
    const jumps = [], steps = [];
    for (let from=0;from<64;from++) {
      const piece=board[from];
      if (Math.sign(piece)!==side || (chain!==-1 && from!==chain)) continue;
      const row=from>>3, column=from%8;
      const directions=Math.abs(piece)===2?[-1,1]:[-side];
      for (const dy of directions) for (const dx of [-1,1]) {
        const y=row+dy, x=column+dx;
        if (y<0||y>7||x<0||x>7) continue;
        const middle=y*8+x;
        if (!board[middle]&&chain===-1) steps.push({from,to:middle,taken:-1});
        const yy=y+dy,xx=x+dx;
        if (Math.sign(board[middle])===-side&&yy>=0&&yy<8&&xx>=0&&xx<8&&!board[yy*8+xx]) {
          jumps.push({from,to:yy*8+xx,taken:middle});
        }
      }
    }
    return jumps.length?jumps:steps;
  }

  function checkerPosition(state, move) {
    const board=state.board.slice(), side=state.side;
    const piece=board[move.from];
    const crowned=Math.abs(piece)===1 && (move.to>>3)===(side===1?0:7);
    const captured=move.taken!==-1;
    board[move.from]=0;
    board[move.to]=crowned?side*2:piece;
    if(captured)board[move.taken]=0;
    const repeat=captured&&!crowned&&checkerMoves(board,side,move.to).length>0;
    return {board,side:repeat?side:-side,chain:repeat?move.to:-1,quiet:captured||Math.abs(piece)===1?0:state.quiet+1};
  }

  function checkerScore(board, side) {
    return board.reduce((score,piece,i) => {
      if(!piece)return score;
      const row=i>>3, column=i%8;
      const advance=piece>0?7-row:row;
      const centered=(column>=2&&column<=5&&row>=2&&row<=5)?7:0;
      const value=Math.abs(piece)===2?180:100+advance*4;
      return score+Math.sign(piece)*side*(value+centered);
    },0);
  }

  function checkerBot(state, depth, perspective, alpha=-Infinity, beta=Infinity) {
    const moves=checkerMoves(state.board,state.side,state.chain);
    if(!moves.length)return state.side===perspective?-9000-depth:9000+depth;
    if(state.quiet>=80)return 0;
    // Count turns, not individual jumps. Resolve mandatory exchanges before scoring.
    if(depth===0&&moves[0].taken===-1)return checkerScore(state.board,perspective);
    const maximize=state.side===perspective;
    let best=maximize?-Infinity:Infinity;
    for(const move of moves){
      const next=checkerPosition(state,move);
      const remaining=next.side===state.side?depth:Math.max(0,depth-1);
      const score=checkerBot(next,remaining,perspective,alpha,beta);
      if(maximize){best=Math.max(best,score);alpha=Math.max(alpha,best);}
      else{best=Math.min(best,score);beta=Math.min(beta,best);}
      if(alpha>=beta)break;
    }
    return best;
  }

  function playCheckers(api) {
    const tr=(en,fr)=>api.fr?fr:en;
    let state=api.saved||{side:1,chain:-1,quiet:0,board:list(64).map(i=>((i>>3)+i%8)%2?i<24?-1:i>=40?1:0:0)};
    let selected=state.chain, previous=-1;
    api.root.innerHTML='<div class="classic-score"></div><p class="classic-status" role="status"></p><div class="checkers-board" role="group"></div>';
    const board=api.root.querySelector(".checkers-board");
    board.setAttribute("aria-label",tr("Checkers board","Damier"));
    const banner=api.root.querySelector(".classic-status");
    function take(move){
      if(!api.active())return;
      state=checkerPosition(state,move);
      selected=state.chain;previous=move.to;
      api.sound();paint();
    }
    function paint(){
      const moves=checkerMoves(state.board,state.side,state.chain);
      const ended=!moves.length||state.quiet>=80;
      const bot=api.bot&&state.side===-1;
      const counts=[1,-1].map(side=>state.board.filter(p=>Math.sign(p)===side).length);
      api.root.querySelector(".classic-score").textContent=api.names.map((name,i)=>name+" · "+counts[i]).join("  |  ");
      const name=api.names[state.side===1?0:1];
      banner.textContent=ended?tr("Game over","Partie terminée"):state.chain>=0?tr("Keep jumping with the same piece.","Continuez à sauter avec le même pion."):name+(moves[0].taken>=0?tr(" must capture"," doit prendre"):tr(" to play"," joue"));
      board.replaceChildren();
      state.board.forEach((piece,i)=>{
        const btn=document.createElement("button");
        const dark=((i>>3)+i%8)%2;
        btn.type="button";btn.dataset.boardCell=i;
        btn.className=dark?"dark":"light";
        const starts=moves.some(m=>m.from===i);
        const move=moves.find(m=>m.from===selected&&m.to===i);
        if(starts)btn.classList.add("movable");
        if(i===selected)btn.classList.add("selected");
        if(i===previous)btn.classList.add("previous");
        if(move)btn.classList.add("destination");
        if(piece){
          const disc=document.createElement("span");
          disc.className=piece>0?"checker gold":"checker blue";
          disc.textContent=Math.abs(piece)===2?"♛":"";
          btn.append(disc);
        }else if(move)btn.textContent="•";
        const position=String.fromCharCode(65+i%8)+(8-(i>>3));
        const label=piece?api.names[piece>0?0:1]+" "+(Math.abs(piece)===2?tr("king","dame"):tr("piece","pion")):tr("empty","vide");
        btn.setAttribute("aria-label",position+", "+label);
        btn.setAttribute("aria-pressed",String(i===selected));
        btn.disabled=ended||bot||(!starts&&!move);
        btn.onclick=()=>{if(move)take(move);else{selected=i;paint();board.children[i].focus();}};
        board.append(btn);
      });
      if(ended){api.finish(moves.length?-1:state.side===1?1:0);return;}
      api.save(state);
      if(bot)setTimeout(()=>{
        if(!api.active())return;
        let move=moves[Math.floor(Math.random()*moves.length)];
        if(api.hard)move=moves.reduce((best,item)=>{
          const score=checkerBot(checkerPosition(state,item),3,-1);
          return score>best.score?{item,score}:best;
        },{item:move,score:-Infinity}).item;
        take(move);
      },360);
    }
    paint();
  }

  const boxOf = i => Math.floor(i/27)*3+Math.floor((i%9)/3);
  function candidates(board,i) {
    const used=new Set();
    const row=Math.floor(i/9),column=i%9,box=boxOf(i);
    for(let j=0;j<81;j++){
      if(board[j]&&(Math.floor(j/9)===row||j%9===column||boxOf(j)===box))used.add(board[j]);
    }
    return list(9).map(v=>v+1).filter(v=>!used.has(v));
  }
  function countSolutions(board, limit=2){
    let best=-1, choices=[];
    for(let i=0;i<81;i++){
      if(board[i])continue;
      const remaining=candidates(board,i);
      if(!remaining.length)return 0;
      if(best===-1||remaining.length<choices.length){best=i;choices=remaining;}
      if(choices.length===1)break;
    }
    if(best===-1)return 1;
    let count=0;
    for(const v of choices){
      board[best]=v;
      count+=countSolutions(board,limit-count);
      board[best]=0;
      if(count>=limit)break;
    }
    return count;
  }
  function makeSudoku(hard){
    const digits=shuffled(list(9).map(i=>i+1));
    const axis=()=>shuffled([0,1,2]).flatMap(group=>shuffled([0,1,2]).map(i=>3*group+i));
    const rows=axis(),columns=axis();
    const solution=rows.flatMap(r=>columns.map(c=>digits[(r*3+Math.floor(r/3)+c)%9]));
    const clues=solution.slice();
    let remaining=81;
    for(const i of shuffled(list(81))){
      if(remaining<=(hard?32:43))break;
      clues[i]=0;
      if(countSolutions(clues)===1)remaining--;
      else clues[i]=solution[i];
    }
    return {clues,solution,board:clues.slice(),notes:Array(81).fill(0),selected:clues.indexOf(0),hints:0,history:[]};
  }
  function playSudoku(api){
    const tr=(en,fr)=>api.fr?fr:en;
    const state=api.saved||makeSudoku(api.hard);
    let pencil=false;
    api.root.innerHTML='<p class="classic-status" role="status"></p><div class="sudoku-board" role="group"></div><div class="sudoku-keys"></div><div class="sudoku-options"></div>';
    const board=api.root.querySelector(".sudoku-board");
    board.setAttribute("aria-label",tr("Sudoku grid","Grille de sudoku"));
    const keys=api.root.querySelector(".sudoku-keys"),options=api.root.querySelector(".sudoku-options");
    function action(parent,label,act,disabled=false){
      const button=document.createElement("button");button.type="button";button.textContent=label;
      button.disabled=disabled;button.onclick=act;parent.append(button);return button;
    }
    function edit(value, hint=false){
      const i=state.selected;
      if(!api.active()||state.clues[i])return;
      if(value&&pencil&&!hint&&state.board[i])return;
      if(!hint&&value===state.board[i]&&(value||!state.notes[i]))return;
      state.history.push({i,value:state.board[i],notes:state.notes[i]});
      if(value&&pencil&&!hint)state.notes[i]^=1<<(value-1);
      else {state.board[i]=value;state.notes[i]=0;}
      if(hint)state.hints++;
      api.sound();draw();
    }
    function draw(){
      const focus=[board,keys,options].some(group=>group.contains(document.activeElement));
      const solved=state.board.every((v,i)=>v===state.solution[i]);
      const conflicts=new Set(state.board.flatMap((v,i)=>v&&!state.clues[i]&&!candidates(state.board.map((n,j)=>i===j?0:n),i).includes(v)?[i]:[]));
      const filled=state.board.filter(Boolean).length;
      api.root.querySelector(".classic-status").textContent=tr("Filled ","Cases remplies ")+filled+"/81 · "+tr("Hints used ","Indices utilisés ")+state.hints+(conflicts.size?tr(" · Check the marked cells"," · Vérifiez les cases marquées"):"");
      board.replaceChildren();keys.replaceChildren();options.replaceChildren();
      state.board.forEach((v,i)=>{
        const row=Math.floor(i/9),col=i%9;
        const label=String.fromCharCode(65+col)+(row+1)+", "+(v||tr("empty","vide"))+(conflicts.has(i)?tr(", conflict",", conflit"):"");
        const btn=action(board,v||"",()=>{state.selected=i;draw();board.children[i].focus();},solved);
        btn.dataset.boardCell=i;
        const marks=list(9).filter(n=>state.notes[i]&(1<<n)).map(n=>n+1);
        const detail=state.clues[i]?tr(", fixed",", fixe"):marks.length?tr(", pencil marks ",", notes ")+marks.join(", "):"";
        btn.setAttribute("aria-label",label+detail);
        btn.tabIndex=i===state.selected?0:-1;
        if(state.clues[i])btn.classList.add("given");
        if(row%3===2&&row!==8)btn.classList.add("box-bottom");
        if(col%3===2&&col!==8)btn.classList.add("box-right");
        if(i===state.selected)btn.classList.add("selected");
        else if(col===state.selected%9||row===Math.floor(state.selected/9)||boxOf(i)===boxOf(state.selected))btn.classList.add("related");
        if(conflicts.has(i))btn.classList.add("conflict");
        if(!v&&state.notes[i]){
          const notes=document.createElement("span");notes.className="pencil-digits";
          for(let n=0;n<9;n++){const mark=document.createElement("i");mark.textContent=state.notes[i]&(1<<n)?n+1:"";notes.append(mark);}
          btn.append(notes);
        }
      });
      if(focus&&!solved)board.children[state.selected].focus();
      if(solved){api.finish(0,{assisted:state.hints>0});return;}
      const given=!!state.clues[state.selected];
      for(const n of list(9))action(keys,n+1,()=>edit(n+1),given);
      const pencilButton=action(options,tr("Pencil marks","Notes"),()=>{pencil=!pencil;draw();options.firstElementChild.focus();});
      pencilButton.setAttribute("aria-pressed",String(pencil));
      action(options,tr("Erase","Effacer"),()=>edit(0),given);
      action(options,tr("Undo","Annuler"),()=>{
        const last=state.history.pop();
        state.board[last.i]=last.value;state.notes[last.i]=last.notes;state.selected=last.i;draw();
      },!state.history.length);
      action(options,tr("Hint","Indice"),()=>{
        const next=state.board.findIndex((v,i)=>v!==state.solution[i]);
        if(given||state.board[state.selected]===state.solution[state.selected])state.selected=next;
        edit(state.solution[state.selected],true);
      });
      api.save(state);
    }
    board.onkeydown=e=>{
      if(!api.active()||e.altKey||e.ctrlKey||e.metaKey)return;
      if(/^[1-9]$/.test(e.key)){e.preventDefault();edit(Number(e.key));}
      else if(["Backspace","Delete","0"].includes(e.key)){e.preventDefault();edit(0);}
      else if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){
        e.preventDefault();
        const i=state.selected;
        const jump={ArrowUp:i>=9?-9:0,ArrowDown:i<72?9:0,ArrowLeft:i%9?-1:0,ArrowRight:i%9!==8?1:0}[e.key];
        state.selected+=jump;draw();
      }
    };
    draw();
  }

  registerGame({id:"checkers",title:"Checkers",frTitle:"Dames anglaises",category:"strategy",art:"● ♛ ●",
    rules:"Move diagonally on dark squares. Jumps are mandatory, and you must finish any chain of jumps. Reach the far edge to crown a king that can move backward. Win by taking all the opposing pieces or leaving them without a move.",
    frRules:"Avancez en diagonale sur les cases foncées. Les prises et les sauts successifs sont obligatoires. Atteignez le côté opposé pour couronner une dame qui peut reculer. Gagnez en prenant ou en bloquant tous les pions adverses.",
    start:playCheckers});
  registerGame({id:"sudoku",title:"Sudoku",frTitle:"Sudoku",category:"puzzle",solo:true,art:"2 7 9",
    rules:"Fill every row, column, and 3×3 box with the numbers 1 to 9. Click a cell, then use your keyboard or the on-screen numbers. Pencil mode records possibilities.",
    frRules:"Placez les nombres de 1 à 9 dans chaque ligne, colonne et bloc de 3×3. Sélectionnez une case puis utilisez le clavier ou les chiffres à l’écran. Le mode Notes permet de noter les possibilités.",
    start:playSudoku});
})();
