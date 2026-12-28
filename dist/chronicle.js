/* Local-only battle chronicle. The share sheet opens only by explicit click. */
function chronicle($){
 const SITE='fanren.bitfern.nz';
 const el=$('#name'),rename=$('#rename'),preview=$('#preview'),message=$('#shareNote');
 let frames=[],result=null,selected=0,revision=0,png=null,lastShot=-4;
 const clean=x=>Array.from((x||'').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,10).join('')||'无名客';
 try{el.value=clean(localStorage.getItem('tn.alias')||'厉飞雨')}catch{el.value='厉飞雨'}
 function name(){return clean(el.value)}
 function persist(){try{localStorage.setItem('tn.alias',name())}catch{}}
 el.onchange=()=>{el.value=name();persist()};
 rename.oninput=()=>{el.value=rename.value;persist();if(result)display()};
 rename.onchange=()=>{rename.value=name()};
 function reset(){frames=[];selected=0;lastShot=-4;result=null;png=null;revision++;message.textContent='';persist()}
 // Sample the rendered buffers in the same frame, before WebGL discards them.
 function capture(t,kind,world,fx,hand){
  if(t-lastShot<.5||frames.some(f=>f.kind===kind))return;
  lastShot=t;
  const c=document.createElement('canvas');c.width=1280;c.height=720;
  const g=c.getContext('2d'),W=world.width,H=world.height;
  const s=Math.max(c.width/W,c.height/H),w=W*s,h=H*s;
  if(world.style.display!=='none')g.drawImage(world,(1280-w)/2,(720-h)/2,w,h);
  else{g.fillStyle='#513830';g.fillRect(0,0,1280,720)}
  g.drawImage(fx,(1280-w)/2,(720-h)/2,w,h);
  if(hand&&hand.naturalWidth){
   let size=hand.id==='weapon'?556:418;
   g.drawImage(hand,hand.id==='palm'?-23:1303-size,756-size*hand.naturalHeight/hand.naturalWidth,size,size*hand.naturalHeight/hand.naturalWidth)
  }
  frames.push({kind,canvas:c})
 }
 function build(d){
  const {won,stage,training,avoided,precise,best,damage,mergeFail,counts,perfects}=d;
  const score=Math.round((50*avoided+20*precise+10*best)/d.total+(won?15:0)+(won?5*Math.max(0,3-damage)/3:0));
  const keys=['e','q','a','s','w'],opportunities=d.quotas||{a:15,q:8,e:7,s:5,w:6};
  const value=k=>(counts[k]+2*perfects[k])/opportunities[k];
  const master=!avoided?'none':d.saves>=2?'x':keys.sort((a,b)=>value(b)-value(a))[0];
  // A keepsake introduced in the first paragraph returns in the final line.
  // Three lives per mastery. The run's numbers pick one, so renaming never rewrites the story.
  const lives={
   e:[['惜符人','越国 · 黄枫谷弟子','半纸朱砂留一线，一生算尽几灵铢。',
   '黄枫谷一个看守药园的弟子。旁人练符用整张符纸，他将一张裁作四片。师兄笑他小气，他道：“画坏一张，便少吃三日丹药。”',
   '天南与慕兰交兵，他领了三张金刚符。临行时，竟取出一把小剪。', 
   '战后清点余物，三张符都在。剪去的只是纸角，角上有个极小的“归”字。',
   '同门在灰里拾得那把小剪，刃上还夹着一角黄纸。展开看时，上书一个“归”字。'],
   ['补盾人','越国 · 天阙堡弟子','一面旧盾千回补，半生不肯换新铜。',
   '天阙堡管库房的弟子。堡中法盾坏了，旁人都领新的，他偏拿回去补。一面青铜盾补了十一回，钉满了大小铜钉。',
   '阗天城外火云压顶，他举起那面旧盾。第十二道裂口，是替身旁一个不相识的小师妹挡下的。',
   '回堡后，他照旧坐在库房里补盾。那天添的铜钉，他特意挑了一颗最亮的。',
   '堡中清点遗物，那面盾上铜钉十二颗。最新那颗，被一个小师妹悄悄摸得发亮。'],
   ['画阵生','越国 · 清虚门弟子','一笔朱砂留半阵，十年墨迹待人圆。',
   '清虚门弟子，画了十年护身阵图，没有一张画完。师父问他缘故，他说最后一笔，要留给用阵的人。',
   '慕兰灵术压来，他把未完的阵图拍在同门背上。那最后一笔，终究是他自己补上的。',
   '战后他又画起新阵图。这回每张图的角上都多了一笔，旁注两个小字：“备用”。',
   '同门揭下背上的阵图，朱砂未干。那最后一笔拖得极长，一直画出了纸外。']],
   q:[['赊剑客','溪国 · 落云宗弟子','三分月色磨残铁，十载青锋尚欠钱。',
   '落云宗外门弟子。初入坊市，赊得一柄乌铁飞剑。店主怕他赖账，特在剑脊刻下“尚欠灵石七枚”。',
   '阗天城外，慕兰法士祭出一面铜镜。剑光每过一回，那几个字便在镜面上照得分明。',
   '他回坊市还债。店主却道：“这阵子来买剑的，都指名要那柄欠七枚灵石的。你那笔账，早平了。”',
   '飞剑自行飞回了坊市，在门前盘桓三日。店主搬来梯子，亲手将那行字磨了去。'],
   ['钝剑生','溪国 · 古剑门弟子','剑冢千锋皆有主，独将钝铁作知音。',
   '古剑门入门那年，剑冢里没有一柄飞剑肯认他。他捡了柄没人要的钝剑，每夜在溪边磨上一个时辰。',
   '阗天城外，那柄钝剑头一回自己出了鞘，连断三道赤刃。剑身的磨痕在火光里亮成一线。',
   '归山后，剑冢里有柄古剑忽然低鸣。他没理会，照旧去溪边磨他的钝剑。',
   '后来有人路过溪边，见石上磨出一道浅槽。槽里积着雨水，映得像一柄剑。'],
   ['半拍客','溪国 · 百巧院弟子','木偶无心随剑舞，一人对影作双人。',
   '百巧院弟子，剑诀学得平平，却做了具木傀儡陪自己练剑。傀儡出剑总慢半拍，他也跟着慢半拍。',
   '边界一战，他头一回独自掐诀。剑光出得极准，因为心里还数着那半拍。',
   '回院后，他把傀儡拆了重装，让它快了半拍。从此两人对剑，再分不出胜负。',
   '那具木傀儡被同门带回百巧院，搁在他的空位旁。逢人掐诀，它的手指总慢半拍跟着动。']],
   a:[['逐风散人','天南 · 散修','半世逃名凭两足，临风却向阵中行。',
   '一介散修，四灵根。与人斗法，十回有九回先走。最后一回没走，因对方遁速比他还快。二人就此成了至交。',
   '边界大战，故人又在身旁。赤刃漫天，那人照例问道：“往哪儿走？”',
   '他指了指阵眼。许多年后，两人说起那一日，仍为谁先折回去争得面红耳赤。',
   '那人已遁出数里，才听见传音符里迟来的两个字。“回去。”'],
   ['翻墙郎','越国 · 七玄门出身','少年轻功翻墙早，中岁灵根入道迟。',
   '七玄门出身，少时轻功最好，翻墙偷桃从没被抓过。三十岁才测出灵根，人人都说他入道太迟。',
   '慕兰赤刃飞来，旁人掐诀遁走。他足尖一点，使的还是当年翻墙的步法。',
   '战后同门问他身法师承。他笑说，七玄门后山那棵桃树，如今该结果了。',
   '多年后，七玄门后山的老桃树又结了果。树下几枚浅浅的脚印，朝着墙外。'],
   ['走摊客','越国 · 太南小会散修','一卷布摊随身走，半生赊账未收回。',
   '在太南小会摆了二十年地摊。摊前挂块木牌，写着“概不赊欠”，可他赊给别人的，比谁都多。',
   '边界大战，欠他灵石的人恰好都在阵中。赤刃落下，他往人最多处钻，顺手推开了三位。',
   '再开小会，那三位来还钱，他一摆手。木牌翻过来，背面新写了两个字：“随意”。',
   '下一届太南小会，他的摊位空着。木牌还挂在原处，底下压着七份灵石，没有一份署名。']],
   w:[['听雷子','越国 · 雷灵根弟子','云外千声皆过耳，檐前一响是乡音。',
   '出身山村。幼时最怕打雷，娘便拿竹筷敲着碗沿，教他数两声雷之间，够吃几口饭。',
   '后来测出雷灵根。阗天城外，天上数位元婴修士正斗得紧，他却蹲在阵旗下，口里念念有词。',
   '同门请教引雷口诀。他拾起两根断箭，轻轻一敲。“这一回，够吃三口。”',
   '战后，有人在阵旗下捡到两截断箭。一头焦黑，另一头削得齐整，恰是一双筷子。'],
   ['改幡人','越国 · 鬼灵门旧徒','曾学摄魂千百法，今将一雷破旧门。',
   '原是鬼灵门弟子，学过三年锁魂术。某夜幡里多了个孩童的魂，他放了，自己也连夜叛出山门。',
   '阗天城外，慕兰法士布下锁魂阵。旁人寻不着阵眼，他一眼认出，引雷劈了下去。',
   '后来鬼灵门来人寻他。他递过一面空幡，说里头那个孩子，早投胎去了。',
   '同门在他行囊里翻出一面空幡。幡上原绣“道友何不来幡内一叙”，“何不”二字被针线改成了“不必”。'],
   ['炼刀人','越国 · 化刀坞弟子','十年淬火刀难就，一夕惊雷铁自鸣。',
   '化刀坞弟子，炼了十年刀，没一把成器。师父说他火候总差一点，差的那一点，叫天雷。',
   '锁魂阵起，他引雷而下。雷光落在阵眼，也落在他腰间那把没炼成的刀上。',
   '回坞后，那把刀再不用回炉。刀身一道雷纹弯弯曲曲，正是那日的天光。',
   '同门把那把刀带回化刀坞，挂在炉前。每逢雨夜打雷，刀身便嗡嗡作响，像在应答。']],
   s:[['封露客','溪国 · 药园执事','一匣霜华封宿露，隔年犹带故园春。',
   '替人照管灵草，练得一手凝霜诀。每逢离山，便把一朵将开的山茶封在冰里，带给山下卖茶的老妪。',
   '慕兰灵兽扑来时，他一抖袖，寒气卷地而起。那只小小的冰匣，也随之滚入尘中。',
   '归途上，他在匣里摸到一粒茶籽。又过三年，茶棚外多了一树红花。',
   '来年春，老妪照例在炉边留了一只粗瓷碗。碗里的茶凉透了，竟结起一层薄霜。'],
   ['饲狼人','越国 · 灵兽山弟子','养得幼狼知冷暖，霜中一别不回头。',
   '灵兽山喂兽的弟子，养大过一窝雪狼。狼怕热，夏夜他便掐个凝霜诀，坐在狼窝边扇上一宿。',
   '慕兰炎狼扑来，他认得那股兽性，一记凝霜封住狼口。狼眼里的凶光，竟退了一退。',
   '回山后，雪狼闻着他袖上的焦味，围着他转了一夜。他只好又扇了一宿。',
   '那窝雪狼后来散入山中。樵夫说每逢酷暑，山口总有狼守着一块结霜的石头。'],
   ['采药人','越国 · 血色试炼旧人','禁地曾采三株草，一株长伴客衣寒。',
   '当年入血色禁地，采得三株灵草。两株换了筑基丹，剩下一株舍不得，封在冰里带了半辈子。',
   '炎狼喷火，他想也没想，把那团冰霜整个砸了出去。灵草碎在火里，火也灭了。',
   '战后他在阵前焦土上发现一株嫩芽，叶形和他带了半辈子的那株一模一样。',
   '来年开春，那片焦土冒出一丛灵草。采药弟子数了数，恰好三株。']],
   x:[['断岳客','天南 · 无门散修','一式残篇摊上得，几多人命掌中悬。',
   '曾以两块下品灵石买了半册残诀。摊主道，此术练成，足可断岳。练了十年，门前那块青石仍好端端的。',
   '阗天城外，他见同门护体灵光将散，仓促间使出这一式。山没动，半空中的赤刃却断了。',
   '他寻到旧摊，问下半册何在。摊主奇道：“那半册垫着桌脚，你当日没拿走么？”',
   '翌年坊市重开，摊主取下垫桌的半册残诀。扉页赫然写着：“此式切忌接连施展。”'],
   ['剑架子','越国 · 巨剑门弟子','门中重剑三百斤，扛了半生未出鞘。',
   '巨剑门弟子，力气最大，悟性最差。一柄巨剑扛了二十年，从没真正挥出去过。同门都叫他“剑架子”。',
   '赤刃压到阵前，他把巨剑往地上一顿，平生头一回抡圆了劈出去。半空火云裂成两半。',
   '回门后，再没人叫他剑架子。他又扛起那柄剑，说挥一回就够了，太累。',
   '巨剑门把那柄剑立在山门口，剑柄上磨出两道肩印。新弟子路过，都要伸手摸一摸。'],
   ['巡夜人','天南 · 九国盟巡夜修士','一盏孤灯巡夜久，十年磨得一刀明。',
   '九国盟巡夜的修士，守了十二年边关，一回也没出过手。他每夜擦一遍刀，说总有一天用得上。',
   '那一天到了。同门护体灵光将散，他一刀斩出，十二年的灯油像都烧在这一刀里。',
   '战后他回关上巡夜。刀照旧每夜擦，只是擦完会多看一会儿月亮。',
   '关上换了新的巡夜人。接班那夜，他在刀架上找到一块擦刀布，叠得整整齐齐。']],
   none:[['未题名','天南 · 初入仙途','名姓未登青玉简，袖中先有十年图。',
   '昨日才领到腰牌。执事问他有何所长，他想了半晌，只说会认几味草药。',
   '当夜，他在一张旧丹方背面，细细写下往后十年要做的事。头一件，便是活着回山。','',
   '天明，慕兰法士催动灵术。待火云散去，执事提笔欲记，才想起昨日忘了问他的姓名。'],
   ['记名生','越国 · 黄枫谷记名弟子','记名三载无师授，一战先登第一行。',
   '黄枫谷记名弟子，三年没拜上师父。听说出征算功劳，头一个报了名，生怕名额被人抢了。',
   '出征那日，他站在第一排正中，腰杆挺得笔直，回头冲队里的同乡笑了笑。','',
   '战报送回黄枫谷，长老们才翻出他的名字。有位长老提笔，在他名下补了“入室”二字。'],
   ['送信人','溪国 · 落云宗跑腿弟子','千里传书脚未停，一封家信在怀中。',
   '落云宗跑腿的弟子，替人送了五年传音符。出征前夜，头一回给家里写信，没舍得用符，揣在怀里。',
   '慕兰火云压到时，他正把那封信往怀里塞了塞，怕被烧着。','',
   '战后收拾阵前，有人拾到一封焦了边的家信。没有署名，只写着：“一切都好，勿念。”']]
  };
  const pool=lives[master],pick=(avoided+3*precise+7*best+11*damage+stage)%pool.length;
  const [title,origin,verse,birth,deed,survived,lost]=pool[pick];
  const end=training?'四下忽静。睁眼仍在石室，掌中阵盘犹温。师兄从门外探头道：“这回，可记得是哪一拍了？”':
   mergeFail>=0?'两道灵光先后亮起，第三道只差一息。数年后，有人修补旧阵盘，发觉那道未成的灵纹，还在缓缓往前走。':won?survived:lost;
  const bio=name()+'，'+birth+'\n'+deed+'\n'+end;
  const rank=score===100?'天绝':score>=90?'甲上':score>=78?'甲':score>=61?'乙':score>=38?'丙':'丁';
  const chapter=training?'幻阵试法':mergeFail>=0?'一息之差':won?(damage===0?'全身而退':damage===2?'劫后余生':'归山客'):['火云劫','灵兽劫','赤刃劫'][Math.min(2,stage)];
  return {title,score,rank,chapter,bio,origin,verse};

 }
 function display(){
  preview.hidden=false;$("#exported").hidden=true;let book=build(result);$('#score').textContent=book.score;$('#rank').textContent=book.rank+' 等　·　'+book.title;
  $('#bio').textContent=book.bio;$('#chapterName').textContent='天南异闻录 · '+book.chapter;$('#verse').textContent=book.verse;$('#origin').textContent=book.origin;
  const f=frames[selected];$('#changeShot').hidden=frames.length<2;
  $('#changeShot').textContent='换一幕　'+(selected+1)+' / '+frames.length;
  if(!f)return;
  const g=preview.getContext('2d'),W=1200,H=1680;
  preview.width=W;preview.height=H;
  g.fillStyle='#09141b';g.fillRect(0,0,W,H);g.drawImage(f.canvas,0,0,W,675);
  let grad=g.createLinearGradient(0,0,0,677);for(let [k,col] of [[0,'#03070ac9'],[.22,'#04080b11'],[.58,'#050a0e00'],[1,'#09141b']])grad.addColorStop(k,col);
  g.fillStyle=grad;g.fillRect(0,0,W,677);
  g.strokeStyle='#b99b6988';g.lineWidth=2;g.strokeRect(28,28,W-56,H-56);
  const out=(str,x,y,size,color='#f5e8d1',font='serif',max=1054)=>{
   g.fillStyle=color;g.font='600 '+size+'px "Songti SC","STSong","Noto Serif CJK SC",'+font;g.fillText(str,x,y,max)
  };
  out('天 南 异 闻 录     /     '+book.chapter,78,104,36,'#ffe9bf');
  g.textAlign='right';out(f.kind,1120,104,32);g.textAlign='left';
  out(name(),75,634,75,'#fff2d5','serif',700);out(book.title+'    ·    '+$('.endcopy h2').textContent,78,711,41,'#e5ba7a');
  g.textAlign='right';out(String(book.score),1117,636,112,'#ffda91');out(book.rank+' 等   /   百分制',1117,705,31,'#e2c99b');g.textAlign='left';
  g.strokeStyle='#92764d';g.beginPath();g.moveTo(80,753);g.lineTo(1120,753);g.stroke();
  out('化解  '+result.avoided+' / '+result.total+'        完美  '+result.precise+'        最高连击  '+result.best+'        负伤  '+result.damage,79,824,36,'#e8d6b2');
  out('生 平 轶 事',80,931,42,'#f1ce8f');
  g.textAlign='right';out(book.origin,1120,927,30,'#c4b99e');g.textAlign='left';
  out(book.verse,80,1007,40,'#f4dbac');
  let y=1091;
  for(let paragraph of book.bio.split('\n')){
   let line='';g.font='600 35px "Songti SC","STSong",serif';
   for(const ch of paragraph){
    if(Array.from(line).length>=29||g.measureText(line+ch).width>1012){
     if(!'，。！、？”：'.includes(ch)){out(line,80,y,35,'#ebe2cf');line='';y+=53}
    }
    line+=ch
   }
   if(line)out(line,80,y,35,'#ebe2cf');
   y+=73
  }
  g.strokeStyle='#635843';g.beginPath();g.moveTo(80,1545);g.lineTo(1120,1545);g.stroke();
  out('天 南 边 界    ·    同 人 战 报',80,1611,28,'#af9c7f');
  g.textAlign='right';out(SITE,1118,1611,30,'#ffda91');g.textAlign='left';
  png=null;message.textContent='';const id=++revision;
  preview.toBlob?.(blob=>{if(id===revision)png=blob},'image/png')
 }
 function end(d){
  result=d;rename.value=name();$('#end').scrollTop=0;
  const pick=frames.findIndex(frame=>frame.kind===(d.won?'青霄贯日':d.stage===1?'火狼袭阵':''));
  selected=pick<0?Math.max(0,frames.length-1):pick;display()
 }
 $('#changeShot').onclick=()=>{if(frames.length){selected=(selected+1)%frames.length;display()}};
 function download(){
  const a=document.createElement('a');
  a.download='天南战报-'+name().replace(/[^a-zA-Z0-9一-龥_-]/g,'')+'.png';a.href=preview.toDataURL('image/png');a.click();
  message.textContent='已请求保存 PNG，若未下载可长按图片保存。';
  const pic=$('#exported');pic.src=a.href;pic.hidden=false;preview.hidden=true
 }
 $('#saveShot').onclick=download;
 $('#copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText('天南边界，来守阵 → https://'+SITE);message.textContent='链接已复制，发给道友吧。'}
  catch{message.textContent='复制失败，请手动分享 '+SITE}
 };
 $('#shareShot').onclick=async()=>{
  if(!png||!navigator.share||!navigator.canShare||!window.File)return download();
  try{
   const data={title:'天南战报 · '+name(),text:'天南边界，来守阵 → https://'+SITE,url:'https://'+SITE,files:[new File([png],'TianNan.png',{type:'image/png'})]};
   if(!navigator.canShare(data))return download();
   await navigator.share(data);message.textContent='战报已交给系统分享。'
  }catch(error){if(error.name!=='AbortError')download()}
 };
 return {reset,end,capture,build,name}
}
