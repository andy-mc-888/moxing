const skyRecipes=[
 ['凝霞丹','空战气血 +12',4,1],
 ['雷泽丹','飞墨威力 +5%',5,2],
 ['驻云丹','护送目标耐久 +18',6,2]
];
function elixirDesk(message=''){
 let s='<div class="dispatch">'+guildIcon('bizprops',2,112,100)+'<div class="ingredients">'+guildIcon('rareOre',4,32,35)+'灵草 '+guild.herb+' 株　'+guildIcon('rareOre',5,32,35)+'云露 '+guild.dew+' 瓶<small>云露丹炼成即服，每种可服五次，永久生效。</small></div>'+sideButton('tab 3','空中采药')+sideButton('shelf','山珍丹房')+'</div>';
 for(let [i,[name,tip,cost,dew]] of skyRecipes.entries()){
  let n=guild.elixirs[i];
  s+='<div class="craftLine">'+guildIcon('tonic',i,54,52)+'<b>'+name+'　'+n+' / 5</b><span>'+tip+'</span>'+sideButton('refine '+i,n===5?'已圆满':cost+' 灵草 + '+dew+' 云露　炼制',n>=5||guild.herb<cost||guild.dew<dew,'redBtn')+'</div>'
 }
 s+='<div class="dispatch">'+[[0,2],[1,3],[4,4]].map(([i,c])=>sideButton('brew '+i,c+' 灵草 · '+goods[i][0],guild.herb<c)).join('')+'</div>';
 sidePanel(s+'<footer>'+(message||'回春丸和醒神茶供地面交手使用，松烟墨在空中补充墨意。')+'</footer>',3,'云露丹房');
 if(message)brewAnimation($('panel').querySelector('canvas'))
}
function brewAnimation(pot){
 // 光点依次向炉口聚拢，结成一颗升起的丹药。
 pot.classList.add('brewPulse');
 let sprite=document.createElement('span');
 sprite.className='furnace';
 pot.replaceWith(sprite);sprite.append(pot);
 for(let i=0;i<12;i++){
  let spark=document.createElement('i'),a=i*TAU/12;
  sprite.append(spark);
  spark.animate([
   {transform:'translate('+Math.cos(a)*86+'px,'+Math.sin(a)*46+'px) scale(.45)',opacity:0},
   {transform:'translate('+Math.cos(a+1)*57+'px,'+Math.sin(a+1)*34+'px)',opacity:1,offset:.38},
   {transform:'translate(0,0) scale(.41)',opacity:1}
  ],{duration:620,delay:i*23,easing:'ease-in'})
 }
}
function makeElixir(n){
 let [name,tip,c,d]=skyRecipes[n];
 if(guild.elixirs[n]>=5||guild.herb<c||guild.dew<d)return;
 guild.elixirs[n]++;guild.herb-=c;guild.dew-=d;saveGuild();
 elixirDesk('炼成「'+name+'」　·　'+tip+'　·　已服用');
 tone(301,.62,.06,509);tone(598,.71,.065,1190,'sine',.16)
}
