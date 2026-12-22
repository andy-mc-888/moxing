// 四处石板广场各取内侧凸多边形，给跑步时前倾的身形和脚下的影子留出空间。
// 目标和起点都在凸多边形内时，它们之间的整条直线也在广场内。
const squares=[
 [[380,337],[1135,337],[1248,554],[1280,630],[885,782],[715,782],[277,629]],
 [[430,344],[1135,344],[1268,608],[870,780],[730,780],[306,625]],
 [[442,352],[1128,352],[1305,612],[876,782],[724,782],[300,620]],
 [[462,340],[1154,340],[1276,630],[870,780],[730,780],[320,626]]
].map(vertices=>vertices.map(([x,y])=>point(x,y)));
function closestOnLine(p,a,b){
 let dx=b.x-a.x,dy=b.y-a.y;
 let t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
 return point(a.x+dx*t,a.y+dy*t)
}
function onSquare(p,t=city){
 let polygon=squares[t],best=Infinity,nearest,inside=true;
 for(let i=0;i<polygon.length;i++){
  let a=polygon[i],b=polygon[(i+1)%polygon.length];
  if((b.x-a.x)*(p.y-a.y)<(b.y-a.y)*(p.x-a.x))inside=false;
  let q=closestOnLine(p,a,b),d=dist(p,q);
  if(d<best){best=d;nearest=q}
 }
 return inside?p:nearest
}

// 驿道按底图 1600 × 900 描点。每段保留整条支路的方向，按住同一个键就能走过弯道。
const roads=[],roadPoints=new Map();
function road(x,y,...bends){
 let end=point(...bends.at(-1));
 let horizontal=Math.abs(end.x-x)>Math.abs(end.y-y);
 let axis=horizontal?point(Math.sign(end.x-x),0):point(0,Math.sign(end.y-y));
 let a;
 for(let [u,v] of [[x,y],...bends]){
  let key=u+','+v;
  if(!roadPoints.has(key))roadPoints.set(key,{x:2*u,y:2*v,links:[]});
  let b=roadPoints.get(key);
  if(a){
   let edge={a,b,axis};
   a.links.push(edge);b.links.push(edge);roads.push(edge)
  }
  a=b
 }
}
road(315,510,[317,486],[333,451],[331,437]);
road(331,437,[324,417],[332,385],[317,349],[323,327],[343,301],[384,275],[416,251]);
road(416,251,[454,258],[487,252],[513,240],[548,216],[569,206],[620,192],[678,207],[707,209],[748,203],[775,204],[801,216]);
road(801,216,[838,206],[892,209],[936,198],[969,194],[1011,205],[1026,218],[1045,242],[1071,254],[1101,262],[1137,277],[1196,290]);
road(1196,290,[1247,304],[1266,320],[1264,344],[1242,392],[1248,433]);
road(1248,433,[1247,453],[1266,487],[1261,513]);
road(331,437,[374,431],[438,444],[467,443],[544,427],[585,433],[629,443],[692,439],[748,434],[795,435]);
road(795,435,[841,439],[917,428],[943,427],[1012,446],[1041,444],[1091,430],[1162,440],[1205,437],[1248,433]);
road(801,216,[800,238],[786,277],[786,316],[799,355],[794,401],[795,435]);
road(795,435,[798,506],[792,548],[805,590],[792,629],[798,673]);
road(580,703,[620,692],[676,681],[733,687],[798,673]);
road(798,673,[850,683],[907,677],[968,691],[1004,681]);
const nodes=[[315,510],[1196,290],[416,251],[1261,513]].map(([x,y])=>point(x*2,y*2));
const entrances=[...nodes,point(1160,1406),point(2008,1362)];
const entranceTown=[0,1,2,3,0,3];
function roadFoot(p,network=roads){
 let best=Infinity,foot;
 for(let edge of network){
  let q=closestOnLine(p,edge.a,edge.b),d=dist(p,q);
  if(d<best){best=d;foot={q,edge}}
 }
 return foot
}
const opposite=(edge,p)=>edge.a===p?edge.b:edge.a;
// 在路口前后按转向键，先沿当前路段抵达相邻路口，再接上对应支路。
function turnApproach(p,edge,v){
 let limit=185,first;
 for(let corner of [edge.a,edge.b]){
  let at=corner,previous=edge,length=dist(p,corner);
  while(length<limit){
   let choices=at.links.filter(e=>e!==previous);
   if(choices.some(e=>(e.a===at?1:-1)*(e.axis.x*v.x+e.axis.y*v.y)>0)){
    limit=length;first=corner;break
   }
   if(choices.length!==1)break;
   previous=choices[0];
   let next=opposite(previous,at);
   length+=dist(at,next);at=next
  }
 }
 return first
}
// 键盘只沿当前路段移动，到了路口才选下一段。每帧剩余步长依次沿折线消耗。
function followRoad(v,length){
 let p=point(runner.x,runner.y);
 while(length>.001){
  let {q,edge}=roadFoot(p);
  let vertex=[edge.a,edge.b].find(a=>dist(a,q)<.001);
  let best=.01,next;
  for(let e of vertex?vertex.links:[edge]){
   let sign=e.axis.x*v.x+e.axis.y*v.y;
   let target=vertex?opposite(e,vertex):sign>0?e.b:e.a;
   let score=target===e.b?sign:-sign;
   if(score>best){best=score;next=target}
  }
  if(!next){
   if(vertex){
    for(let e of vertex.links){
     let other=opposite(e,vertex);
     if(turnApproach(vertex,e,v)===other){next=other;break}
    }
   }else next=turnApproach(p,edge,v)
  }
  if(!next)break;
  let d=dist(p,next);
  if(d>length)return point(mix(p.x,next.x,length/d),mix(p.y,next.y,length/d));
  p=next;length-=d
 }
 return point(p.x,p.y)
}
// 点击地面、小地图及委托引路共用这张路网。两端可落在任意一段的中途。
function roadPath(origin,target,network=roads){
 let from=roadFoot(origin,network),to=roadFoot(target,network);
 if(from.edge===to.edge)return [to.q];
 let cost=new Map(),toward=new Map(),todo=new Set();
 for(let end of [to.edge.a,to.edge.b]){
  cost.set(end,dist(to.q,end));toward.set(end,to.q);todo.add(end)
 }
 while(todo.size){
  let p;
  for(let v of todo)if(!p||cost.get(v)<cost.get(p))p=v;
  todo.delete(p);
  for(let e of p.links){
   let q=opposite(e,p),d=cost.get(p)+dist(p,q);
   if(d<(cost.get(q)??Infinity)){cost.set(q,d);toward.set(q,p);todo.add(q)}
  }
 }
 let {a,b}=from.edge;
 let p=dist(from.q,a)+cost.get(a)<dist(from.q,b)+cost.get(b)?a:b;
 let path=[];
 while(p){
  if(dist(path.at(-1)||origin,p)>.001)path.push(point(p.x,p.y));
  p=toward.get(p)
 }
 return path.length?path:[to.q]
}
