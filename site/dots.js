(()=>{
const range=n=>Array.from({length:n},(_,i)=>i)
function panel({root},n){
 root.className='trArc'
 root.innerHTML='<strong role="status"></strong><div class="mat"></div><div class="pad"></div>'
 const [msg,mat,pad]=root.children
 mat.style.gridTemplateColumns='repeat('+n+',1fr)'
 function button(parent,label,fn){
  const b=document.createElement('button')
  b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b
 }
 return {msg,mat,pad,button}
}
// Odd positions in a 9 by 9 lattice are edges. Replay moves to derive owners and turns.
const edges=range(81).filter(i=>i%2)
const centers=range(81).filter(i=>Math.floor(i/9)%2&&i%9%2)
const sides=i=>[i-9,i+9,i-1,i+1]
// The last twelve edges fit in a small bitmask. Each unfinished box
// contributes the mask of its missing edges; closing it grants another move.
// Value is the future box margin for the player about to move, so only a
// non-scoring edge switches perspective. Memoization caps work at 4096 states.
function endgame(free){
 const n=free.length,full=(1<<n)-1
 const touching=free.map(()=>[])
 for(const box of centers){
  const missing=sides(box).reduce((mask,e)=>{
   const i=free.indexOf(e)
   return i<0?mask:mask|(1<<i)
  },0)
  for(let i=0;i<n;i++)if(missing&(1<<i))touching[i].push(missing)
 }
 const memo=new Int8Array(full+1).fill(127)
 memo[0]=0
 function value(mask){
  if(memo[mask]!==127)return memo[mask]
  let best=-17
  for(let bits=mask;bits;bits&=bits-1){
   const bit=bits&-bits,i=31-Math.clz32(bit),next=mask^bit
   let gain=0
   for(const box of touching[i])if(!(next&box))gain++
   const future=value(next),score=gain?gain+future:-future
   if(score>best)best=score
  }
  return memo[mask]=best
 }
 const best=value(full),choices=[]
 for(let i=0;i<n;i++){
  const next=full^(1<<i)
  let gain=0
  for(const box of touching[i])if(!(next&box))gain++
  const future=value(next)
  if((gain?gain+future:-future)===best)choices.push(free[i])
 }
 return choices[Math.floor(Math.random()*choices.length)]
}
function boxes(c){
 const {msg,mat,button}=panel(c,9),s=c.saved||{moves:[]}
 mat.classList.add('dots')
 const owner={},score=[0,0]
 let turn=0
 function apply(i){
  owner[i]=turn+1
  let won=false
  for(const j of centers)if(!owner[j]&&sides(j).every(k=>owner[k])){
   owner[j]=turn+1;score[turn]++;won=true
  }
  if(!won)turn^=1
 }
 s.moves.forEach(apply)
 const cells=range(81).map(i=>{
  if(i%2){
   const b=button(mat,'',()=>{if(!c.bot||!turn)play(i)})
   b.setAttribute('aria-label',t('Edge ','Bord ')+(1+Math.floor(i/9))+', '+(1+i%9))
   b.className=i%9%2?'h':'v';return b
  }
  const b=mat.appendChild(document.createElement('div'))
  b.className=centers.includes(i)?'box':'pin';return b
 })
 function play(i){
  if(!c.active()||owner[i])return
  s.moves.push(i);apply(i);draw()
 }
 function value(i){
  let v=Math.random()
  for(const j of centers)if(sides(j).includes(i)){
   const n=sides(j).filter(k=>owner[k]).length
   if(n===3)v+=10
   if(n===2&&c.hard)v-=3
  }
  return v
 }
 function draw(){
  const done=s.moves.length===40
  msg.textContent=c.names[0]+' '+score[0]+' – '+score[1]+' '+c.names[1]+(done?'':' · '+t('Turn: ','Tour de ')+c.names[turn])
  cells.forEach((b,i)=>{
   b.dataset.p=owner[i]||0
   if(i%2)b.disabled=!!owner[i]||c.bot&&turn===1
   if(centers.includes(i)&&owner[i])b.textContent=c.tokens[owner[i]-1]
  })
  if(done){c.finish(score[0]===score[1]?-1:Number(score[1]>score[0]));return}
  c.save(s)
  if(c.bot&&turn)setTimeout(()=>{
   if(!c.active())return
   const free=edges.filter(i=>!owner[i])
   if(!free.length)return
   const i=c.hard&&free.length<=12?endgame(free):free.map(i=>[value(i),i]).sort((a,b)=>b[0]-a[0])[0][1]
   play(i)
  },400)
 }
 draw()
}

registerGame({id:"dotsboxes",title:"Dots and Boxes",frTitle:"Points et carrés",art:"⊞",start:boxes,category:"strategy",rules:"Join dots and complete boxes. Completing a box gives you another turn. Claim the most to win.",frRules:"Reliez les points. Chaque carré fermé vous donne un autre tour. Fermez le plus de carrés pour gagner.",valid:s=>Array.isArray(s.moves)&&s.moves.length<40&&new Set(s.moves).size===s.moves.length&&s.moves.every(i=>edges.includes(i))})
})()
