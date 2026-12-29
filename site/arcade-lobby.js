(()=>{
const W=8,N=64,MINES=10;
function around(i){
 const r=Math.floor(i/W),c=i%W,out=[];
 for(let y=r-1;y<=r+1;y++)for(let x=c-1;x<=c+1;x++)
  if(y>=0&&y<W&&x>=0&&x<W&&(y!==r||x!==c))out.push(y*W+x);
 return out;
}
function newMines(){return{mines:[],open:[],flags:[],over:""}}
function reveal(s,i,rand=Math.random){
 if(s.over||s.flags.includes(i)||s.open.includes(i))return s;
 if(!s.mines.length){
  const safe=new Set([i,...around(i)]),pool=[...Array(N).keys()].filter(n=>!safe.has(n));
  while(s.mines.length<MINES)s.mines.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);
 }
 if(s.mines.includes(i)){s.over="lost";return s}
 const todo=[i];
 while(todo.length){
  const n=todo.pop();
  if(s.open.includes(n)||s.flags.includes(n))continue;
  s.open.push(n);
  if(!around(n).some(a=>s.mines.includes(a)))todo.push(...around(n));
 }
 if(s.open.length===N-MINES)s.over="won";
 return s;
}
function toggleFlag(s,i){
 if(s.over||s.open.includes(i)||(!s.flags.includes(i)&&s.flags.length>=MINES))return s;
 s.flags=s.flags.includes(i)?s.flags.filter(f=>f!==i):[...s.flags,i];
 return s;
}
function validMines(s){
 const list=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(n=>Number.isInteger(n)&&n>=0&&n<N);
 if(!s||!list(s.mines)||!list(s.open)||!list(s.flags)||!["","won","lost"].includes(s.over))return false;
 if(s.mines.length!==MINES&&(s.mines.length||s.open.length||s.over))return false;
 if(s.open.some(n=>s.mines.includes(n)||s.flags.includes(n)))return false;
 return (s.over==="won")===(s.open.length===N-MINES);
}
function slideLine(line){
 const v=line.filter(Boolean),out=[];let gain=0;
 for(let i=0;i<v.length;i++){
  if(v[i]===v[i+1]){out.push(v[i]*2);gain+=v[i]*2;i++}
  else out.push(v[i]);
 }
 while(out.length<4)out.push(0);
 return{out,gain};
}
function addTile(cells,rand){
 const free=cells.map((v,i)=>v?-1:i).filter(i=>i>=0);
 if(free.length)cells[free[Math.floor(rand()*free.length)]]=rand()<0.9?2:4;
}
function newMerge(rand=Math.random){
 const cells=Array(16).fill(0);addTile(cells,rand);addTile(cells,rand);
 return{cells,score:0};
}
function move(s,dir,rand=Math.random){
 const cells=s.cells.slice();let gain=0;
 for(let k=0;k<4;k++){
  const idx=[0,1,2,3].map(j=>dir==="left"?k*4+j:dir==="right"?k*4+3-j:dir==="up"?j*4+k:(3-j)*4+k);
  const r=slideLine(idx.map(i=>s.cells[i]));
  idx.forEach((i,j)=>cells[i]=r.out[j]);gain+=r.gain;
 }
 if(cells.every((v,i)=>v===s.cells[i]))return s;
 addTile(cells,rand);
 return{cells,score:s.score+gain};
}
function stuck(c){return c.every((v,i)=>v&&(i%4===3||v!==c[i+1])&&(i>11||v!==c[i+4]))}
function validMerge(s){
 return !!s&&Array.isArray(s.cells)&&s.cells.length===16&&Number.isSafeInteger(s.score)&&s.score>=0&&
  s.cells.every(v=>v===0||(Number.isSafeInteger(v)&&v>=2&&Number.isInteger(Math.log2(v))))&&s.cells.some(Boolean);
}

for(const [id,route,art,rules,frRules,valid] of [
 ["minefinder","mines","⚑","Open safe squares and flag mines.","Ouvrez les cases sûres et marquez les mines.",s=>validMines(s)&&!s.over&&(s.open.length>0||s.flags.length>0)],
 ["mergetiles","merge","2²","Combine matching tiles and aim for 2048.","Fusionnez les tuiles identiques et visez 2048.",s=>validMerge(s)&&!stuck(s.cells)]
]){
 const [title,frTitle]=gameNames[id]
 registerGame({id,title,frTitle,art,rules,frRules,arcade:route,arcadeValid:valid,category:"puzzle"})
}
})()
