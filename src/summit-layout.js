// 十八座山的地形，只在首次进山时生成。每条山道的采样点同时用于画面、碰撞和寻路。
const summits=[],passes=[],trailSections=[],lookouts=[],mountainWays=[],ridgeBins=new Map();
const ridgeY=1.32,binSize=840;
const bits18=mask=>mountainNames.filter((_,i)=>mask&(1<<i)).length;
const inRange=(a,x,y)=>Math.abs(a.x-runner.x)<x&&Math.abs(a.y-runner.y)<y;
const seenPeak=i=>!!((guild.seen|guild.won)&(1<<i));
const trailRegion=i=>['青岚岭','丹枫峡','霜天关'][Math.floor(i/6)];
const peakNames=['桂雨坪','白玉涧','双溪瀑','青狐坳','羽松岩','听雷崖','伏猿潭','流霞岭','晚照台','赤羽峡','落枫渡','归雁峰','云根栈','石门关','霜铃谷','闻鸡坡','冰泉涧','天外台'];
const summitHeight=[1572,1893,2106,1784,2532,2834,2154,2492,2675,3085,2917,3280,3541,3785,4022,4374,4618,5046];
function ridgeNode(x,y,i,h=0){return {x,y,i,h,links:[]}}
function ridgeRandom(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
function addSection(a,b,way,r){
 let e={a,b,way,r,index:way.chain.length-1,id:trailSections.length};
 trailSections.push(e);a.links.push(e);b.links.push(e);
 const bin=n=>Math.floor(n/binSize);
 const reach=r+240;
 for(let x=bin(Math.min(a.x,b.x)-reach);x<=bin(Math.max(a.x,b.x)+reach);x++){
  for(let y=bin(Math.min(a.y,b.y)-reach);y<=bin(Math.max(a.y,b.y)+reach);y++){
   let key=x*1000+y;
   if(!ridgeBins.has(key))ridgeBins.set(key,[]);
   ridgeBins.get(key).push(e)
  }
 }
}
// 经过每一处拐点的三次曲线。路肩随地势收窄，山口、歇脚亭和交战处留出空地。
function ridgeWay(owner,kind,knots,width){
 let way={owner,kind,chain:[knots[0]],id:mountainWays.length,length:0};
 mountainWays.push(way);
 for(let j=0;j<knots.length-1;j++){
  let a=knots[j-1]||knots[j],b=knots[j],c=knots[j+1],d=knots[j+2]||c;
  let steps=Math.max(3,Math.ceil(dist(b,c)/90));
  for(let k=1;k<=steps;k++){
   let t=k/steps;
   function curve(key){
    let p=a[key],q=b[key],s=c[key],z=d[key];
    return q+.5*t*(s-p+t*(2*p-5*q+4*s-z+t*(3*q-p-3*s+z)))
   }
   let next=k===steps?c:ridgeNode(curve('x'),curve('y'),t<.5?b.i:c.i,mix(b.h,c.h,t));
   let last=way.chain.at(-1),travel=dist(last,next);way.length+=travel;
   let phase=way.length/241+way.id*2.31;
   let r=width+21*Math.sin(phase)+9*Math.sin(phase*2.7);
   for(let p of [b,c])if(p.open){
    let u=Math.min(1,dist(next,p)/(1.5*p.open));
    r=Math.max(r,mix(p.open,width,u*u*(3-2*u)))
   }
   addSection(last,next,way,r);
   way.chain.push(next)
  }
 }
 return way
}
function buildMountain(i){
 const row=Math.floor(i/6),col=row===1?11-i:i%6;
 const random=ridgeRandom(1877+i*4583),side=i%2?-1:1;
 let x=col*8380+Math.sin(i*7)*258,y=(2-row)*9200+Math.sin(i*4.7)*222;
 let top=6060+random()*665,baseHeight=160+row*552+i*18;
 function local(u,v,open=0){
  let fraction=Math.min(1,Math.max(0,v/top));
  let n=ridgeNode(x+side*u,y-v,i,mix(baseHeight,summitHeight[i],fraction));
  n.open=open;return n
 }
 let base=local(0,0,442),peak=local(160+random()*444,top,490);
 let s={i,base,peak,legs:[],turns:[],herbSites:[],enemySites:[]};
 summits.push(s);
 let count=[5,4,5,6,4,6][(i+row)%6];
 // 山腰左右交错的回头弯。不同山峰有不同的转弯数、偏向、坡长和起伏。
 for(let j=0;j<count;j++){
  let h=(j+.83)*top/(count+.86);
  s.turns.push(local((j%2?-1:1)*(1140+random()*782),h+random()*250-125,298+random()*84))
 }
 let stops=[base,...s.turns,peak];
 let level=Math.floor(count/2);
 s.rest=stops[level+1];s.rest.open=415;s.gate=stops[count];
 for(let j=0;j<stops.length-1;j++){
  let a=stops[j],b=stops[j+1],dir=Math.sign(b.x-a.x);
  let bends=[a],length=Math.abs(a.x-b.x);
  let turnA=(j===0?0:190),turnB=j===count?0:190;
  let amount=length>2200?9:5;
  for(let k=1;k<amount;k++){
   let t=k/amount,variation=Math.sin(Math.PI*t);
   let u=t*t*(3-2*t);
   let px=mix(a.x,b.x,u)+dir*variation*(random()-.5)*183;
   let rise=(k===1?turnA:k===amount-1?-turnB:0)*.37;
   let py=mix(a.y,b.y,t)-rise+variation*(Math.sin(t*(10.5+i%4)+i*3+j)*159+(random()-.5)*166);
   let n=ridgeNode(px,py,i,mix(baseHeight,summitHeight[i],(y-py)/top)+variation*(random()-.5)*52);
   if(k===Math.floor(amount/2)&&j%2)n.open=288;
   bends.push(n)
  }
  bends.push(b);
  let way=ridgeWay(s,'climb',bends,169+random()*44);
  s.legs.push(way);
  let at=f=>way.chain[Math.round((way.chain.length-1)*f)];
  s.herbSites.push(at(.24+random()*.13),at(.7+random()*.12));
  if(j<count)s.enemySites.push(j%2?at(.54):at(.83))
 }
 // 一条绕外崖的岔路，两端接回主路；另一侧有一条伸入峡谷的寻宝小径。
 let low=s.turns[0],high=s.turns[2],h1=y-low.y,h2=y-high.y;
 let mid=(h1+h2)/2;
 let outside=[low,local(2300,h1+133),local(2520,h1+463),local(2990,mid-169),local(2870,mid+230,325),local(2360,h2-336),local(2390,h2-63),high];
 s.outer=ridgeWay(s,'bypass',outside,148);
 s.fall=outside[4];s.herbSites.push(outside[2],s.fall);
 s.enemySites.push(s.fall);
 let root=s.turns[count>4?3:1],h=y-root.y;
 let tip=local(-2990,h+650,309);
 s.spur=ridgeWay(s,'spur',[root,local(-2160,h+170),local(-2380,h-79),local(-2710,h+28),local(-2650,h+353),tip],146);
 s.tip=tip;s.herbSites.push(tip);lookouts.push({i,tip});
 s.enemySites.push(peak);
 // 在回头弯的路肩安置歇脚亭，留出足够宽的过人通道。
 let space=-1;
 for(let j=0;j<36;j++){
  let a=j*Math.PI/36,p=point(s.rest.x+Math.cos(a)*273,s.rest.y-Math.sin(a)*196);
  let gap=ridgeFoot(p).d;
  if(gap>space){space=gap;s.pavilion=p}
 }
 s.restPlace=point(mix(s.rest.x,s.pavilion.x,.29),mix(s.rest.y,s.pavilion.y,.29)+30);
 s.summitMark=point(peak.x,peak.y-135)
 s.waymarks=mountainMarks(s)
}
function linkPeaks(i,j){
 let s=summits[i],other=summits[j],across=Math.abs(s.base.x-other.base.x)>4400;
 let a=s.base,b=other.base;
 if(!across){
  if(a.y>b.y)a=s.peak;else b=other.peak
 }
 let knots=[a],n=across?20:8,random=ridgeRandom(309+i*783+j*481);
 for(let k=1;k<n;k++){
  let t=k/n,offset=(Math.sin(5*Math.PI*t+i)*258+Math.sin(12*Math.PI*t+j)*99+random()*195-84)*Math.sin(t*Math.PI);
  let x=mix(a.x,b.x,t)+(across?0:offset),y=mix(a.y,b.y,t)+(across?offset:0);
  let q=ridgeNode(x,y,t<.5?i:j,mix(a.h,b.h,t)+Math.sin(t*TAU)*71);
  if(across&&(k===5||k===15)){
   q.open=302;let home=k===5?s:other;
   home.herbSites.push(q)
  }
  knots.push(q)
 }
 knots.push(b);
 let way=ridgeWay(s,'pass',knots,170);
 Object.assign(way,{i,j,across});
 passes.push(way)
}
function makeRange(){
 if(summits.length)return;
 for(let i=0;i<18;i++)buildMountain(i);
 for(let i=0;i<17;i++)linkPeaks(i,i+1);
 for(let pair of [[0,11],[2,9],[4,7],[10,13],[8,15],[6,17]])linkPeaks(...pair)
}
function localEdges(p){
 return ridgeBins.get(Math.floor(p.x/binSize)*1000+Math.floor(p.y/binSize))||[]
}
function ridgeFoot(p,edgeDistance=false){
 let score=Infinity,best;
 for(let e of localEdges(p)){
  let {a,b}=e,dx=b.x-a.x,dy=(b.y-a.y)*ridgeY;
  let t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy*ridgeY)/(dx*dx+dy*dy||1)));
  let x=a.x+dx*t,y=a.y+dy*t/ridgeY,d=Math.hypot(p.x-x,(p.y-y)*ridgeY);
  let gap=edgeDistance?d-e.r:d;
  if(gap<score){score=gap;best={e,t,x,y,d,gap}}
 }
 return best
}
function mountainFoot(p){
 let f=ridgeFoot(p,true);
 if(!f)return null;
 if(f.gap<=0)return p;
 return point(mix(f.x,p.x,f.e.r/f.d),mix(f.y,p.y,f.e.r/f.d))
}
function insidePavilion(p){
 return summits.some(({pavilion:r})=>Math.abs(p.x-r.x)<112&&p.y<r.y+64&&p.y>r.y-84)
}
function trailMove(p,v,len){
 for(let left=len;left>.001;left-=18){
  let step=Math.min(18,left),q=mountainFoot(point(p.x+v.x*step,p.y+v.y*step));
  if(!q||dist(q,p)>step*1.6)break;
  if(insidePavilion(q))break;
  p.x=q.x;p.y=q.y
 }
}
