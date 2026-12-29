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
  if(c.bot&&turn)setTimeout(()=>play(edges.filter(i=>!owner[i]).map(i=>[value(i),i]).sort((a,b)=>b[0]-a[0])[0][1]),400)
 }
 draw()
}

registerGame({id:"dotsboxes",title:"Dots and Boxes",frTitle:"Points et carrés",art:"⊞",start:boxes,category:"strategy",rules:"Join dots and complete boxes. Claim the most to win.",frRules:"Reliez les points et fermez le plus de carrés.",valid:s=>Array.isArray(s.moves)&&s.moves.length<40&&new Set(s.moves).size===s.moves.length&&s.moves.every(i=>edges.includes(i))})
})()
