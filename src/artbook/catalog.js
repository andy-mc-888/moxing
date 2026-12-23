// 各卷只列定稿、设定和游戏采用的动作。源文件和生成记录随 art 目录保存。
const catalog = []
function entry(section, name, caption, group, pages) {
  catalog.push({ section, name, caption, pages: pages.map(([label, file, once=false]) =>
    ({label, once, path: file.includes('/') ? file : group + '/' + file})) })
}

entry('人物', '沈砚', '御风少年 · 沈砚', 'shen', [
  ['角色定稿','anchor.png'], ['六面转身','turn.png'], ['喜怒神态','faces.png'],
  ['凝神','zen.png'], ['开眼','gaze.png'], ['起身贯拳','fist.png'],
  ['待机','idle.gif'], ['侧跑','dash.gif'], ['迎面跑','toward.gif'], ['向远处跑','away.gif'],
  ['出拳','punch.gif',true], ['推掌','palm.gif',true], ['飞踢','kick.gif',true], ['卸势','ward.gif',true], ['踏风','leap.gif',true],
  ['传承 · 贯拳','rise.gif',true]
])
for (const [id, name, where, other] of [
  ['lu','陆掌柜','云津港 · 商队','义仓'], ['jiang','江船长','云津港 · 船队'], ['lin','林捕头','云津港 · 巡捕队'],
  ['su','苏药师','青竹镇 · 西坡药圃'], ['fang','方茶农','青竹镇 · 南岸茶帮','泉社'], ['jing','净远师父','青竹镇 · 竹林古寺'],
  ['tie','鲁铁匠','雁回关 · 西炉铁坊','修桥社'], ['xu','许驿使','雁回关 · 东驿马厩'], ['bai','白都尉','雁回关 · 北城守军'],
  ['gu','顾灯师','灯河城 · 西市灯棚','渡灯会'], ['yan','严司丞','灯河城 · 东岸水署'], ['yun','云班主','灯河城 · 北街戏台'],
  ['qing','青羽','孔雀翎'], ['shan','山君','玄天号']
]) {
  const pages = [['转面与神态',id + '.png']]
  if (id === 'lu') pages.push(['角色底稿','lu-anchor.png'])
  if (!['qing','shan'].includes(id)) pages.push(['街头待机','rest/' + id + '.gif'])
  if (other) pages.push([other,'rest/' + id + '-work.gif'])
  entry('人物',name,where,'towns',pages)
}
for (const [group, id, name, move] of [
  ['guardians','ferry','渡头客','云津港 · 连环掌'], ['guardians','spring','听泉客','青竹镇 · 移影掌'],
  ['guardians','bridge','断桥客','雁回关 · 撼山劲'], ['guardians','stage','藏灯客','灯河城 · 移影掌'],
  ['school','qingyi','疾行客','连环掌'], ['school','tiewan','铁臂客','撼山劲'], ['school','ziying','紫衣客','移影掌']
]) entry('武场',name,move,group,[['架势与神态',id + '.png'],['进步',id + '-walk.gif'],['出招',id + '-hit.gif',true]])

for (const [id, name, product] of [
  ['tea','临水茶客','云茶'], ['weaver','织金娘子','绢帛'], ['medicine','行脚郎中','药材'],
  ['caravan','沙海驼商','青羽扇'], ['mystic','云游道人','绢帛'], ['broker','驿路掌柜','云茶']
]) entry('商行',name,'江南商行 · '+product,'market',[
  ['转面与神态',id+'.png'],['进店',id+'-walk.gif'],['停步招呼',id+'-greet.gif',true]
])

for (const [id, name, title, effect] of [
  ['tiger','白虎','令丘山 · 白虎断雪',['风雷','wind.gif']],
  ['flame','朱雀','朱雀焚川',['烈焰','fire.gif']], ['wave','青龙','青龙回澜',['浪涌','surf.gif']],
  ['lushu','鹿蜀','招摇山 · 踏风惊尘'], ['turtle','旋龟','堂庭山 · 玄甲镇山'], ['moon','瑶鹿','杻阳山 · 双泉映月'],
  ['fox','九尾狐','青丘山 · 九焰追魂'], ['luan','青鸾','羽山 · 青羽返生'], ['kui','夔','流波山 · 夔雷震野'],
  ['ape','长右','长右山 · 四影崩云'], ['fish','文鳐','浮玉山 · 飞鳞逐浪'], ['panther','玄豹','亶爰山 · 玄豹掠影'],
  ['phoenix','凤凰','丹穴山 · 丹凤燎原'], ['rhino','金犀','柢山 · 金犀破阵'], ['bifang','毕方','瞿父山 · 毕方天火'],
  ['ying','应龙','箕尾山 · 龙卷沧澜'], ['suanni','狻猊','石城山 · 狻猊震魄'], ['chong','重明鸟','鸡山 · 重明破晓'],
  ['xuan','玄武','柜山 · 玄武凝霜'], ['zhu','烛龙','天虞山 · 烛龙开天']
]) {
  const pages = [['形态与神态',id+'.png']]
  if (id === 'tiger') pages.push(['白虎底稿','tiger-anchor.png'])
  pages.push(['灵兽动作',id+'-move.gif'])
  if (effect) pages.push(effect)
  entry('神兽',name,title,effect?'spirits':'peaks',pages)
}
for (const [id, name, title] of [
  ['baize','白泽','悬赏 · 云镜折光'], ['eagle','大鹏','悬赏 · 扶摇风眼'], ['snake','化蛇','悬赏 · 沧浪回卷'], ['kite','铜鸢','悬赏 · 天机雷枢'],
  ['frost','玄武','天机坊 · 驭冰'], ['serpentine','青龙','天机坊 · 逐云'], ['fangs','白虎','天机坊 · 破空'],
  ['scarlet','朱雀','天机坊 · 焚羽'], ['king','天枢兽王','天机坊 · 炉心'], ['cicada','巡天蝉','天机坊 · 巡卫']
]) entry('云上',name,title,'sky',[['形态与神态',id+'.png'],['飞行',id+'-move.gif']])

entry('百物','灵草','十八山 · 三参三藤','wares',[
  ['六种药灵','plants.png'],['朱果参','redroot.gif'],['紫星藤','purple.gif'],['金须参','golden.gif'],
  ['月华藤','moonleaf.gif'],['雪玉参','snow.gif'],['赤霞藤','blush.gif']
])
entry('百物','丹药与灵材','云露丹房 · 山珍丹房','wares',[['六味丹药','alchemy.png'],['灵材与原料','ore.png']])
entry('百物','本命珍材','十八山 · 守峰之宝','wares',[['鹿蜀至玄豹','relic1.png'],['凤凰至烛龙','relic2.png']])
entry('百物','四城委托','物资 · 引路 · 寻物 · 操作','wares',[
  ['粮袋与货物','parcel.png'],['灯笼与纸鸢','wayfare.png'],['印信与钟台','stations.png'],['机件与灯芯','fittings.png'],['沙燕纸鸢','swallow.gif']
])
entry('百物','行旅','山路 · 四城 · 江南商行','wares',[
  ['行囊随身物','supplies.png'],['货品','wares.png'],['摊位与器物','civics.png'],['宝箱与奖励','chest.png'],
  ['开启传承宝匣','opening.gif',true]
])
entry('御风','水墨战机','沈砚 · 追击、破阵与护航','airframes',[
  ['玄燕 · 追风','swallow.png'],['白虎 · 破阵','fang.png'],['鲲鹏 · 护航','roc.png']
])
for (const [id, name, move, level] of [
  ['brush','飞墨','御笔',1], ['sword','赤霄','御剑',3], ['crane','青鸾','乘鹤',6],
  ['bird','金凰','机关木凤',9], ['kirin','玉麟','麒麟踏云',12], ['dragon','紫蛟','驭龙',15], ['kun','天枢','负星神鲲',18]
]) entry('御风',name,'沈砚 · '+move+' · '+level+' 级','wind',[
  ['飞行原画',id+'.png'],['御风',id+'-move.gif']
])
for (const [id, name, story, action] of [
  ['qing','青羽','一翎渡江','乘翎'], ['barge','金帆云舟','护送稻种','扬帆'],
  ['crow','机关隼','拦路先锋','掠空'], ['bat','魇蝠','紫翼追兵','振翅'],
  ['tortoise','玄铁兽舟','披甲迎敌','划桨'], ['citadel','玄天号','山君的虎首楼船','破云']
]) entry('御风',name,story,'skyway',[['飞行原画',id+'.png'],[action,id+'-move.gif']])
entry('御风','长空画卷','主界面 · 水墨轮播','covers',
  Object.entries(require('../../art/covers/sources.json')).map(([file,art])=>[art.title,file]))
entry('御风','御笔凌云','早期封面与城中入口','skyway',[['初稿','cover.png'],['御风阁','gate.png']])
entry('御风','旧版对照','旧版飞机 · 原画留存','fleet',[
  ['飞墨与机群','skycast.png'],['赤霄 · 青鸾 · 金凰','planes.png'],['玉麟 · 紫蛟 · 天枢','elite.png']
])
entry('御风','朱帆商船','云津港 · 江上护航','fleet',[['船身侧视','boat.png']])
module.exports = catalog
