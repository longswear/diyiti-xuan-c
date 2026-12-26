'use strict';
/* =====================================================================
   《第一题选C》—— 单文件 galgame 引擎 + 剧本
   改编自抖音 @愿山海可平《高中那帮人·曹宇航》上/下集 · 非官方同人互动改编
   ===================================================================== */

/* ---------------------------------------------------------------
   0. 小工具
   --------------------------------------------------------------- */
const $ = (id) => document.getElementById(id);
function esc(s){ return String(s).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function fmtTime(ts){
  try{
    const d = new Date(ts);
    const p = (n) => (n < 10 ? '0' : '') + n;
    return p(d.getMonth()+1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }catch(e){ return ''; }
}

/* ---------------------------------------------------------------
   1. 素材表（所有图片都写在 #assetPool 的 <img src> 里）
   --------------------------------------------------------------- */
const ASSETS = {};
document.querySelectorAll('#assetPool img').forEach(function(im){
  ASSETS[im.dataset.key] = im.getAttribute('src');
});
function asset(key){ return ASSETS[key] || ''; }

/* ---------------------------------------------------------------
   2. 文案常量：线索 / CG / 结局
   --------------------------------------------------------------- */
const EVIDENCE = {
  ev1:{ name:'第一题选C', desc:'高一期中，你把卷子往她那边推：“别怕，抄我的，第一题选C。”——你是蒙的，她算出来是B。' },
  ev2:{ name:'没放糖的豆浆', desc:'你拎着一杯豆浆在第一考场门口等她。冰凉，也没放糖。你说：“挺甜的。”就乐了一下午。' },
  ev3:{ name:'桌角的「加油」', desc:'每次考试前，你把桌子搬到她的座位号，在桌角用铅笔写“加油”。她回你：“才挪俩。”底下还画了个笑脸。' },
  ev4:{ name:'谢谢，本人男', desc:'“你扎辫子真好看。”——字被戴眼镜的男生看见了，回了五个字：谢谢，本人男。' },
  ev5:{ name:'两根烤肠', desc:'被罚扫楼道的第三天，她买了两根烤肠，全给了你，自己一口没吃，还帮你扫了两层楼。' },
  ev6:{ name:'缺考的那张名单', desc:'两年半考了二十三回，袋子里却有二十二张。少的那张，是她陪你去医院的那一天。' },
  ev7:{ name:'划了两道线的名单', desc:'二十二张名单里，有三张划了两道线——只有三回，你俩坐在同一个考场。' },
  ev8:{ name:'最底下那张', desc:'最底下那张，是你让她抄卷子的那天。你把校服堵进窗缝，她就在想：这个人叫什么，我得记住。' }
};
const EV_ORDER = ['ev1','ev2','ev3','ev4','ev5','ev6','ev7','ev8'];

const CGS = [
  { id:'cg_title',    name:'封面 · 第一题选C' },
  { id:'cg_window',   name:'把校服塞进窗缝' },
  { id:'cg_soymilk',  name:'第一考场门口的豆浆' },
  { id:'cg_note',     name:'桌角的“加油”' },
  { id:'cg_wait',     name:'桌角的“你怎么才来”' },
  { id:'cg_sausage',  name:'两根烤肠' },
  { id:'cg_girlwindow', name:'她在二楼窗边看着' },
  { id:'cg_bag',      name:'塑料袋倒出来的名单' },
  { id:'cg_wedding',  name:'今年十月的婚礼' }
];

let HEART_MAX = 82;
const TRUE_LINE = 56;
const GOOD_LINE = 30;

const ENDINGS = {
  'true': {
    no:'TRUE END', title:'这回对了', sub:'第一题选C？不，这回选的是“愿意”。', bg:'cg_wedding',
    text:'从第二十一考场到第一考场，你追了二十个考场。\n有人把你的名字，一张一张，收在塑料袋里，收了两年半。\n\n“你饿不饿？下楼给你买个煎饼去。”\n“去。”\n“加肠不？”\n“加。”'
  },
  'good': {
    no:'GOOD END', title:'让你吹一辈子', sub:'故事还是甜的，只是有几道送分题没答好。', bg:'cg_soymilk',
    text:'你们还是把日子过成了甜的。\n只是有几道送分题，你答得太实在了。\n\n她翻着那袋名单笑你：“让你吹一辈子，你还真就只吹这一个。”\n\n有些题，其实可以再答一次。'
  },
  'redo': {
    no:'REDO END', title:'重新讲一遍', sub:'题目都记得，就是答题态度不太端正。', bg:'cg_bag',
    text:'她把那袋名单往茶几上一拍：“行啊。那你从第一张开始，给我重讲一遍。讲错一张，今晚睡沙发。”\n阿姨在旁边乐了：“沙发不够长，让他睡楼道——正好跟当年那个考场一个屋。”\n\n“范思琪，我喜欢你。”\n“加肠不？”\n“加。”\n\n有些题答错了能重选。有些故事讲歪了——她嘴上嫌你，手上还是把那杯凉豆浆推回你跟前。\n\n要不要，再讲一遍？'
  },
  'omake': {
    no:'EXTRA', title:'最后一题，可以多选', sub:'这题，得你自己答。', bg:'cg_title', text:''
  }
};
const END_ORDER = ['true','good','redo'];
const LEGACY_ENDING_MAP = { 'if':'redo' };

/* ---------------------------------------------------------------
   3. 剧本
   --------------------------------------------------------------- */
const CHAPTERS = [
{
  id:'ch0', no:'序章', title:'塑料袋',
  quote:'“你先坐下。你能不能别把我讲得跟个坏人似的？”',
  bg:'bg_living', bgm:'warm',
  script:[
    { t:'二零二三年过年。我头一回上她家。' },
    { t:'门是她妈开的。' },
    { w:'阿姨', t:'你就是拿校服堵窗户那个吧？' },
    { w:'阿姨', t:'喝我小米粥那个？' },
    { w:'曹宇航', f:'cy_normal', t:'阿姨，都是。' },
    { t:'那顿饭我吃得特别老实。吃完，她妈转身进了里屋，从柜子最里头拽出来一个鼓鼓囊囊的塑料袋。' },
    { cg:'cg_bag' },
    { t:'往茶几上一倒——全是纸。一张一张，全是考场名单。每一张上面，都有我的名字。' },
    { w:'曹宇航', f:'cy_shock', t:'阿姨……您揭这个干啥？' },
    { t:'她妈把屋门一关，往沙发上一坐。' },
    { w:'阿姨', t:'你先坐下。' },
    { w:'阿姨', t:'你能不能别把我讲得跟个坏人似的？' },
    { w:'曹宇航', f:'cy_normal', t:'那您说，您为啥揭？' },
    { w:'阿姨', t:'你从头讲。讲到那儿，我再说。' },
    { cg:null },
    { t:'行吧。那就从头讲。' },
    { t:'——我叫曹宇航。上高中那会儿，学习也就一般。全年级六百多人，我考六百一。' }
  ]
},
{
  id:'ch1', no:'第一章', title:'第一题选C',
  quote:'“别怕，抄我的，第一题选C。”',
  bg:'bg_corridor', bgm:'daily',
  script:[
    { t:'我们学校考试，按名次分考场。只看上一回的总分，以前考得再好，都不算。' },
    { t:'考得最好的三十个人，坐第一考场，在一楼。考得最差的，坐第二十一考场，在四楼。' },
    { w:'曹宇航', f:'cy_normal', t:'我就一直在第二十一考场。' },
    { t:'还有一条：没参加考试的，按零分算，也排到第二十一考场。' },
    { t:'——这条你们记着，后头有用。' },
    { bg:'bg_examroom' },
    { t:'高一期中考试那天，我旁边来了个生人。是个女生，脸煞白，捂着肚子，眼圈还是红的。' },
    { w:'范思琪', f:'fs_normal', t:'……' },
    { t:'我一看她那样，心里就有数了：这姑娘，指定是没考好。头一回来我们这屋，心里难受。' },
    { w:'曹宇航', f:'cy_normal', t:'我这人心眼好。' },
    { t:'考数学的时候，我就把卷子往她那边推了推。' },
    { w:'曹宇航', f:'cy_normal', t:'“别怕，抄我的。第一题选C。”' },
    { w:'范思琪', f:'fs_surprise', t:'我那是割阑尾去了。上回考试没参加，才坐到你们那屋去的。' },
    { w:'范思琪', f:'fs_angry', t:'我平时——年级第九。我让他抄我的？' },
    { w:'范思琪', f:'fs_angry', t:'他说“选C”的时候，那个有把握啊。那题我刚算完，选B！你倒是跟我说一声，你是蒙的啊？考试呢！' },
    { w:'曹宇航', f:'cy_normal', t:'我要是会做，还能坐第二十一考场？' },
    { w:'范思琪', f:'fs_angry', t:'那我要是真抄了，你那不叫作弊，你那叫坑人。' },
    { bg:'bg_window' },
    { t:'那天外头还下着大雪——' },
    { w:'范思琪', f:'fs_normal', t:'没下雪。十一月初，下什么雪。反正挺冷的。' },
    { t:'……反正挺冷的。' },
    { t:'那屋的窗户关不严，有条缝，正冲着她吹。她老缩着脖子。' },
    { choice:{ q:'窗缝正冲着她吹，她缩着脖子。你怎么做？', opts:[
      { t:'把校服脱下来，塞进窗缝里给她堵上', heart:8, react:[
        { cg:'cg_window' },
        { t:'我把校服脱下来，塞那条缝里给她堵上了。里头就剩一件毛衣，胳膊肘那儿还破了个洞，冻得一上午都在流鼻涕。' }
      ]},
      { t:'把卷子立起来，给她挡风', heart:3, react:[
        { t:'我把卷子立起来挡在她侧面。她看了我一眼：“……你的卷子透了风，我更看不清题了。”' },
        { t:'最后我还是把校服脱下来，塞进了窗缝。' },
        { cg:'cg_window' },
        { t:'里头就剩一件毛衣，胳膊肘那儿还破了个洞，冻得一上午都在流鼻涕。' }
      ]},
      { t:'假装没看见，低头继续做题', heart:0, react:[
        { t:'我低下头继续做题。她缩着脖子，打了三个喷嚏。' },
        { t:'打到第三个，我还是没忍住，把校服脱下来塞进了窗缝。' },
        { cg:'cg_window' },
        { t:'里头就剩一件毛衣，胳膊肘那儿还破了个洞，冻得一上午都在流鼻涕。' }
      ]}
    ]}},
    { w:'范思琪', f:'fs_angry', t:'这段就不用讲了吧？' },
    { w:'曹宇航', f:'cy_normal', t:'为啥？' },
    { w:'范思琪', f:'fs_angry', t:'你能不能讲点儿我帅的？' },
    { w:'范思琪', f:'fs_smile', t:'我就是那会儿觉得你挺帅的。' },
    { w:'范思琪', f:'fs_surprise', t:'……行。那你讲吧。你随便讲。' },
    { cg:null },
    { t:'考完试，我还安慰她：“没考好没事儿，下个月咱俩还坐一块儿。”' },
    { w:'范思琪', f:'fs_angry', t:'谁没考好？我那是缺考！谁要跟你坐一块儿——我下个月就回第一考场了！' },
    { t:'反正她当时没理我。' },
    { ev:'ev1' }
  ]
},
{
  id:'ch2', no:'第二章', title:'没放糖的豆浆',
  quote:'“挺甜的。”',
  bg:'bg_corridor', bgm:'daily',
  script:[
    { t:'到了下个月，我还真给她带了杯豆浆。' },
    { bg:'bg_examroom' },
    { t:'我进第二十一考场一看——她那个座上，坐了个男的。' },
    { w:'曹宇航', f:'cy_sad', t:'上回她坐的那张桌子上，贴着名字：范思琪。我就跟同桌打听。' },
    { w:'同桌', t:'年级第九，你不认识啊？人家上个月就回第一考场了。' },
    { t:'我上哪儿认识去。学校把名次贴出来，我都是从最后头开始看，找着自己就走了。' },
    { bg:'bg_corridor' },
    { t:'中午，我就拎着那杯豆浆，上第一考场门口等她去了。' },
    { cg:'cg_soymilk' },
    { w:'范思琪', f:'fs_smile', t:'我出来一看——这不是那个“选C”的吗？' },
    { w:'范思琪', f:'fs_smile', t:'豆浆给我的啊？' },
    { choice:{ q:'她的眼睛亮晶晶地看着你手里的豆浆。', opts:[
      { t:'“不是，我自己喝的。”——然后把豆浆递过去', heart:8, react:[
        { t:'她没理我，拿过去就喝了。我也没拦着。' }
      ]},
      { t:'“嗯，给你的。趁热喝。”', heart:5, react:[
        { t:'她接过去喝了一口，表情有点微妙：“……凉的，也没放糖。”' }
      ]},
      { t:'“我……我走错门了。”扭头就走', heart:0, react:[
        { t:'我走出三步，又折回来了。豆浆还在她手里。' },
        { t:'“凉的，也没放糖。”她点评道。' }
      ]}
    ]}},
    { t:'冰凉，而且没放糖。' },
    { w:'曹宇航', f:'cy_normal', t:'……挺甜的。' },
    { cg:null },
    { t:'就这一句“挺甜的”，我乐了一下午。晚上才想起来——我压根儿就没让人家放糖。' },
    { w:'范思琪', f:'fs_normal', t:'我走的时候跟他说：“我可不回你们那屋了。你想跟我坐一个屋，你自己考过来。”' },
    { w:'曹宇航', f:'cy_normal', t:'……行。' },
    { ev:'ev2' }
  ]
},
{
  id:'ch3', no:'第三章', title:'桌角的“加油”',
  quote:'“才挪俩。”',
  bg:'bg_desk', bgm:'study',
  script:[
    { t:'从那天起，我就开始学习了。' },
    { t:'头一年其实挺好追的。后头那几个考场的人都不怎么学，你学一点儿，就能往前走。' },
    { w:'范思琪', f:'fs_normal', t:'他那可不是学了一点儿。他连初中的方程都解不利索，把初中的数学书翻出来，从头做的。' },
    { t:'可是我俩不是一个班的。一个月都说不上一句话。' },
    { w:'曹宇航', f:'cy_normal', t:'后来我就想了个招。' },
    { bg:'bg_corridor' },
    { t:'每回考试，头天下午学校就把名单贴到每个考场门口的墙上了。谁坐哪屋、坐几号，上头都写着。' },
    { t:'后来丢的，就是这个名单。' },
    { bg:'bg_examroom' },
    { t:'到了晚上，各个班再去摆桌子。第一考场用的那间屋，平时就是我们班的教室。' },
    { w:'曹宇航', f:'cy_normal', t:'我是劳动委员，摆桌子归我管。就这么点儿权力，全使她身上了。' },
    { t:'我看名单上她坐几号，就把自己那张桌子搬到几号去。在桌角上，拿铅笔给她写字。' },
    { choice:{ q:'桌角上，写点什么？', opts:[
      { t:'“加油”', heart:8, react:[
        { t:'我在桌角认认真真写了两个字：加油。' }
      ]},
      { t:'“你好，我是选C的那个”', heart:3, react:[
        { t:'第二天她回了我一行：“知道。走错屋的那个。”' }
      ]},
      { t:'画一个小笑脸', heart:5, react:[
        { t:'我画了个歪歪扭扭的笑脸。她回：“还挺圆。”' }
      ]}
    ]}},
    { t:'开考前桌上不能留字，她看完就拿橡皮擦了。' },
    { t:'等考完把桌子搬回去，我再在角上写一句新的——反正桌角那块木头，就归我俩用了。' },
    { t:'后来有一回，她问我：“你考到哪儿了？”' },
    { w:'曹宇航', f:'cy_normal', t:'下个月我就写：第十九考场。' },
    { t:'她给我回：“才挪俩。”底下还画了个小笑脸。' },
    { w:'范思琪', f:'fs_smile', t:'“我那是鼓励你。”' },
    { w:'曹宇航', f:'cy_happy', t:'那一个月，我上课光看那个笑脸了。' },
    { cg:'cg_note' },
    { t:'桌角。铅笔字。小笑脸。' },
    { t:'还有那句“才挪俩”。' },
    { cg:null },
    { ev:'ev3' }
  ]
},
{
  id:'ch4', no:'第四章', title:'谢谢，本人男',
  quote:'“你扎辫子真好看。”',
  bg:'bg_examroom', bgm:'daily',
  script:[
    { t:'到了高二，我追到第十考场了。胆儿也肥了。' },
    { t:'有一天，我看见她扎了个辫子，挺好看的。我没好意思过去说。晚上摆桌子的时候，就在桌角上写了一句——' },
    { w:'曹宇航', f:'cy_normal', t:'“你扎辫子真好看。”' },
    { t:'这句她没看着。监考老师嫌她那桌子腿晃，给换到后头去了。' },
    { t:'坐在那儿的，是我们班一个戴眼镜的男生。' },
    { t:'第二天我美滋滋地去看。底下给我回了五个字——' },
    { w:'戴眼镜的男生', t:'“谢谢，本人男。”' },
    { w:'曹宇航', f:'cy_shock', t:'……' },
    { t:'那男生回到班里还问我们：“我这头发，是不是该剪了？”' },
    { w:'曹宇航', f:'cy_sad', t:'脸都让我丢没了。' },
    { ev:'ev4' },
    { bg:'bg_corridor' },
    { t:'放学我就去找她了。我寻思着，得跟她解释一句——那行字，本来是写给她的。' },
    { w:'范思琪', f:'fs_normal', t:'曹宇航，你都看见我了，咋不过来说话？' },
    { choice:{ q:'她站在教室门口看着你。你怎么回答？', opts:[
      { t:'“我才第十考场，没脸去。”', heart:8, react:[
        { w:'范思琪', f:'fs_angry', t:'第十考场咋了？第十考场不让买烤肠？' }
      ]},
      { t:'“我怕耽误你学习。”', heart:4, react:[
        { w:'范思琪', f:'fs_smile', t:'耽误我学习？你先看看你自己上次考多少。' },
        { t:'……她说得对。' }
      ]},
      { t:'“我……我害羞。”', heart:2, react:[
        { w:'范思琪', f:'fs_smile', t:'你往卷子上蒙个C，还让我抄的时候，可不害羞。' }
      ]}
    ]}},
    { bg:'bg_store' },
    { t:'从那天开始，一到大课间，我俩就上小卖部，一人买一根烤肠。' },
    { t:'她边吃边翻小本子，我就在旁边替她拿着。' },
    { w:'范思琪', f:'fs_smile', t:'头一个礼拜，他基本就没吃着。' },
    { w:'曹宇航', f:'cy_sad', t:'我那是……看你翻本子太辛苦。' },
    { t:'她把那个磨毛了边的小本子合上，揣回兜里。' },
    { w:'范思琪', f:'fs_normal', t:'“今天不看书。我问你三个事儿，答错一个，咬一口你的肠。”' },
    { w:'曹宇航', f:'cy_shock', t:'“还带考的？”' },
    { w:'范思琪', f:'fs_smile', t:'“嗯。第一个——以后大课间，你还来不来？”' },
    { choice:{ q:'她咬着烤肠，眼睛一眨不眨地看着你：“以后大课间，你还来不来？”', hint:'送命题 · 单选', opts:[
      { t:'“来。你不来我也来。”', heart:3, react:[
        { w:'范思琪', f:'fs_smile', t:'“那说好了。少一天，我就自己把两根都吃了。”' }
      ]},
      { t:'“看你。你来我就来。”', heart:0, react:[
        { t:'她哼了一声，张嘴咬掉了我手里那根肠的一大口。' }
      ]},
      { t:'“作业多就不来。”', heart:0, react:[
        { w:'范思琪', f:'fs_angry', t:'“行。那祝你天天作业多。”' }
      ]}
    ]}},
    { w:'范思琪', f:'fs_smile', t:'“第二个。以后早饭，想吃什么？”' },
    { choice:{ q:'她把半根烤肠举起来，等你答。', hint:'送命题 · 单选', opts:[
      { t:'“烤肠。两根。你一根，我一根。”', heart:3, react:[
        { w:'范思琪', f:'fs_smile', t:'“行。那我也两根。”' }
      ]},
      { t:'“食堂馒头。”', heart:0, react:[
        { w:'范思琪', f:'fs_angry', t:'“馒头没有肠。”' },
        { t:'她把肠收回去，自己咬了一口。' }
      ]},
      { t:'“随便，能吃饱就行。”', heart:0, react:[
        { t:'她叹了口气：“曹宇航，你这人真是一点儿都不浪漫。”' }
      ]}
    ]}},
    { w:'范思琪', f:'fs_normal', t:'“第三个。最后一个。”' },
    { choice:{ q:'她的声音轻下来：“毕业以后……你想去哪儿？”', hint:'送命题 · 单选', opts:[
      { t:'“你去哪儿，我就去哪儿。”', heart:3, react:[
        { t:'她愣了一下，耳根有点红：“谁问你这个了。”' }
      ]},
      { t:'“还没想好。先把高考考完。”', heart:0, react:[
        { w:'范思琪', f:'fs_normal', t:'“也是。先把这一步走完。”' }
      ]},
      { t:'“去有烤肠的地方。”', heart:0, react:[
        { w:'范思琪', f:'fs_smile', t:'“那我把摊子包下来。”' }
      ]}
    ]}},
    { t:'三个问题问完，她把小本子揣回了兜里。' },
    { t:'那天回去的路上，我嘴里全是烤肠味儿，脑子里却全是那句“你去哪儿，我就去哪儿”。' }
  ]
},
{
  id:'ch5', no:'第五章', title:'又丢了',
  quote:'“二十来个考场，就丢我那一张。”',
  bg:'bg_corridor', bgm:'tense',
  script:[
    { t:'也就是那会儿，考场门口贴的名单，开始出事了。' },
    { t:'本来考完试，名单就没用了，没人管。结果有一回，主任要拿名单对成绩——就缺我那屋的。' },
    { t:'再往前一查：回回都缺我那屋的。' },
    { w:'曹宇航', f:'cy_normal', t:'这段要不别讲了？' },
    { w:'范思琪', f:'fs_normal', t:'为啥不讲？' },
    { t:'二十来个考场，就丢我那一张。' },
    { w:'同桌', t:'曹宇航，你是不是得罪谁了？有人盯上你了。' },
    { w:'曹宇航', f:'cy_normal', t:'我同桌想得还挺多。' },
    { t:'主任查不出来是谁。可我是劳动委员，摆考场、收考场都有我。东西丢了，那就得算我的。' },
    { bg:'bg_stairs' },
    { t:'罚我扫了一个礼拜的楼道。四层楼。四层楼是有点儿多。' },
    { t:'扫到第三天，她来了。买了两根烤肠，全给我了。' },
    { t:'她平时都是咬我的。那天，她自己一口都没吃，还帮我扫了两层。' },
    { cg:'cg_sausage' },
    { w:'范思琪', f:'fs_smile', t:'“你就吃你的。”' },
    { w:'曹宇航', f:'cy_happy', t:'我当时特别感动。我说：“你对我可真好。”' },
    { t:'她一边扫地，一边问我——' },
    { w:'范思琪', f:'fs_normal', t:'“你说，揭名单这个人，他是不是有病啊？”' },
    { choice:{ q:'她一脸认真地看着你。', opts:[
      { t:'“是有病。大伙儿都听见了吧，这是她自己说的。”', heart:8, react:[
        { t:'她愣了一下，笤帚差点抡我身上。' },
        { w:'范思琪', f:'fs_angry', t:'……曹宇航。你再说一遍？' }
      ]},
      { t:'“我也想知道是谁。等我逮着他……”', heart:3, react:[
        { w:'范思琪', f:'fs_smile', t:'“那你可得好好找。”' }
      ]},
      { t:'“说不定，是有人暗恋你呢。”', heart:5, react:[
        { w:'范思琪', f:'fs_surprise', t:'“……你猜得还挺准。”' }
      ]}
    ]}},
    { cg:null },
    { t:'我当时还不知道——这人就站在我旁边，还帮我扫了两层楼。' },
    { ev:'ev5' }
  ]
},
{
  id:'ch6', no:'第六章', title:'第二十一考场，又回去了',
  quote:'“我把年级第九，也给拽回去了。”',
  bg:'bg_winter', bgm:'study',
  script:[
    { t:'到了高三，就难追了。前头那些人，个个都玩命学。' },
    { t:'到十月份，我好不容易进了第二考场。跟她那屋，就差最后一个了。' },
    { w:'曹宇航', f:'cy_happy', t:'我当时想：再有一个月。' },
    { bg:'bg_corridor' },
    { t:'结果十一月考试那天早上，我肚子疼。疼得直不起腰来。' },
    { choice:{ q:'疼得直不起腰。你怎么办？', opts:[
      { t:'忍一忍。先把试考了再说。', heart:0, react:[
        { t:'我寻思是早饭吃坏了。忍一忍，先把试考了再说。' },
        { t:'我扶着墙往楼上挪，还没走到考场门口，人就疼得蹲下了。' }
      ]},
      { t:'先去考场门口，找她帮我想办法。', heart:8, react:[
        { t:'我扶着墙往楼上挪。还没走到考场门口，人就蹲下了。' }
      ]},
      { t:'跟老师请假，去校医室看看。', heart:5, react:[
        { t:'我扶着墙往楼下走，想去办公室找老师。刚拐过楼梯口，就被一只手拽住了。' }
      ]}
    ]}},
    { t:'我就这么在楼道里碰见了她。她看了我一眼，脸都白了。' },
    { w:'范思琪', f:'fs_angry', t:'“曹宇航，你都疼成这样了还往考场走？你有病吧。”' },
    { w:'范思琪', f:'fs_surprise', t:'“站好。哪儿疼？”' },
    { t:'她伸手在我肚子右下边按了一下，一松手——我差点蹦起来。' },
    { w:'范思琪', f:'fs_angry', t:'“右下腹那儿？别乱按了。走，跟我去校医室，然后去医院。”' },
    { t:'她把我的笔袋往书包里一塞，拽着我就往楼下跑。' },
    { bg:'bg_hospital', bgm:'sad' },
    { t:'到了医院一查：急性阑尾炎。当天就住下了。' },
    { t:'没参加考试的，按零分算。下一回，坐第二十一考场。以前考第几，都没用。' },
    { t:'等我再从医院出来，十一月那场考试，早就考完了。' },
    { w:'曹宇航', f:'cy_sad', t:'我追了整整两年，眼看就剩一个屋了。这一下，全回去了。' },
    { w:'曹宇航', f:'cy_sad', t:'我回去就回去吧。我把年级第九，也给拽回去了。' },
    { t:'有个事儿，我一直没告诉她——疼得蹲在楼道里那会儿，我脑子里第一个蹦出来的人，是她。' }
  ]
},
{
  id:'ch7', no:'第七章', title:'十一天',
  quote:'“我等了他十一天。”',
  bg:'bg_hospital', bgm:'sad',
  script:[
    { t:'那年冬天，她最想考的那所大学，给高三学生办冬令营。' },
    { t:'报名表得学校盖章。想去的人太多，学校就定了：只给十个人盖。' },
    { t:'按最近这一回考试的名次来。最近这一回，就是十一月。' },
    { w:'范思琪', f:'fs_normal', t:'这一回，我是零分。就没有我了。' },
    { t:'她没告诉我。是我同桌说漏了嘴，我才知道的。' },
    { w:'曹宇航', f:'cy_sad', t:'我也难受。我在被窝里哭了一鼻子。' },
    { w:'曹宇航', f:'cy_normal', t:'可是你要问我后不后悔——我不后悔。' },
    { w:'范思琪', f:'fs_normal', t:'我妈都上学校来了。我妈问我：“你图啥呀？”' },
    { w:'范思琪', f:'fs_smile', t:'我说：“妈，我割阑尾那回，有你陪着我。他那天早上，旁边就他一个人。”' },
    { t:'她妈没再说啥。第二天熬了一锅小米粥，让她给我送去。' },
    { bg:'bg_examroom' },
    { w:'曹宇航', f:'cy_sad', t:'可我知道了这个事，我就没脸见她了。' },
    { w:'曹宇航', f:'cy_sad', t:'她那个第九，是她一天一天学出来的。我一个肚子疼，就给人弄没了。' },
    { t:'所以我出了院，就开始躲着她。' },
    { w:'范思琪', f:'fs_normal', t:'他连躲都不会躲。他个儿那么高，蹲在花坛后头，我看得清清楚楚的。' },
    { cg:'cg_girlwindow' },
    { w:'范思琪', f:'fs_normal', t:'大课间我也不去小卖部了。我就站在二楼窗户那儿，往下看。' },
    { w:'范思琪', f:'fs_normal', t:'他还跟以前一样，买两根烤肠，站在那儿等我。' },
    { w:'范思琪', f:'fs_normal', t:'等到打铃了，他把自己那根吃了，把我那根拿回去了。' },
    { cg:null },
    { bg:'bg_store' },
    { w:'范思琪', f:'fs_normal', t:'我等了他十一天。' },
    { w:'曹宇航', f:'cy_sad', t:'你还数着呢？' },
    { w:'范思琪', f:'fs_normal', t:'嗯。我数着呢。' },
    { w:'曹宇航', f:'cy_sad', t:'有好几回，我都走到楼梯口了，又回去了。' },
    { w:'曹宇航', f:'cy_normal', t:'我想着，等她考上大学，我再去跟她道歉。' },
    { w:'范思琪', f:'fs_angry', t:'那十一天，我也生他的气。' },
    { w:'范思琪', f:'fs_angry', t:'我不是气他耽误我考试。我是气他问都不问我一声，就替我后悔上了。' },
    { w:'曹宇航', f:'cy_sad', t:'“……对不起。”' },
    { w:'范思琪', f:'fs_smile', t:'“我不缺你一句对不起。先把欠我的十一天还上。”' },
    { w:'曹宇航', f:'cy_shock', t:'“怎么还？”' },
    { w:'范思琪', f:'fs_smile', t:'“以后大课间，该来还得来。别让我再数到第十二天。”' }
  ]
},
{
  id:'ch8', no:'第八章', title:'咱俩还坐一块儿',
  quote:'“没考好没事儿，咱俩还坐一块儿。”',
  bg:'bg_examroom', bgm:'warm',
  script:[
    { t:'到了十二月，又考试了。' },
    { t:'我上四楼，进了第二十一考场。刚坐下，她也进来了。' },
    { w:'曹宇航', f:'cy_shock', t:'……？！' },
    { t:'上一回全年级就我俩缺考。俩零分，排在名单最后头。' },
    { t:'倒数第一是我。倒数第二是她。' },
    { t:'座位就挨着——还是头一回见面时的那两个座。' },
    { bg:'bg_window' },
    { w:'范思琪', f:'fs_normal', t:'那个窗户两年了都没人修。那条缝，正冲着我吹。' },
    { w:'范思琪', f:'fs_normal', t:'我就缩着脖子，也不敢看他。' },
    { w:'范思琪', f:'fs_normal', t:'我以为他得骂我一顿。' },
    { w:'范思琪', f:'fs_normal', t:'然后他站起来，把校服脱了，叠了叠，塞到那条缝里头，给我堵上了。' },
    { cg:'cg_window' },
    { w:'曹宇航', f:'cy_normal', t:'“没考好没事儿。咱俩还坐一块儿。”' },
    { w:'范思琪', f:'fs_surprise', t:'这话是他头一回见我的时候说的。我自己都忘了。' },
    { w:'曹宇航', f:'cy_happy', t:'我没忘。' },
    { t:'她低着头。卷子发下来，上头的字她都看不清了。' },
    { w:'范思琪', f:'fs_normal', t:'“曹宇航，你好好考。考完了，我先回第一考场。我在那儿等你。”' },
    { cg:null },
    { bg:'bg_store' },
    { t:'那天考完，她拉着我就上了小卖部。' },
    { w:'范思琪', f:'fs_smile', t:'“我欠你十一天的。我给你买十一根烤肠。”' },
    { t:'她吃了三根，剩下的八根全塞给了我。一边吃，她一边念以后想去的大学。我说：那我也去。' },
    { t:'那回，她回了第一考场。我也回了第二考场。还是差那一个屋。' }
  ]
},
{
  id:'ch9', no:'第九章', title:'你怎么才来',
  quote:'“最后那道大题你先别管。先把不该丢的分，捡回来。”',
  bg:'bg_desk', bgm:'study',
  script:[
    { t:'往后那半年，我一天都没敢松。' },
    { t:'她把她的错题本给了我。跟我说：“最后那道大题你先别管。先把不该丢的分，捡回来。”' },
    { bg:'bg_examroom' },
    { t:'到了五月，高考前最后一回模拟考，也是最后一回按名次分考场了。' },
    { t:'名单贴出来，我没敢去看。是我同桌跑回来跟我说——' },
    { w:'同桌', t:'“你进第一考场了！二十七号！”' },
    { w:'曹宇航', f:'cy_happy', t:'第一考场！' },
    { t:'那天晚上，我连桌子都没敢去摆。是我同桌帮着摆的。' },
    { t:'第二天早上，我进去一看——二十七号摆的，就是我自己那张桌子。' },
    { t:'桌角上有一行铅笔字，是她写的。' },
    { cg:'cg_wait' },
    { w:'范思琪', f:'fs_smile', t:'“你怎么才来。”' },
    { t:'我趴在桌子上，半天没抬起头来。' },
    { t:'她就坐在我前头。我知道她哭了。我没敢回头。' },
    { t:'我怕我一回头，我也得哭。' },
    { cg:null },
    { bg:'bg_winter', bgm:'daily' },
    { t:'高考，我俩分在同一个考点，隔着两栋楼。' },
    { t:'我跟自己说：考完了，就跟她表白。' },
    { t:'我俩约好了：最后一科考完，在考点南门见。' },
    { w:'曹宇航', f:'cy_normal', t:'北门。' },
    { w:'范思琪', f:'fs_angry', t:'南门。' },
    { w:'阿姨', t:'你们看见没有？快八年了，他还不认。' },
    { w:'阿姨', t:'小曹，当着阿姨的面说实话——你当时到底认准的哪个门？' },
    { choice:{ q:'阿姨敲了敲桌子。范思琪在旁边看着你——你当时到底认准的哪个门？', opts:[
      { t:'“……南门。是我记岔了。”', heart:4, react:[
        { w:'范思琪', f:'fs_smile', t:'“你看，他自己都认了。”' }
      ]},
      { t:'“北门！我没记错。”', heart:5, react:[
        { w:'范思琪', f:'fs_angry', t:'“行。你说了算。”' }
      ]}
    ]}},
    { t:'反正我先在北门站了半个钟头，人都走光了，也没见着她。' },
    { t:'我又沿着围墙绕到南门，也站了半个钟头。考试不让带手机，也没法给她打电话。' },
    { t:'我就想：她是不是等得不耐烦，先走了。' },
    { t:'我就绕着围墙去找她。走到拐角那儿，有个煎饼摊。' },
    { bg:'bg_stall', bgm:'warm' },
    { t:'我一抬头——她也正绕着围墙，往我这边走呢。' },
    { t:'后来她告诉我，她在南门等不着我，也绕着围墙找了两圈。' },
    { t:'那会儿，我想了两年半的词，一句都想不起来了。' },
    { choice:{ q:'煎饼摊边上，你站在她面前——', opts:[
      { t:'“范思琪，我喜欢你。”', heart:10, flag:{ confess:'love' }, react:[
        { t:'我站在煎饼摊边上，跟她说：“范思琪，我喜欢你。”' },
        { t:'她愣了一下，手还攥着书包带子，还没来得及开口——' }
      ]},
      { t:'“……加肠不？”', heart:2, flag:{ confess:'love' }, react:[
        { t:'话到嘴边，我憋出来一句：“……加肠不？”' },
        { w:'范思琪', f:'fs_angry', t:'“……曹宇航。”' },
        { t:'她深吸一口气，把脸别过去，又转回来。' },
        { w:'范思琪', f:'fs_angry', t:'“我喜欢你。行了吧？我先说的。”' },
        { t:'我愣在原地，一个字都蹦不出来。摊煎饼的大姐先抬起了头——' }
      ]},
      { t:'“你……考得怎么样？”', heart:0, flag:{ confess:'love' }, react:[
        { w:'范思琪', f:'fs_angry', t:'“曹宇航！这个时候你问我考得怎么样？！”' },
        { t:'她一吼，我脑子里的词全回来了。我赶紧补了一句：“范思琪，我喜欢你。”' },
        { t:'这回轮到她愣住了，咬着嘴唇，眼睛一下就红了——' }
      ]}
    ]}},
    { w:'摊煎饼的大姐', t:'“加肠不？”' },
    { w:'曹宇航', f:'cy_shock', t:'……加。' },
    { w:'曹宇航', f:'cy_normal', t:'“那你这是答应了？”' },
    { w:'范思琪', f:'fs_surprise', t:'“我说的是加肠……”' },
    { t:'她瞪了我一眼，没绷住，自己先笑了。' },
    { w:'范思琪', f:'fs_smile', t:'“行。那个，也答应了。”' },
    { t:'那个煎饼我到现在都记得：六块五。' },
    { w:'范思琪', f:'fs_smile', t:'七块。你加了两根肠。' },
    { t:'那个冬令营她没去成。可她最想考的那个大学，她自己考进去了。' },
    { t:'我也考到了那个城市。' }
  ]
},
{
  id:'ch10', no:'第十章', title:'塑料袋里的两年半',
  quote:'“这个人叫什么，我得记住。”',
  bg:'bg_living', bgm:'warm',
  script:[
    { t:'二零二三年过年，我头一回上她家。' },
    { t:'就是一开头讲的那一回。' },
    { w:'阿姨', t:'说完了？' },
    { w:'曹宇航', f:'cy_normal', t:'说完了。阿姨，现在您能说了吧——当年那些名单，到底是谁揭的？' },
    { cg:'cg_bag' },
    { t:'阿姨把那个塑料袋，往我面前推了推。' },
    { w:'阿姨', t:'“搬了两回家，她都不让扔。”' },
    { t:'我打开一看，全是我的名字。后脊梁都凉了。' },
    { w:'曹宇航', f:'cy_normal', t:'我一开始还以为，是阿姨您。' },
    { w:'阿姨', t:'你能不能别把我讲得跟个坏人似的？我就负责替她收着。' },
    { choice:{ q:'所以——当年丢的那些名单，到底是谁揭的？', hint:'推理题 · 单选', opts:[
      { t:'阿姨（她妈）', back:true, react:[
        { w:'阿姨', t:'“你再想想。我要是想害你，还用得着把这一袋子留到今天？”' }
      ]},
      { t:'范思琪', flag:{ accused:'fs' }, react:[{ w:'范思琪', f:'fs_normal', t:'“是我。”' }] },
      { t:'同桌', back:true, react:[
        { w:'同桌', t:'“我？我连自己坐哪屋都得找半天！”' },
        { w:'阿姨', t:'“小曹，你再想想——那两年半，谁天天盯着考场名单看？”' }
      ]},
      { t:'戴眼镜的男生', back:true, react:[
        { w:'戴眼镜的男生', t:'“我连头发都不敢不剪了，还揭名单？”' },
        { t:'阿姨叹了口气，往范思琪那边努了努嘴。' }
      ]}
    ]}},
    { w:'曹宇航', f:'cy_shock', t:'……是你？' },
    { w:'范思琪', f:'fs_normal', t:'是我。' },
    { w:'曹宇航', f:'cy_normal', t:'我替你扫了一个礼拜的楼道。' },
    { w:'范思琪', f:'fs_smile', t:'我不是给你买烤肠了吗？' },
    { w:'曹宇航', f:'cy_normal', t:'那罚完我，后来咋还接着丢呢？' },
    { w:'范思琪', f:'fs_normal', t:'后来我就不敢揭了。我等人家值日的收拾教室，我跟人家要。我说：这张给我吧，我当草稿纸。' },
    { w:'曹宇航', f:'cy_normal', t:'那你揭它干啥呀？' },
    { w:'范思琪', f:'fs_normal', t:'每回名单贴出来，别人都是先找自己在哪屋。' },
    { w:'范思琪', f:'fs_normal', t:'我是先上四楼，从第二十一考场开始，挨个门口找。' },
    { w:'范思琪', f:'fs_smile', t:'他那屋没有他，我就高兴——说明他又往前走了。' },
    { w:'范思琪', f:'fs_normal', t:'找着了，我就在他名字底下画一道线。' },
    { w:'范思琪', f:'fs_normal', t:'考完试，我怕让人当废纸给扔了，就给带回家了。' },
    { w:'曹宇航', f:'cy_normal', t:'我数了二十二张。可我记得，两年半一共考了二十三回啊。' },
    { w:'范思琪', f:'fs_normal', t:'少的那张，是你阑尾炎那回。那天我在医院呢，没顾上。' },
    { ev:'ev6' },
    { w:'曹宇航', f:'cy_normal', t:'我那会儿还以为，我追你，你一点都不知道呢。' },
    { w:'范思琪', f:'fs_smile', t:'我知道。我天天在前头，数着你还差几个屋。' },
    { t:'我一张一张往下翻。最底下那张，是我让她抄我的那天。' },
    { w:'曹宇航', f:'cy_shock', t:'不对啊。那天咱俩才刚见面。你揭我名字干啥？' },
    { w:'范思琪', f:'fs_smile', t:'你把校服给我堵窗户了，自己冻了一上午。我就想：这个人叫什么，我得记住。' },
    { ev:'ev8' },
    { t:'后来我又发现，这二十二张里头，有三张跟别的不一样。' },
    { t:'别的都只在我名字底下划了一道线。这三张，划了两道。还有一道，划在她自己名字底下。' },
    { ev:'ev7' },
    { w:'范思琪', f:'fs_normal', t:'因为两年半，我俩坐同一个考场，一共就坐过三回。' },
    { w:'范思琪', f:'fs_smile', t:'头一回，是我俩刚见面，他让我抄他的。' },
    { w:'范思琪', f:'fs_normal', t:'第二回，是我俩都掉回二十一考场，他给我堵窗户。' },
    { w:'范思琪', f:'fs_smile', t:'第三回，是他考进第一考场。我在他桌角写——你怎么才来。' },
    { cg:null },
    { bg:'bg_desk', bgm:'study' },
    { t:'后来——毕业后的第七个秋天。' },
    { t:'学校换新课桌，旧的往外卖，十五块钱一张。' },
    { t:'我同桌给我打电话。我赶紧去，把我那张桌子给买回来了。' },
    { t:'桌子腿还是晃。' },
    { bg:'bg_living', bgm:'warm' },
    { t:'我把它摆在家里窗户底下，擦干净，在桌角上，用铅笔一笔一笔地写——' },
    { t:'“范思琪，你愿意嫁给我吗？”' },
    { t:'“A. 不愿意　　B. 再想想　　C. 愿意”' },
    { t:'那天她下班回家，一进门，就站在了我身后。' },
    { choice:{ q:'我没回头，问她：“那你选哪个？”', hint:'单选题 · 送命题', opts:[
      { t:'不愿意', heart:0, back:true, react:[{ w:'范思琪', f:'fs_angry', t:'“曹宇航，你想好了再说。”' }] },
      { t:'再想想', heart:0, back:true, react:[{ w:'范思琪', f:'fs_angry', t:'“再想？今晚沙发挺宽的，你先去那儿想。”' }] },
      { t:'愿意', react:[{ w:'范思琪', f:'fs_smile', t:'“我选C。”' }] }
    ]}},
    { w:'曹宇航', f:'cy_normal', t:'你选C？我当年蒙的C，可没对过啊。' },
    { w:'范思琪', f:'fs_smile', t:'我知道。' },
    { t:'她弯腰把铅笔拿起来，在那个C上头，打了个勾。' },
    { w:'范思琪', f:'fs_smile', t:'“这回对了。”' },
    { t:'再后来——二零二三年十月。' },
    { cg:'cg_wedding', bgm:'warm' },
    { t:'我俩办了婚礼。' },
    { t:'敬酒的时候，我同桌还问我：“你俩到底是谁追的谁？”' },
    { choice:{ q:'敬酒的时候，你怎么答？', opts:[
      { t:'“那还用问？我追的。我追了二十个考场。”', heart:10, flag:{ answer:'me' }, react:[
        { w:'曹宇航', f:'cy_happy', t:'“那还用问？我追的。我追了二十个考场。”' },
        { w:'范思琪', f:'fs_smile', t:'“嗯，你追的。”' },
        { w:'曹宇航', f:'cy_normal', t:'“你今天咋不跟我争了？”' },
        { w:'范思琪', f:'fs_smile', t:'“那袋子纸可是我攒的。你不是爱吹吗？让你吹一辈子。”' }
      ]},
      { t:'“她追的我。”', heart:-5, flag:{ answer:'her' }, react:[
        { t:'她端着酒杯的手顿了一下，笑了。' },
        { w:'范思琪', f:'fs_smile', t:'“行啊。那你把刚才那袋纸还我。”' },
        { w:'曹宇航', f:'cy_shock', t:'“……我追的。我追了二十个考场，还不行吗。”' },
        { w:'范思琪', f:'fs_smile', t:'“这还差不多。那袋子纸可是我攒的——让你吹一辈子。”' }
      ]},
      { t:'“互相追，互相追。”', heart:2, flag:{ answer:'both' }, react:[
        { w:'范思琪', f:'fs_smile', t:'“谁跟你互相追。”' },
        { w:'阿姨', t:'“什么互相追。明明是她先偷偷把人家名字画进名单里的。”' },
        { w:'范思琪', f:'fs_angry', t:'“妈！”' },
        { w:'曹宇航', f:'cy_happy', t:'“行行行，我追的，我追的。”' },
        { w:'范思琪', f:'fs_smile', t:'“这还差不多。那袋子纸可是我攒的——让你吹一辈子。”' }
      ]}
    ]}},
    { finale:true }
  ]
}
];

/* ---------------------------------------------------------------
   4. 编译器：把嵌套剧本摊平为线性 PROGRAM
   --------------------------------------------------------------- */
const PROG = [];
const LBL = {};
const SID_INDEX = {};
let _uid = 0;
function nl(p){ _uid++; return p + _uid; }
function strHash(s){
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function compileChapters(){
  const queue = [];
  for (const ch of CHAPTERS){
    PROG.push({ op:'chapter', label:'ch_' + ch.id, sid:'ch:' + ch.id, ch:ch.id, no:ch.no, title:ch.title, quote:ch.quote, bg:ch.bg, bgm:ch.bgm });
    const ctx = { cid: ch.id, cnt: {} };
    compileSeq(ch.script, PROG, queue, ctx);
  }
  for (const c of queue) PROG.push(c);
  for (let i = 0; i < PROG.length; i++){
    if (PROG[i].label) LBL[PROG[i].label] = i;
    if (PROG[i].sid) SID_INDEX[PROG[i].sid] = i;
  }
}

function sidFor(ctx, kind, text){
  const base = kind + ':' + ctx.cid + ':' + strHash(text);
  ctx.cnt[base] = (ctx.cnt[base] || 0) + 1;
  return base + ':' + ctx.cnt[base];
}

function compileSeq(list, out, queue, ctx){
  for (const it of list){
    if (it.choice){
      const q = it.choice;
      const qLabel = nl('q_'), after = nl('a_');
      const optOut = [];
      out.push({ op:'choice', label:qLabel, sid:sidFor(ctx, 'q', q.q), q:q.q, hint:q.hint || '', opts:optOut });
      out.push({ op:'label', label:after });
      for (const o of q.opts){
        const oLabel = nl('o_');
        optOut.push({ t:o.t, heart:o.heart || 0, ev:o.ev || null, flag:o.flag || null, goto:oLabel });
        const block = [{ op:'label', label:oLabel }];
        if (o.react && o.react.length) compileSeq(o.react, block, queue, ctx);
        block.push({ op:'jump', to:o.back ? qLabel : after });
        for (const b of block) queue.push(b);
      }
      continue;
    }
    if (it.t !== undefined) out.push({ op:'say', sid:sidFor(ctx, 's', it.t), w:it.w || '', f:it.f || null, t:it.t });
    if (it.bg !== undefined || it.bgm !== undefined) out.push({ op:'set', bg:it.bg || null, bgm:it.bgm || null });
    if ('cg' in it) out.push({ op:'cg', v:it.cg });
    if (it.ev) out.push({ op:'ev', id:it.ev });
    if (it.heart) out.push({ op:'heart', n:it.heart });
    if (it.flag) out.push({ op:'flag', v:it.flag });
    if (it.finale) out.push({ op:'finale', sid:'finale:' + ctx.cid });
    if (it.hide) out.push({ op:'hide', who:it.hide });
  }
}

/* 理论最大心动值：每个选择点取最高分相加（动态计算，避免结算出现虚高上限） */
function computeHeartMax(){
  let total = 0;
  for (const c of PROG){
    if (c.op !== 'choice') continue;
    let best = 0;
    c.opts.forEach(function(o){ if (o.heart > best) best = o.heart; });
    total += best;
  }
  return total;
}

/* ---------------------------------------------------------------
   5. 合成音频（WebAudio 钢琴小曲 + 音效，无外部音频文件）
   --------------------------------------------------------------- */
const Audio = (function(){
  let ctx = null, master = null, bgmBus = null, sfxBus = null, musicDry = null, reverb = null, reverbIn = null;
  let timers = [], timerId = null, running = false, unlocked = false;
  let trackBus = null;
  let wanted = null, curMood = null, track = null, stepIdx = 0, barCount = -1, nextTime = 0, curChord = null;
  let volBgm = 0.55, volSfx = 0.65;

  const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const TRACKS = {
    warm:  { bpm:72, wave:'triangle', pad:0.050, pluck:0.120, arp:[0,1,2,3,2,1,2,3], mel:[76,74,72,71],
             chords:[[48,55,60,64,67],[45,52,57,60,64],[41,48,53,57,60],[43,50,55,59,62]] },
    daily: { bpm:90, wave:'sine', pad:0.036, pluck:0.125, arp:[0,1,2,3,1,2,3,2], mel:[72,71,69,67],
             chords:[[41,48,53,57,60],[43,50,55,59,62],[40,47,52,55,59],[45,52,57,60,64]] },
    study: { bpm:74, wave:'sine', pad:0.046, pluck:0.110, arp:[0,2,1,3,0,2,1,3], mel:[79,76,74,72],
             chords:[[48,55,60,64],[43,50,55,59],[45,52,57,60],[41,48,53,57]] },
    tense: { bpm:64, wave:'triangle', pad:0.052, pluck:0.100, arp:[0,1,2,1,0,1,3,2], mel:[69,69,67,64],
             chords:[[45,52,57,60],[41,48,53,57],[38,45,50,53],[40,47,52,56]] },
    sad:   { bpm:62, wave:'triangle', pad:0.056, pluck:0.100, arp:[0,1,2,3,2,1,2,1], mel:[72,71,69,64],
             chords:[[45,52,57,60],[40,47,52,55],[41,48,53,57],[48,55,60,64]] },
    ending:{ bpm:76, wave:'triangle', pad:0.050, pluck:0.125, arp:[0,1,2,3,4,3,2,1], mel:[76,79,76,74],
             chords:[[48,55,60,64,67],[45,52,57,60,67],[41,48,53,57,60],[43,50,55,59,62]] }
  };

  function ensure(){
    if (ctx) return true;
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createDynamicsCompressor();
      master.threshold.value = -18; master.ratio.value = 4;
      master.connect(ctx.destination);
      bgmBus = ctx.createGain(); bgmBus.gain.value = volBgm; bgmBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = volSfx; sfxBus.connect(master);
      musicDry = ctx.createGain(); musicDry.gain.value = 1; musicDry.connect(bgmBus);
      // 简易混响
      const len = Math.floor(ctx.sampleRate * 1.8);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++){
        const d = buf.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
      }
      reverb = ctx.createConvolver(); reverb.buffer = buf;
      reverbIn = ctx.createGain(); reverbIn.gain.value = 0.5;
      reverbIn.connect(reverb); reverb.connect(bgmBus);
      return true;
    }catch(e){ console.warn('audio init failed', e); ctx = null; return false; }
  }

  function tone(freq, t, dur, gain, type, bus, wet, att){
    if (!ctx) return;
    try{
      const o = ctx.createOscillator();
      o.type = type || 'sine'; o.frequency.value = freq;
      const g = ctx.createGain();
      const a = Math.max(0.006, att || 0.02);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.04, dur));
      const sink = (bus === musicDry && trackBus) ? trackBus : bus;
      o.connect(g); g.connect(sink);
      if (wet && reverbIn){
        const s = ctx.createGain(); s.gain.value = wet;
        g.connect(s); s.connect(reverbIn);
      }
      o.start(t); o.stop(t + dur + 0.12);
    }catch(e){}
  }

  function schedule(){
    if (!ctx || !running || !track) return;
    try{
      const st = track;
      const stepDur = (60 / st.bpm) / 2;
      let guard = 0;
      while (nextTime < ctx.currentTime + 0.32 && guard++ < 32){
        if (stepIdx === 0){
          barCount++;
          curChord = st.chords[barCount % st.chords.length];
          const barDur = stepDur * 8;
          curChord.forEach(function(n, i){
            tone(NOTE(n), nextTime, barDur * 0.97, st.pad * (i === 0 ? 1.3 : 1), 'triangle', musicDry, 0.5, 0.32);
          });
          tone(NOTE(curChord[0] - 12), nextTime, barDur * 0.9, st.pad * 1.5, 'sine', musicDry, 0.14, 0.08);
        }
        const idx = st.arp[stepIdx % st.arp.length];
        const n = curChord[Math.min(idx, curChord.length - 1)] + 12;
        tone(NOTE(n), nextTime, stepDur * 1.9, st.pluck, st.wave, musicDry, 0.42, 0.012);
        if (stepIdx === 0 || stepIdx === 4){
          const m = st.mel[barCount % st.mel.length];
          tone(NOTE(m), nextTime, stepDur * 3.4, st.pluck * 0.5, 'sine', musicDry, 0.6, 0.05);
        }
        nextTime += stepDur;
        stepIdx = (stepIdx + 1) % 8;
      }
    }catch(e){}
  }

  function startTrack(mood){
    stopTrack();
    curMood = mood;
    if (!ctx || !mood || !TRACKS[mood]) return;
    track = TRACKS[mood];
    try{
      trackBus = ctx.createGain();
      trackBus.gain.value = 1;
      trackBus.connect(musicDry);
    }catch(e){ trackBus = null; }
    stepIdx = 0; barCount = -1; curChord = null;
    nextTime = ctx.currentTime + 0.1;
    running = true;
    timerId = setInterval(schedule, 55);
    schedule();
  }
  function stopTrack(){
    if (timerId) clearInterval(timerId);
    timerId = null; running = false;
    if (trackBus && ctx){
      const old = trackBus; trackBus = null;
      try{
        const now = ctx.currentTime;
        old.gain.cancelScheduledValues(now);
        old.gain.setValueAtTime(old.gain.value, now);
        old.gain.linearRampToValueAtTime(0.0001, now + 0.6);
        setTimeout(function(){ try{ old.disconnect(); }catch(e){} }, 900);
      }catch(e){}
    }
  }

  return {
    unlock: function(){
      if (!ensure()) return;
      unlocked = true;
      if (ctx.state === 'suspended'){ try{ ctx.resume(); }catch(e){} }
      if (wanted && !running) startTrack(wanted);
    },
    setMood: function(mood){
      wanted = mood;
      if (!ctx || !unlocked) return;
      if (running && mood === curMood) return;
      if (ctx.state === 'suspended'){ try{ ctx.resume(); }catch(e){} }
      startTrack(mood);
    },
    setVolume: function(bgm, sfx){
      volBgm = Math.max(0, Math.min(1, bgm));
      volSfx = Math.max(0, Math.min(1, sfx));
      if (ctx){
        try{
          bgmBus.gain.setTargetAtTime(volBgm, ctx.currentTime, 0.05);
          sfxBus.gain.setTargetAtTime(volSfx, ctx.currentTime, 0.05);
        }catch(e){}
      }
    },
    pause: function(){ if (ctx && ctx.state === 'running'){ try{ ctx.suspend(); }catch(e){} } },
    resume: function(){ if (ctx && unlocked && ctx.state === 'suspended'){ try{ ctx.resume(); }catch(e){} } },
    sfx: function(name){
      if (!ensure()) return;
      if (ctx.state === 'suspended'){ try{ ctx.resume(); }catch(e){} }
      const t = ctx.currentTime + 0.006;
      switch(name){
        case 'click': tone(700, t, 0.05, 0.055, 'sine', sfxBus, 0, 0.005); break;
        case 'select': tone(520, t, 0.07, 0.07, 'sine', sfxBus, 0, 0.005); tone(790, t + 0.05, 0.10, 0.07, 'sine', sfxBus, 0.2, 0.005); break;
        case 'heart': tone(880, t, 0.16, 0.075, 'sine', sfxBus, 0.45, 0.005); tone(1318.5, t + 0.1, 0.3, 0.075, 'sine', sfxBus, 0.5, 0.005); break;
        case 'clue': [523.25, 659.25, 783.99, 1046.5].forEach(function(f, i){ tone(f, t + i * 0.075, 0.24, 0.065, 'triangle', sfxBus, 0.6, 0.005); }); break;
        case 'wrong': tone(196, t, 0.15, 0.06, 'triangle', sfxBus, 0.1, 0.008); tone(146.8, t + 0.11, 0.22, 0.055, 'triangle', sfxBus, 0.1, 0.008); break;
        case 'card': tone(392, t, 0.5, 0.035, 'sine', sfxBus, 0.7, 0.05); tone(523.25, t + 0.14, 0.6, 0.035, 'sine', sfxBus, 0.7, 0.05); break;
        case 'win': [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function(f, i){ tone(f, t + i * 0.13, 0.65, 0.07, 'triangle', sfxBus, 0.7, 0.008); }); break;
      }
    }
  };
})();

/* ---------------------------------------------------------------
   5.5 角色配音（预生成的分角色 MP3，一行一句；构造时由 build.py 注入 sid → 音频地址）
   --------------------------------------------------------------- */
const VO_MAP = /*__VOICE_MAP__*/{};
const Voice = (function(){
  let el = null;
  let curUrl = '', ended = true, wantResume = false;
  function ensure(){
    if (el) return el;
    try{
      el = new window.Audio();
      el.preload = 'auto';
      el.addEventListener('ended', function(){ ended = true; wantResume = false; });
      el.addEventListener('error', function(){ ended = true; wantResume = false; });
    }catch(e){ el = null; }
    return el;
  }
  function start(url){
    const a = ensure();
    if (!a || !url) return false;
    try{
      if (curUrl !== url){ curUrl = url; a.src = url; }
      a.volume = Math.max(0, Math.min(1, settings.voiceVol / 100));
      try{ a.currentTime = 0; }catch(e){}
      ended = false; wantResume = false;
      const p = a.play();
      if (p && p.catch) p.catch(function(){});
    }catch(e){ return false; }
    return true;
  }
  return {
    available: function(){ return typeof window !== 'undefined' && typeof window.Audio === 'function'; },
    play: function(url){
      if (!url || !settings.voice || !this.available()){ this.stop(); return false; }
      return start(url);
    },
    replay: function(url){
      if (!url || !settings.voice || !this.available()) return false;
      return start(url);
    },
    stop: function(){
      wantResume = false; ended = true;
      if (el){ try{ el.pause(); if (curUrl) el.currentTime = 0; }catch(e){} }
    },
    pause: function(){
      if (el && curUrl && !ended && !el.paused){
        try{ el.pause(); wantResume = true; }catch(e){}
      }
    },
    resume: function(){
      if (!settings.voice || !el || !curUrl || ended || !wantResume) return;
      try{
        const p = el.play();
        wantResume = false;
        if (p && p.catch) p.catch(function(){});
      }catch(e){}
    },
    setVolume: function(v){
      if (el){ try{ el.volume = Math.max(0, Math.min(1, v)); }catch(e){} }
    },
    playing: function(){ return !!(el && curUrl && !ended && !el.paused && !el.ended); },
    remaining: function(){
      if (!el || !curUrl || ended) return 0;
      try{
        if (isFinite(el.duration) && el.duration > 0) return Math.max(0, (el.duration - el.currentTime) * 1000);
      }catch(e){}
      return 0;
    }
  };
})();

/* ---------------------------------------------------------------
   6. 本地存储：元数据 / 存档 / 设置
   --------------------------------------------------------------- */
const LS_META = 'diyitiC_meta_v1';
const LS_SAVE = 'diyitiC_saves_v1';
const LS_SET  = 'diyitiC_settings_v1';

let META = { cgs:{}, endings:{}, chapters:{}, chapterSnaps:{}, cleared:false, ev:{}, seen:{}, omakeDone:false, schema:2 };
let SAVES = { auto:null, slots:[null,null,null], schema:2 };
let settings = { textSpeed:2, autoSpeed:2, bgmVol:55, sfxVol:65, voice:1, voiceVol:90, skipSeen:1, clean:0 };
const SAVE_VERSION = 2;
function clampInt(v, lo, hi, dflt){ return (typeof v === 'number' && isFinite(v)) ? Math.max(lo, Math.min(hi, Math.round(v))) : dflt; }

function loadAll(){
  try{
    const m = JSON.parse(localStorage.getItem(LS_META) || 'null');
    if (m && typeof m === 'object') META = Object.assign(META, m);
  }catch(e){}
  try{
    const s = JSON.parse(localStorage.getItem(LS_SAVE) || 'null');
    if (s && typeof s === 'object'){
      SAVES.auto = s.auto || null;
      SAVES.slots = Array.isArray(s.slots) ? [s.slots[0] || null, s.slots[1] || null, s.slots[2] || null] : [null,null,null];
    }
  }catch(e){}
  try{
    const st = JSON.parse(localStorage.getItem(LS_SET) || 'null');
    if (st && typeof st === 'object'){
      settings.textSpeed = clampInt(st.textSpeed, 0, 4, 2);
      settings.autoSpeed = clampInt(st.autoSpeed, 0, 4, 2);
      settings.bgmVol = clampInt(st.bgmVol, 0, 100, 55);
      settings.sfxVol = clampInt(st.sfxVol, 0, 100, 65);
      settings.voice = st.voice === 0 ? 0 : 1;          // 默认开启角色配音
      settings.voiceVol = clampInt(st.voiceVol, 0, 100, 90);
      settings.skipSeen = st.skipSeen === 0 ? 0 : 1;   // 默认开启“仅快进已读”
      settings.clean = st.clean ? 1 : 0;
    }
  }catch(e){}
  if (!META.cgs) META.cgs = {};
  if (!META.endings) META.endings = {};
  if (!META.chapters) META.chapters = {};
  if (!META.chapterSnaps) META.chapterSnaps = {};
  if (!META.ev) META.ev = {};
  if (!META.seen) META.seen = {};
  // 旧版结局键迁移：if → redo
  Object.keys(LEGACY_ENDING_MAP).forEach(function(k){
    if (META.endings[k]){ META.endings[LEGACY_ENDING_MAP[k]] = true; delete META.endings[k]; }
  });
  if (META.cleared) META.endings['true'] = META.endings['true'] || true;
}
let _metaTimer = null, _seenDirty = false;
function persistMeta(){ try{ localStorage.setItem(LS_META, JSON.stringify(META)); return true; }catch(e){ return false; } }
function persistSaves(){ try{ localStorage.setItem(LS_SAVE, JSON.stringify(SAVES)); return true; }catch(e){ return false; } }
function persistSettings(){ try{ localStorage.setItem(LS_SET, JSON.stringify(settings)); return true; }catch(e){ return false; } }
function scheduleMetaPersist(){
  _seenDirty = true;
  if (_metaTimer) return;
  _metaTimer = setTimeout(function(){ _metaTimer = null; _seenDirty = false; persistMeta(); }, 500);
}
function flushMetaNow(){
  if (!_seenDirty) return;
  _seenDirty = false;
  if (_metaTimer){ clearTimeout(_metaTimer); _metaTimer = null; }
  persistMeta();
}

/* ---------------------------------------------------------------
   7. DOM 引用
   --------------------------------------------------------------- */
const elBgA = $('bgA'), elBgB = $('bgB'), spL = $('spL'), spR = $('spR');
const cgLayer = $('cgLayer'), cgImg = $('cgImg');
const choiceLayer = $('choiceLayer'), choiceBox = $('choiceBox'), toastLayer = $('toastLayer');
const dialogueEl = $('dialogue'), dtext = $('dtext'), spk = $('speaker'), nextInd = $('nextInd');
const heartPill = $('heartPill'), heartBg = $('heartBg'), heartVal = $('heartVal'), evCnt = $('evCnt');
const chapterCard = $('chapterCard');
const qAuto = $('qAuto'), qSkip = $('qSkip'), qVoice = $('qVoice');
const endingScreen = $('endingScreen'), omakeScreen = $('omakeScreen');
const titleScreen = $('titleScreen'), gameScreen = $('gameScreen');
const SPEED_TABLE = [54, 39, 27, 17, 8];
const AUTO_TABLE  = [1500, 1100, 780, 470, 250];
const AUTO_CPC    = [78, 60, 44, 28, 14];
const SPEED_NAME  = ['慢', '偏慢', '适中', '偏快', '极快'];

/* ---------------------------------------------------------------
   8. 引擎状态
   --------------------------------------------------------------- */
let S = null;                 // 当前游戏状态
let waiting = null;           // 'say' | 'choice' | 'card' | 'ending' | null
let bgCur = '', bgFront = null;
let typing = false, typeTimer = null, autoTimer = null, skipTimer = null, cardTimer = null;
let autoOn = false, skipOn = false, cardOpen = false;
let curLine = null;
let curVoiceUrl = '';         // 当前台词对应的配音地址（无配音为空串）
const frameEl = $('frame');
let uiPaused = false, hiddenPaused = false, orientPaused = false;   // 弹窗打开 / 切后台 / 手机竖屏旋转门：暂停自动、快进与章节卡计时
let cardDeadline = 0, cardRemain = 3000;
let _lastAutoSave = 0;
function timerPaused(){ return uiPaused || hiddenPaused || orientPaused; }

function newState(){
  return {
    pc:0, heart:0, ev:[], flags:{}, chapter:'', chapterNo:'', chapterTitle:'',
    bg:'', bgm:'', cg:null,
    sp:{ L:{on:false, face:null}, R:{on:false, face:null} },
    history:[]
  };
}
function snapshot(){
  const op = PROG[S.pc];
  return {
    v:SAVE_VERSION, ts:Date.now(), pc:S.pc, sid:(op && op.sid) || null,
    heart:S.heart, ev:S.ev.slice(), flags:Object.assign({}, S.flags),
    chapter:S.chapter, chapterNo:S.chapterNo, chapterTitle:S.chapterTitle,
    bg:S.bg, bgm:S.bgm, cg:S.cg, sp:JSON.parse(JSON.stringify(S.sp)),
    history:S.history.slice(-80)
  };
}
function saveAuto(force){
  if (!S) return;
  const now = Date.now();
  if (!force && (skipOn || autoOn) && now - _lastAutoSave < 800) return;   // 快进 / 自动播放时每 800ms 才写一次盘
  _lastAutoSave = now;
  try{ SAVES.auto = snapshot(); persistSaves(); }catch(e){}
}

/* ---------------------------------------------------------------
   9. 画面更新
   --------------------------------------------------------------- */
function applyBg(key, instant){
  if (!key) return;
  if (key === bgCur){ return; }
  bgCur = key; S.bg = key;
  const next = (bgFront === elBgA) ? elBgB : elBgA;
  const prev = bgFront;
  if (instant){
    next.style.transition = 'none';
  }
  next.src = asset(key);
  next.classList.add('on');
  if (prev) prev.classList.remove('on');
  if (instant){
    void next.offsetWidth;
    next.style.transition = '';
  }
  bgFront = next;
}
function setBgm(mood){
  S.bgm = mood;
  Audio.setMood(mood);
}
function applyCg(v){
  S.cg = v || null;
  if (v){
    cgImg.src = asset(v);
    cgLayer.classList.add('show');
    if (!META.cgs[v]){ META.cgs[v] = 1; persistMeta(); }
  }else{
    cgLayer.classList.remove('show');
  }
}
function applySprites(active){
  [[spL, 'L'], [spR, 'R']].forEach(function(pair){
    const el = pair[0], st = S.sp[pair[1]];
    if (!st.on || !st.face){ el.classList.add('off'); return; }
    const key = 'spr_' + st.face;
    if (el.dataset.face !== st.face){
      el.src = asset(key);
      el.dataset.face = st.face;
    }
    el.classList.remove('off');
    el.classList.toggle('active', active === pair[1]);
    el.classList.toggle('dim', active !== null && active !== pair[1]);
  });
}
function updateHud(){
  const h = Math.max(0, Math.min(HEART_MAX, S ? S.heart : 0));
  heartVal.textContent = String(h);
  heartVal.classList.toggle('neg', h < 20);
  heartBg.style.width = Math.min(100, (h / HEART_MAX) * 100) + '%';
  evCnt.textContent = (S ? S.ev.length : 0) + '/' + EV_ORDER.length;
}
function updateChapterTag(){
  const tag = $('chapterTag');
  tag.querySelector('.cno').textContent = S.chapterNo || '';
  tag.querySelector('.ctitle').textContent = S.chapterTitle || '';
}
/* 飘字提示：最多同时 2 条；连续加减心动合并成一条，避免成串挡住 CG */
const MAX_TOASTS = 2;
function toast(text, cls){
  while (toastLayer.children.length >= MAX_TOASTS) toastLayer.removeChild(toastLayer.firstChild);
  const d = document.createElement('div');
  d.className = 'toast' + (cls ? ' ' + cls : '');
  d.textContent = text;
  toastLayer.appendChild(d);
  d._killTimer = setTimeout(function(){ try{ d.remove(); }catch(e){} }, 2700);
  return d;
}
let heartToast = null, heartSum = 0, heartToastTimer = null;
function heartToastPush(n){
  if (!heartToast || !heartToast.isConnected){
    heartSum = 0;
    heartToast = toast('', n > 0 ? '' : 'neg');
  }
  heartSum += n;
  heartToast.className = 'toast' + (heartSum < 0 ? ' neg' : '');
  heartToast.textContent = heartSum < 0 ? ('♡ 心动值 ' + heartSum) : ('♥ 心动值 +' + heartSum);
  if (heartToastTimer) clearTimeout(heartToastTimer);
  if (heartToast._killTimer) clearTimeout(heartToast._killTimer);
  heartToastTimer = setTimeout(function(){
    if (heartToast){ try{ heartToast.remove(); }catch(e){} heartToast = null; }
  }, 2700);
}
function addHeart(n, opts){
  opts = opts || {};
  if (!n) return;
  S.heart = Math.max(0, Math.min(HEART_MAX, S.heart + n));
  updateHud();
  heartPill.classList.remove('bump'); void heartPill.offsetWidth; heartPill.classList.add('bump');
  if (opts.silent) return;
  if (settings.clean) return;      // 纯净模式：不弹加减分飘字
  if (n > 0){ heartToastPush(n); Audio.sfx('heart'); }
  else { heartToastPush(n); Audio.sfx('wrong'); }
}
function addEvidence(id){
  if (!EVIDENCE[id]) return;
  META.ev[id] = 1; persistMeta();
  if (!S.ev.includes(id)){
    S.ev.push(id);
    updateHud();
    toast('📄 线索入手：' + EVIDENCE[id].name, 'ev');
    Audio.sfx('clue');
  }else{
    updateHud();
  }
}

/* ---------------------------------------------------------------
   10. 打字机 & 推进
   --------------------------------------------------------------- */
function stopTyping(){
  typing = false;
  if (typeTimer){ clearTimeout(typeTimer); typeTimer = null; }
}
function lineKey(t){ return t.length + '|' + t.slice(0, 16); }
function prefersReducedMotion(){
  try{ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; }
}
function seenKeysOf(c){
  const legacy = lineKey(c.t);
  return c.sid ? [c.sid, legacy] : [legacy];
}
function wasSeen(c){
  const ks = seenKeysOf(c);
  for (let i = 0; i < ks.length; i++){ if (META.seen[ks[i]]) return true; }
  return false;
}
function markSeen(c){
  const ks = seenKeysOf(c);
  let dirty = false;
  for (let i = 0; i < ks.length; i++){ if (!META.seen[ks[i]]){ META.seen[ks[i]] = 1; dirty = true; } }
  if (dirty) scheduleMetaPersist();
}
function startTyping(text, instant){
  stopTyping();
  curLine = text;
  if (instant || prefersReducedMotion()){ dtext.textContent = text; afterTyping(); return; }
  const span = document.createElement('span');
  const cursor = document.createElement('span'); cursor.className = 'cur';
  dtext.textContent = ''; dtext.appendChild(span); dtext.appendChild(cursor);
  const chars = Array.from(text);
  let i = 0;
  const base = SPEED_TABLE[settings.textSpeed];
  typing = true;
  nextInd.style.visibility = 'hidden';
  (function step(){
    if (!typing) return;
    if (i >= chars.length){ finishTyping(); return; }
    const ch = chars[i++];
    span.textContent += ch;
    let d = base;
    if ('，、；：'.indexOf(ch) >= 0) d = base * 4.2;
    else if ('。！？…'.indexOf(ch) >= 0) d = base * 6.5;
    else if (ch === '—') d = base * 2.4;
    typeTimer = setTimeout(step, d);
  })();
}
function finishTyping(){
  stopTyping();
  dtext.textContent = curLine || '';
  afterTyping();
}
function afterTyping(){
  nextInd.style.visibility = (waiting === 'say') ? 'visible' : 'hidden';
  if (waiting !== 'say') return;
  if (skipTimer){ clearTimeout(skipTimer); skipTimer = null; }
  if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
  if (timerPaused()) return;      // 弹窗打开 / 切后台时不自动推进
  if (skipOn){
    if (!curSkipOk){ skipOn = false; qSkip.classList.remove('on'); return; }   // 已读限定：碰到未读自动停下
    skipTimer = setTimeout(function(){
      if (skipOn && waiting === 'say' && curSkipOk && !timerPaused()){ S.pc++; exec(); }
    }, 46);
    return;
  }
  if (autoOn){
    let delay = AUTO_TABLE[settings.autoSpeed] + (curLine ? curLine.length : 0) * AUTO_CPC[settings.autoSpeed];
    const vr = (settings.voice && Voice.playing()) ? Voice.remaining() : 0;
    if (vr > 0) delay = Math.max(delay, vr + 520 + AUTO_TABLE[settings.autoSpeed] * 0.35);   // 自动播放时先让这句配音说完，再留一点尾韵
    autoTimer = setTimeout(function autoTick(){
      if (!autoOn || waiting !== 'say' || timerPaused()) return;
      if (Voice.playing()){ autoTimer = setTimeout(autoTick, 280); return; }   // 语音还在播（或刚起播）：等它结束再翻页
      advance();
    }, delay);
  }
}
function stopAutoSkip(){
  autoOn = false; skipOn = false;
  qAuto.classList.remove('on'); qSkip.classList.remove('on');
  if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
  if (skipTimer){ clearTimeout(skipTimer); skipTimer = null; }
}

/* ---------------------------------------------------------------
   11. 执行器
   --------------------------------------------------------------- */
function exec(){
  stopTyping();
  Voice.stop();                  // 进入新节点先收掉上一句配音；若落到 say，再由 renderSay 起播这一句
  if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
  if (skipTimer){ clearTimeout(skipTimer); skipTimer = null; }
  if (frameEl) frameEl.classList.remove('choosing');
  let guard = 0;
  while (true){
    if (++guard > 6000){ console.warn('PROGRAM loop guard hit'); break; }
    const c = PROG[S.pc];
    if (!c){ console.warn('pc out of range:', S.pc); break; }
    switch (c.op){
      case 'label': S.pc++; continue;
      case 'chapter': showChapterCard(c); return;
      case 'set':
        if (c.bg) applyBg(c.bg, true);
        if (c.bgm) setBgm(c.bgm);
        S.pc++; continue;
      case 'cg': applyCg(c.v); S.pc++; continue;
      case 'ev': addEvidence(c.id); S.pc++; continue;
      case 'heart': addHeart(c.n, {}); S.pc++; continue;
      case 'flag': Object.assign(S.flags, c.v); S.pc++; continue;
      case 'hide':
        if (c.who === 'all' || c.who === 'L') S.sp.L.on = false;
        if (c.who === 'all' || c.who === 'R') S.sp.R.on = false;
        applySprites(null); S.pc++; continue;
      case 'jump': S.pc = LBL[c.to]; continue;
      case 'if': S.pc = c.fn(S) ? LBL[c.to] : S.pc + 1; continue;
      case 'say': renderSay(c); return;
      case 'choice': renderChoice(c); return;
      case 'finale': doFinale(); return;
      default: S.pc++;
    }
  }
}

function renderSay(c){
  waiting = 'say';
  let active = null;
  if (c.w === '曹宇航'){ if (c.f) S.sp.L = { on:true, face:c.f }; active = 'L'; }
  else if (c.w === '范思琪'){ if (c.f) S.sp.R = { on:true, face:c.f }; active = 'R'; }
  if (c.f && c.w === '曹宇航' && !S.sp.L.on) S.sp.L.on = true;
  if (c.f && c.w === '范思琪' && !S.sp.R.on) S.sp.R.on = true;
  applySprites(active);

  if (c.w){ spk.textContent = c.w; spk.style.display = ''; spk.dataset.who = c.w; }
  else { spk.style.display = 'none'; spk.dataset.who = ''; }
  dtext.classList.toggle('narr', !c.w);

  const last = S.history[S.history.length - 1];
  if (!last || last.t !== c.t || (last.w || '') !== (c.w || '')){
    S.history.push({ w:c.w || '', t:c.t });
    if (S.history.length > 120) S.history.shift();
  }
  const already = wasSeen(c);        // 先判断是否已读，再写入已读记录
  markSeen(c);
  saveAuto();

  curSkipOk = !settings.skipSeen || already;
  if (skipOn && !curSkipOk){ skipOn = false; qSkip.classList.remove('on'); }   // 碰到未读：立刻退出快进，改为正常逐字显示
  curVoiceUrl = (c.sid && VO_MAP[c.sid]) ? VO_MAP[c.sid] : '';
  if (qVoice){
    qVoice.hidden = !curVoiceUrl;
    qVoice.classList.toggle('off', !settings.voice);
  }
  const willSkip = skipOn && curSkipOk;
  startTyping(c.t, willSkip);
  if (willSkip || !curVoiceUrl || !settings.voice) Voice.stop();   // 快进已读 / 纯标点 / 关闭配音：不出声
  else Voice.play(curVoiceUrl);
}
let curSkipOk = true;

function renderChoice(c){
  waiting = 'choice';
  stopTyping();
  if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
  if (skipTimer){ clearTimeout(skipTimer); skipTimer = null; }
  nextInd.style.visibility = 'hidden';
  if (skipOn){ skipOn = false; qSkip.classList.remove('on'); }
  saveAuto(true);
  if (frameEl) frameEl.classList.add('choosing');

  choiceBox.innerHTML = '';
  const kick = document.createElement('div');
  kick.className = 'q-kicker';
  kick.textContent = '❖ ' + (c.hint || '单选题');
  const qt = document.createElement('div');
  qt.className = 'q-text';
  qt.textContent = c.q;
  const wrap = document.createElement('div');
  wrap.className = 'opts';
  c.opts.forEach(function(o, i){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opt';
    const bd = document.createElement('span'); bd.className = 'badge'; bd.textContent = 'ABCDEFGH'[i] || String(i + 1);
    const tx = document.createElement('span'); tx.className = 'otxt'; tx.textContent = o.t;
    b.appendChild(bd); b.appendChild(tx);
    b.addEventListener('click', function(ev){ ev.stopPropagation(); pickChoice(c, o, b); });
    wrap.appendChild(b);
  });
  choiceBox.appendChild(kick); choiceBox.appendChild(qt); choiceBox.appendChild(wrap);
  choiceLayer.classList.add('show');
  Audio.sfx('card');
}

function pickChoice(c, o, btn){
  if (waiting !== 'choice') return;
  waiting = null;
  btn.classList.add('picked');
  Audio.sfx(o.heart > 0 ? 'select' : 'click');
  setTimeout(function(){
    choiceLayer.classList.remove('show');
    if (o.flag) Object.assign(S.flags, o.flag);
    if (o.ev) addEvidence(o.ev);
    if (o.heart) addHeart(o.heart, {});
    S.pc = LBL[o.goto];
    exec();
  }, 120);
}

function advance(){
  if (waiting !== 'say') return;
  if (typing){ finishTyping(); return; }
  Audio.sfx('click');
  waiting = null;
  if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
  S.pc++;
  exec();
}

/* ---------------------------------------------------------------
   12. 章节卡
   --------------------------------------------------------------- */
function showChapterCard(c){
  waiting = 'card';
  Voice.stop();
  cardOpen = true;
  S.chapter = c.ch; S.chapterNo = c.no; S.chapterTitle = c.title;
  S.sp = { L:{on:false, face:null}, R:{on:false, face:null} };
  applySprites(null);
  applyCg(null);
  if (c.bg) applyBg(c.bg, true);
  if (c.bgm) setBgm(c.bgm);
  updateChapterTag();
  updateHud();

  // 章节起点快照（章节选择用）：只在第一次自然到达时记录，避免被半路存档中的状态覆盖
  try{
    if (!META.chapterSnaps[c.ch]){
      const sn = snapshot(); sn.pc = S.pc;
      META.chapterSnaps[c.ch] = sn;
    }
    META.chapters[c.ch] = META.chapters[c.ch] || Date.now();
    persistMeta();
  }catch(e){}

  $('ccNo').textContent = c.no;
  $('ccTitle').textContent = c.title;
  $('ccQuote').textContent = c.quote || '';
  chapterCard.classList.add('show');
  Audio.sfx('card');
  try{ SAVES.auto = snapshot(); persistSaves(); }catch(e){}
  if (timerPaused()){ cardRemain = 3000; cardDeadline = Date.now() + 3000; }
  else armCardTimer(3000);
}
function armCardTimer(ms){
  if (cardTimer) clearTimeout(cardTimer);
  cardRemain = Math.max(200, ms | 0);
  cardDeadline = Date.now() + cardRemain;
  cardTimer = setTimeout(closeChapterCard, cardRemain);
}
function closeChapterCard(){
  if (!cardOpen) return;
  cardOpen = false;
  if (cardTimer){ clearTimeout(cardTimer); cardTimer = null; }
  chapterCard.classList.remove('show');
  Audio.sfx('click');
  S.pc++;
  exec();
}
/* 弹窗打开 / 切后台时暂停计时器，恢复时按暂停时的剩余时间续上 */
function syncTimerPause(){
  if (timerPaused()){
    if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
    if (skipTimer){ clearTimeout(skipTimer); skipTimer = null; }
    if (cardTimer){
      clearTimeout(cardTimer); cardTimer = null;
      cardRemain = Math.max(400, cardDeadline - Date.now());
    }
    Voice.pause();               // 弹窗打开 / 切后台：配音跟着停
  }else{
    if (cardOpen){ armCardTimer(cardRemain); return; }
    if (waiting === 'say' && !typing){ Voice.resume(); afterTyping(); }   // 回来后接着播，自动/快进计时重新起算
  }
}

/* ---------------------------------------------------------------
   13. 结局
   --------------------------------------------------------------- */
function storyEndCount(){ return END_ORDER.filter(function(k){ return META.endings[k]; }).length; }

function doFinale(){
  waiting = 'ending';
  stopTyping();
  stopAutoSkip();
  nextInd.style.visibility = 'hidden';
  // 结局由「讲完这个故事时的心动值」决定：三种告白方式都算把喜欢说出口了，
  // 求婚 / 婚礼是已经发生过的回忆，不再出现“办完婚礼又被判没表白”的倒置。
  let e = 'redo';
  if (S.heart >= TRUE_LINE) e = 'true';
  else if (S.heart >= GOOD_LINE) e = 'good';
  showEnding(e);
}

function showEnding(e){
  Voice.stop();
  const meta = ENDINGS[e];
  META.endings[e] = true;
  if (e === 'true') META.cleared = true;
  persistMeta();
  saveAuto(true);      // 自动存档保留在结局前那一刻：通关后点“继续游戏”还能回看这段

  $('endBg').src = asset(meta.bg);
  $('endNo').textContent = meta.no;
  $('endTitle').textContent = meta.title;
  $('endSub').textContent = meta.sub || '';
  $('endText').textContent = meta.text;

  const stats = [
    ['心动值', S.heart + ' / ' + HEART_MAX],
    ['线索', S.ev.length + ' / ' + EV_ORDER.length],
    ['结局收集', storyEndCount() + ' / ' + END_ORDER.length]
  ];
  const stEl = $('endStats'); stEl.innerHTML = '';
  stats.forEach(function(p){
    const d = document.createElement('div'); d.className = 'end-stat';
    const a = document.createElement('small'); a.textContent = p[0];
    const b = document.createElement('div'); b.textContent = p[1];
    d.appendChild(a); d.appendChild(b); stEl.appendChild(d);
  });

  const btns = $('endBtns'); btns.innerHTML = '';
  btns.appendChild(mkBtn('回到标题', '', function(){ goTitle(); }));
  btns.appendChild(mkBtn('再考一次', 'red', function(){ Audio.sfx('select'); startNewGame(); }));
  if (META.cleared) btns.appendChild(mkBtn('番外 · 最后一题', 'ghost', function(){ openOmake(); }));

  gameScreen.classList.add('hidden');
  endingScreen.classList.remove('hidden');
  titleScreen.classList.add('hidden');
  Audio.setMood(e === 'redo' ? 'warm' : 'ending');
  Audio.sfx(e === 'true' ? 'win' : (e === 'redo' ? 'wrong' : 'clue'));
}
function mkBtn(text, cls, fn){
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : '');
  b.textContent = text;
  b.addEventListener('click', function(ev){ ev.stopPropagation(); fn(); });
  return b;
}

/* ---------------------------------------------------------------
   14. 开始 / 读取 / 标题
   --------------------------------------------------------------- */
function resetVisuals(){
  Voice.stop();
  curVoiceUrl = '';
  if (qVoice) qVoice.hidden = true;
  bgCur = ''; bgFront = null;
  elBgA.classList.remove('on'); elBgB.classList.remove('on');
  elBgA.removeAttribute('src'); elBgB.removeAttribute('src');
  cgLayer.classList.remove('show'); cgImg.removeAttribute('src');
  spL.classList.add('off'); spR.classList.add('off');
  spL.dataset.face = ''; spR.dataset.face = '';
  choiceLayer.classList.remove('show');
  if (frameEl) frameEl.classList.remove('choosing');
  chapterCard.classList.remove('show'); cardOpen = false;
  if (cardTimer) clearTimeout(cardTimer);
  dtext.textContent = ''; spk.style.display = 'none';
  nextInd.style.visibility = 'hidden';
  toastLayer.innerHTML = '';
}
function showGame(){
  endingScreen.classList.add('hidden');
  omakeScreen.classList.add('hidden');
  titleScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
}
function startNewGame(){
  Audio.unlock();
  stopAutoSkip();
  resetVisuals();
  S = newState();
  showGame();
  updateHud(); updateChapterTag();
  S.pc = 0;
  exec();
}
/* 把旧存档/章节快照定位回当前版本的剧情位置：优先用稳定节点 ID，其次用最后一句台词，最后退回本章开头 */
function resolveSnapshotPc(sn){
  if (sn.sid && SID_INDEX[sn.sid] !== undefined) return { pc: SID_INDEX[sn.sid], exact: true };
  if (!sn.sid && typeof sn.pc === 'number' && PROG[sn.pc] && PROG[sn.pc].op === 'chapter') return { pc: sn.pc, exact: true };
  if (!sn.sid && Array.isArray(sn.history) && sn.history.length){
    const last = sn.history[sn.history.length - 1];
    for (let i = PROG.length - 1; i >= 0; i--){
      const c = PROG[i];
      if (c.op === 'say' && c.t === last.t && (c.w || '') === (last.w || '')) return { pc: i, exact: true };
    }
  }
  const chIdx = (sn.chapter && LBL['ch_' + sn.chapter] !== undefined) ? LBL['ch_' + sn.chapter] : 0;
  return { pc: chIdx, exact: false };
}
function loadSnapshot(sn){
  if (!sn) return;
  Audio.unlock();
  stopAutoSkip();
  resetVisuals();
  S = newState();
  const loc = resolveSnapshotPc(sn);
  S.pc = Math.max(0, loc.pc | 0);
  S.heart = Math.max(0, Math.min(HEART_MAX, sn.heart | 0));
  S.ev = Array.isArray(sn.ev) ? sn.ev.slice() : [];
  S.flags = sn.flags ? Object.assign({}, sn.flags) : {};
  S.chapter = sn.chapter || ''; S.chapterNo = sn.chapterNo || ''; S.chapterTitle = sn.chapterTitle || '';
  S.bg = sn.bg || ''; S.bgm = sn.bgm || ''; S.cg = sn.cg || null;
  S.sp = sn.sp ? JSON.parse(JSON.stringify(sn.sp)) : { L:{on:false, face:null}, R:{on:false, face:null} };
  S.history = Array.isArray(sn.history) ? sn.history.slice() : [];
  showGame();
  if (S.bg) applyBg(S.bg, true);
  if (S.cg){ cgImg.src = asset(S.cg); cgLayer.classList.add('show'); }
  applySprites(null);
  updateHud(); updateChapterTag();
  if (S.bgm) Audio.setMood(S.bgm);
  if (!loc.exact) setTimeout(function(){ toast('这份存档来自旧版本，已回到本章开头。', 'ev'); }, 400);
  exec();
}
function goTitle(){
  Voice.stop();
  curVoiceUrl = '';
  if (qVoice) qVoice.hidden = true;
  flushMetaNow();
  if (S && waiting === 'say') saveAuto(true);
  waiting = null;
  stopAutoSkip();
  stopTyping();
  clearTimeout(cardTimer); cardOpen = false;
  chapterCard.classList.remove('show'); choiceLayer.classList.remove('show');
  if (frameEl) frameEl.classList.remove('choosing');
  endingScreen.classList.add('hidden'); omakeScreen.classList.add('hidden'); gameScreen.classList.add('hidden');
  titleScreen.classList.remove('hidden');
  closeAllModals();
  refreshTitle();
  Audio.setMood('warm');
}
function refreshTitle(){
  const hasAuto = !!SAVES.auto;
  const hasAnySave = hasAuto || SAVES.slots.some(function(x){ return !!x; });
  const bc = $('btnContinue'); bc.disabled = !hasAuto;
  const bl = $('btnLoad'); if (bl) bl.disabled = !hasAnySave;
  const bch = $('btnChapters'); bch.disabled = !Object.keys(META.chapterSnaps || {}).length;
  const bo = $('btnOmake'); if (bo) bo.hidden = !META.cleared;
  const ends = storyEndCount();
  const evs = Object.keys(META.ev || {}).length;
  $('tsProgress').textContent = '结局 ' + ends + '/' + END_ORDER.length + ' · 线索 ' + evs + '/' + EV_ORDER.length + (META.omakeDone ? ' · 番外已交卷 ✓' : '');
  const bg = $('btnGallery'); if (bg) bg.classList.toggle('primary', false);
}

/* ---------------------------------------------------------------
   15. 弹窗
   --------------------------------------------------------------- */
const modalStack = [];
let _lastFocus = null;
function anyModalOpen(){ return modalStack.length > 0; }
function topModalId(){ return modalStack.length ? modalStack[modalStack.length - 1] : null; }
function openModal(id){
  const m = $(id);
  if (!m || modalStack.indexOf(id) >= 0) return;
  if (!anyModalOpen()) _lastFocus = document.activeElement;
  m.classList.add('show');
  modalStack.push(id);
  uiPaused = true;
  syncTimerPause();
  // 把焦点挪进弹窗，键盘 / 读屏用户不会还停在后面的游戏按钮上
  setTimeout(function(){
    try{
      const first = m.querySelector('.sheet button, .sheet input, .sheet [tabindex]');
      if (first && !first.disabled) first.focus({ preventScroll: true });
    }catch(e){}
  }, 40);
}
function closeModal(id){
  const m = $(id);
  if (!m) return;
  m.classList.remove('show');
  const i = modalStack.indexOf(id);
  if (i >= 0) modalStack.splice(i, 1);
  if (id === 'modalConfirm') confirmCb = null;
  if (!anyModalOpen()){
    uiPaused = false;
    syncTimerPause();
    try{ if (_lastFocus && _lastFocus.focus) _lastFocus.focus({ preventScroll: true }); }catch(e){}
  }
}
function closeTopModal(){ const id = topModalId(); if (id) closeModal(id); }
function closeAllModals(){
  modalStack.length = 0;
  document.querySelectorAll('.modal.show').forEach(function(m){ m.classList.remove('show'); });
  const lb = $('cgLightbox'); if (lb) lb.classList.add('hidden');
  uiPaused = false;
  syncTimerPause();
}
let confirmCb = null;
function confirmBox(text, cb){
  $('confirmText').textContent = text;
  confirmCb = cb;
  openModal('modalConfirm');
}

/* ---- 历史记录 ---- */
function openHistory(){
  const list = $('histList'); list.innerHTML = '';
  const hist = (S && S.history) ? S.history : [];
  if (!hist.length){
    const d = document.createElement('div'); d.className = 'hist-empty'; d.textContent = '还没有说过话呢。';
    list.appendChild(d);
  }else{
    hist.forEach(function(h){
      const it = document.createElement('div'); it.className = 'hist-item';
      const w = document.createElement('div'); w.className = 'hw' + (h.w ? '' : ' narr'); w.textContent = h.w || '旁白';
      const t = document.createElement('div'); t.className = 'ht'; t.textContent = h.t;
      it.appendChild(w); it.appendChild(t); list.appendChild(it);
    });
  }
  openModal('modalHistory');
  const body = list.parentElement;
  setTimeout(function(){ try{ body.scrollTop = body.scrollHeight; }catch(e){} }, 30);
}

/* ---- 存读档 ---- */
let saveMode = 'save';
function openSaveModal(mode){
  saveMode = mode;
  $('saveTitle').innerHTML = mode === 'save' ? '存档<small>SAVE</small>' : '读档<small>LOAD</small>';
  $('saveHint').textContent = mode === 'save'
    ? '选一个格子，把这一刻夹进书里。自动存档会自动更新，不需要手动覆盖。'
    : '选一个存档读回来。';
  renderSlots();
  openModal('modalSave');
}
function renderSlots(){
  const wrap = $('saveSlots'); wrap.innerHTML = '';
  wrap.appendChild(buildSlot('自动存档', 'AUTO', SAVES.auto, -1));
  for (let i = 0; i < 3; i++) wrap.appendChild(buildSlot('存档 ' + (i + 1), String(i + 1), SAVES.slots[i], i));
}
function buildSlot(label, big, sn, idx){
  const btn = document.createElement('button');
  btn.type = 'button';
  const isAuto = idx < 0;
  btn.className = 'save-slot' + (sn ? '' : ' empty');
  const idxEl = document.createElement('div'); idxEl.className = 'idx'; idxEl.textContent = big;
  const info = document.createElement('div'); info.className = 'info';
  const b = document.createElement('b'); const span = document.createElement('span');
  const meta = document.createElement('div'); meta.className = 'meta';
  if (sn){
    const hist = sn.history || [];
    const last = hist.length ? hist[hist.length - 1] : null;
    b.textContent = (sn.chapterNo || '序章') + ' · ' + (sn.chapterTitle || '');
    span.textContent = last ? ((last.w ? last.w + '：' : '') + last.t) : '';
    const t1 = document.createElement('span'); t1.textContent = '♥ ' + (sn.heart | 0) + ' · 线索 ' + ((sn.ev || []).length) + '/' + EV_ORDER.length;
    const t2 = document.createElement('em'); t2.textContent = fmtTime(sn.ts);
    meta.appendChild(t1); meta.appendChild(t2);
  }else{
    b.textContent = label;
    span.textContent = isAuto ? '还没有自动存档' : '（空）';
    meta.textContent = '—';
  }
  info.appendChild(b); info.appendChild(span);
  btn.appendChild(idxEl); btn.appendChild(info); btn.appendChild(meta);

  if (isAuto && saveMode === 'save'){
    btn.disabled = true; btn.style.opacity = '.62'; btn.style.cursor = 'default';
  }else{
    btn.addEventListener('click', function(){
      if (saveMode === 'save'){
        if (isAuto || !S) return;
        const prev = SAVES.slots[idx];
        SAVES.slots[idx] = snapshot();
        const ok = persistSaves();
        if (!ok){
          SAVES.slots[idx] = prev;
          $('saveHint').textContent = '浏览器存储空间不足或禁止写入，本次没有保存成功。';
          Audio.sfx('wrong');
          return;
        }
        Audio.sfx('select');
        $('saveHint').textContent = '已保存到「存档 ' + (idx + 1) + '」。';
        renderSlots();
      }else{
        if (!sn) return;
        closeAllModals();
        loadSnapshot(sn);
      }
    });
  }
  return btn;
}

/* ---- 证据袋 ---- */
/* 证据袋定位为「跨周目回忆图鉴」：按 META.ev 渲染，和标题页的累计口径保持一致 */
function openEvidence(){
  const grid = $('evGrid'); grid.innerHTML = '';
  const bag = META.ev || {};
  let n = 0;
  EV_ORDER.forEach(function(id, i){
    const ev = EVIDENCE[id];
    const ok = !!bag[id];
    if (ok) n++;
    const d = document.createElement('div');
    d.className = 'ev-card' + (ok ? '' : ' locked');
    const no = document.createElement('div'); no.className = 'evno'; no.textContent = '线索 ' + (i + 1);
    const b = document.createElement('b'); b.textContent = ok ? ev.name : '？？？';
    const p = document.createElement('p'); p.textContent = ok ? ev.desc : '还没有发现这条线索。';
    d.appendChild(no); d.appendChild(b); d.appendChild(p);
    grid.appendChild(d);
  });
  const total = EV_ORDER.length;
  $('evTitleSm').textContent = 'EVIDENCE · ' + n + '/' + total;
  $('evNote').textContent = n >= total ? '八张纸都齐了。那两年半，你算是真读完了。' : '集齐 ' + total + ' 条线索，才算真正读完那两年半。（跨周目累计）';
  openModal('modalEvidence');
}

/* ---- 设置 ---- */
function openSettings(){
  $('setTextSpeed').value = settings.textSpeed;
  $('setAutoSpeed').value = settings.autoSpeed;
  $('setBgmVol').value = settings.bgmVol;
  $('setSfxVol').value = settings.sfxVol;
  $('setVoiceVol').value = settings.voiceVol;
  syncSettingUI();
  openModal('modalSettings');
}
function syncSettingUI(){
  $('valTextSpeed').textContent = SPEED_NAME[settings.textSpeed];
  $('valAutoSpeed').textContent = SPEED_NAME[settings.autoSpeed];
  $('valBgmVol').textContent = settings.bgmVol + '%';
  $('valSfxVol').textContent = settings.sfxVol + '%';
  $('valVoiceVol').textContent = settings.voiceVol + '%';
  document.querySelectorAll('#segSkipSeen button').forEach(function(b){
    b.classList.toggle('on', (+b.dataset.v) === settings.skipSeen);
  });
  document.querySelectorAll('#segClean button').forEach(function(b){
    b.classList.toggle('on', (+b.dataset.v) === settings.clean);
  });
  document.querySelectorAll('#segVoice button').forEach(function(b){
    b.classList.toggle('on', (+b.dataset.v) === settings.voice);
  });
  if (qVoice) qVoice.classList.toggle('off', !settings.voice);
}
function applyAudioSettings(){
  Audio.setVolume(settings.bgmVol / 100, settings.sfxVol / 100);
  Voice.setVolume(settings.voiceVol / 100);
}

/* ---- 章节选择 ---- */
function openChapters(){
  const list = $('chList'); list.innerHTML = '';
  CHAPTERS.forEach(function(ch){
    const snap = META.chapterSnaps[ch.id];
    const unlocked = !!snap;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ch-item' + (unlocked ? '' : ' locked');
    const no = document.createElement('span'); no.className = 'no'; no.textContent = ch.no;
    const tt = document.createElement('span'); tt.className = 'tt'; tt.textContent = ch.title;
    const st = document.createElement('span'); st.className = 'st'; st.textContent = unlocked ? ('已解锁 · 起点 ♥' + (snap.heart | 0)) : '未解锁';
    btn.appendChild(no); btn.appendChild(tt); btn.appendChild(st);
    if (unlocked){
      btn.addEventListener('click', function(){
        Audio.sfx('select');
        closeAllModals();
        loadSnapshot(META.chapterSnaps[ch.id]);
      });
    }
    list.appendChild(btn);
  });
  // 番外
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ch-item' + (META.cleared ? '' : ' locked');
  const no = document.createElement('span'); no.className = 'no'; no.textContent = '番外';
  const tt = document.createElement('span'); tt.className = 'tt'; tt.textContent = '最后一题，可以多选';
  const st = document.createElement('span'); st.className = 'st'; st.textContent = META.cleared ? 'EXTRA' : '通关 TRUE END 后解锁';
  btn.appendChild(no); btn.appendChild(tt); btn.appendChild(st);
  if (META.cleared){
    btn.addEventListener('click', function(){ closeAllModals(); openOmake(); });
  }
  list.appendChild(btn);
  openModal('modalChapters');
}

/* ---- 收藏室 ---- */
let galTab = 'cg';
function openGallery(){
  renderGallery();
  openModal('modalGallery');
}
function renderGallery(){
  // CG
  const grid = $('cgGrid'); grid.innerHTML = '';
  CGS.forEach(function(cg){
    const ok = cg.id === 'cg_title' || !!META.cgs[cg.id];
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'cg-card' + (ok ? '' : ' locked');
    if (ok){
      const im = document.createElement('img'); im.src = asset(cg.id); im.alt = cg.name;
      const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = cg.name;
      d.appendChild(im); d.appendChild(cap);
      d.addEventListener('click', function(){
        $('cgLightImg').src = asset(cg.id);
        $('cgLightbox').classList.remove('hidden');
      });
    }else{
      d.textContent = '？';
    }
    grid.appendChild(d);
  });
  // 结局
  const list = $('endList'); list.innerHTML = '';
  const keys = END_ORDER.concat(['omake']);
  keys.forEach(function(k){
    const m = ENDINGS[k];
    const ok = k === 'omake' ? !!META.omakeDone : !!META.endings[k];
    const d = document.createElement('div');
    d.className = 'end-item' + (ok ? '' : ' locked');
    const bd = document.createElement('span'); bd.className = 'badge'; bd.textContent = ok ? m.no : '？？？';
    const box = document.createElement('div');
    const b = document.createElement('b'); b.textContent = ok ? m.title : '还没有考到这儿';
    const s = document.createElement('span');
    s.textContent = ok
      ? (k === 'omake' ? '全选，全对。番外问答已交卷。' : (m.sub || m.text.split('\n')[0]))
      : (k === 'omake' ? '通关 TRUE END 后，在标题画面或结局页进入。' : '把这个结局玩出来，它就出现在这儿。');
    box.appendChild(b); box.appendChild(s);
    d.appendChild(bd); d.appendChild(box);
    list.appendChild(d);
  });
  switchGal(galTab);
}
function switchGal(tab){
  galTab = tab;
  document.querySelectorAll('.gal-tab').forEach(function(b){ b.classList.toggle('on', b.dataset.tab === tab); });
  $('galCg').classList.toggle('hidden', tab !== 'cg');
  $('galEnd').classList.toggle('hidden', tab !== 'end');
}

/* ---- 番外：最后一题 ---- */
function openOmake(){
  if (!META.cleared) return;
  Voice.stop();
  stopAutoSkip();
  endingScreen.classList.add('hidden');
  titleScreen.classList.add('hidden');
  gameScreen.classList.add('hidden');
  omakeScreen.classList.remove('hidden');
  document.querySelectorAll('#omakeScreen input[type=checkbox]').forEach(function(cb){ cb.checked = false; });
  $('omResult').textContent = '';
  const sb = $('omSubmit'); sb.disabled = false; sb.textContent = '交 卷';
  Audio.unlock();
  Audio.setMood('warm');
}
const OMAKE_COMBOS = {
  'D': '她把围裙直接系到你身上：“行，这回你摊，我看着。加肠，两根。”',
  'C': '她把你的手机抽走了：“题还没交卷呢，你先想发谁？”',
  'A': '“光点赞？”她挑了挑眉，“你当年给我堵窗户的时候，怎么不多动动手？”',
  'ABC': '“夸也夸了，关注也点了，就是不肯下楼给我买煎饼是吧。”她叹了口气，把外套递给你。'
};
function submitOmake(){
  const boxes = Array.prototype.slice.call(document.querySelectorAll('#omakeScreen input[type=checkbox]'));
  const picked = boxes.filter(function(b){ return b.checked; }).map(function(b){ return b.value; });
  const res = $('omResult');
  if (picked.length === 4){
    res.textContent = '全选，全对。\n\n“别怕，抄我的，全选。”——这是你当年跟她说的。这回，轮到她教你了。\n\n谢谢你把这两集故事，玩成了一整个下午。\n《第一题选C》改编自抖音 @愿山海可平 的《高中那帮人·曹宇航》上、下集，非官方同人互动改编。\n愿你也有一个，值得追二十个考场的人。';
    const sb = $('omSubmit'); sb.disabled = true; sb.textContent = '已 交 卷';
    if (!META.omakeDone){ META.omakeDone = true; persistMeta(); }
    if (!META.endings.omake){ META.endings.omake = true; persistMeta(); }
    Audio.sfx('win');
  }else if (picked.length === 0){
    res.textContent = '交了白卷。\n她探头看了一眼你的答题卡，叹了口气：“你哪怕蒙一个呢。”';
    Audio.sfx('wrong');
  }else{
    const combo = picked.slice().sort().join('');
    if (OMAKE_COMBOS[combo]){
      res.textContent = OMAKE_COMBOS[combo] + '\n\n——这题可以多选，再选选？';
    }else{
      res.textContent = '她摇了摇头，把你的答题卡推回来：“这题可以多选。”\n——再选选？';
    }
    Audio.sfx('wrong');
  }
}

/* ---------------------------------------------------------------
   16. 事件绑定
   --------------------------------------------------------------- */
/* ---- v7：手机仅横屏 + PWA 安装 / Service Worker ---- */
const orientMQ = (window.matchMedia ? window.matchMedia('(orientation: portrait) and (max-width: 920px) and (pointer: coarse)') : null);
let _landscapeTried = false, deferredInstallPrompt = null;

function syncOrientationGate(){
  const locked = !!(orientMQ && orientMQ.matches);
  const gate = $('rotateGate');
  document.body.classList.toggle('rotate-locked', locked);
  if (gate) gate.setAttribute('aria-hidden', locked ? 'false' : 'true');
  if (locked === orientPaused) return;
  orientPaused = locked;
  syncTimerPause();                    // 暂停 / 恢复配音与自动、快进、章节卡计时
  if (locked){
    Audio.pause();                     // 竖屏时连 BGM / 音效一起静音
  }else if (!document.hidden){
    Audio.resume();
  }
}

function lockLandscapeOnce(){
  if (_landscapeTried || orientPaused) return;
  try{
    const touch = (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const phoneSized = Math.min(screen.width || 9999, screen.height || 9999) <= 640;
    if (!touch || !phoneSized) return;
    _landscapeTried = true;
    const so = screen.orientation;
    const lock = function(){
      try{
        const p = so && so.lock ? so.lock('landscape') : null;
        if (p && p.catch) p.catch(function(){});
      }catch(e){}
    };
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (document.fullscreenElement || standalone){ lock(); return; }
    const el = document.documentElement;
    if (el.requestFullscreen){
      const p = el.requestFullscreen({ navigationUI: 'hide' });
      if (p && p.then) p.then(lock).catch(function(){ lock(); });
      else lock();
    }else lock();
  }catch(e){}
}

function isStandalonePWA(){
  try{
    if (navigator.standalone === true) return true;
    if (!window.matchMedia) return false;
    return window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches;
  }catch(e){ return false; }
}

function refreshInstallUI(){
  const btn = $('btnInstall');
  if (!btn) return;
  btn.hidden = !/^https?:$/i.test(location.protocol) || isStandalonePWA();
}

function promptPWAInstall(){
  if (isStandalonePWA()) return;
  if (deferredInstallPrompt){
    const ev = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try{
      ev.prompt();
      if (ev.userChoice && ev.userChoice.then) ev.userChoice.then(function(){ refreshInstallUI(); }).catch(function(){});
    }catch(e){ openModal('modalInstall'); }
  }else{
    openModal('modalInstall');
  }
}

function registerPWA(){
  refreshInstallUI();
  if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)){
    try{
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function(){});
    }catch(e){}
  }
}

function onAdvanceInput(){
  if (orientPaused) return;
  if (!titleScreen.classList.contains('hidden')) return;
  if (!endingScreen.classList.contains('hidden') || !omakeScreen.classList.contains('hidden')) return;
  if (anyModalOpen()) return;
  if (cardOpen){ closeChapterCard(); return; }
  if (skipOn){ skipOn = false; qSkip.classList.remove('on'); }
  if (waiting === 'say'){ Audio.unlock(); advance(); }
}
function trapTab(e){
  const id = topModalId();
  if (!id) return;
  const m = $(id);
  const f = Array.prototype.slice.call(m.querySelectorAll('button, input, [href], select, textarea, [tabindex]:not([tabindex="-1"])'))
    .filter(function(el){ return !el.disabled && el.offsetParent !== null; });
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !m.contains(document.activeElement))){ e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
}

function bindEvents(){
  // v7：手机首次触摸标题页时尝试全屏并锁定横屏；安装入口与方向旋转门
  const titleEl = $('titleScreen');
  if (titleEl) titleEl.addEventListener('pointerdown', function(e){
    if (e.target && e.target.closest && e.target.closest('#btnInstall')) return;
    lockLandscapeOnce();
  }, { passive: true });
  const btnInstall = $('btnInstall');
  if (btnInstall) btnInstall.addEventListener('click', function(e){ e.stopPropagation(); Audio.sfx('click'); promptPWAInstall(); });
  const installClose = $('installClose');
  if (installClose) installClose.addEventListener('click', function(){ closeModal('modalInstall'); });
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferredInstallPrompt = e; refreshInstallUI(); });
  window.addEventListener('appinstalled', function(){ deferredInstallPrompt = null; refreshInstallUI(); });
  if (orientMQ){
    if (orientMQ.addEventListener) orientMQ.addEventListener('change', syncOrientationGate);
    else if (orientMQ.addListener) orientMQ.addListener(syncOrientationGate);
  }
  window.addEventListener('orientationchange', function(){ setTimeout(syncOrientationGate, 90); });
  window.addEventListener('resize', function(){ syncOrientationGate(); });

  // 标题菜单
  $('btnStart').addEventListener('click', function(){
    Audio.unlock(); Audio.sfx('select');
    if (SAVES.auto || SAVES.slots.some(function(x){ return !!x; })){
      confirmBox('已经有一份存档了。开始新游戏会覆盖「自动存档」（手动存档不受影响），确定吗？', function(){
        Audio.unlock(); startNewGame();
      });
    }else{
      startNewGame();
    }
  });
  $('btnContinue').addEventListener('click', function(){
    if (!SAVES.auto) return;
    Audio.unlock(); Audio.sfx('select');
    loadSnapshot(SAVES.auto);
  });
  const btnLoad = $('btnLoad');
  if (btnLoad) btnLoad.addEventListener('click', function(){ Audio.unlock(); Audio.sfx('click'); openSaveModal('load'); });
  $('btnChapters').addEventListener('click', function(){ Audio.unlock(); Audio.sfx('click'); openChapters(); });
  $('btnGallery').addEventListener('click', function(){ Audio.unlock(); Audio.sfx('click'); openGallery(); });
  $('btnSettings').addEventListener('click', function(){ Audio.unlock(); Audio.sfx('click'); openSettings(); });
  const btnOmake = $('btnOmake');
  if (btnOmake) btnOmake.addEventListener('click', function(){ Audio.unlock(); Audio.sfx('select'); openOmake(); });

  // 推进
  dialogueEl.addEventListener('click', function(e){ e.stopPropagation(); onAdvanceInput(); });
  $('scene').addEventListener('click', function(e){
    if (e.target.closest('#topbar') || e.target.closest('#choiceLayer') || e.target.closest('#quickbar')) return;
    onAdvanceInput();
  });
  chapterCard.addEventListener('click', function(){ closeChapterCard(); });

  // 顶栏
  $('btnMenu').addEventListener('click', function(e){ e.stopPropagation(); Audio.sfx('click'); openModal('modalMenu'); });
  $('evPill').addEventListener('click', function(e){ e.stopPropagation(); Audio.sfx('click'); openEvidence(); });

  // 快捷条
  qAuto.addEventListener('click', function(e){
    e.stopPropagation();
    autoOn = !autoOn;
    qAuto.classList.toggle('on', autoOn);
    Audio.sfx('click');
    if (autoOn){
      skipOn = false; qSkip.classList.remove('on');
      if (waiting === 'say' && !typing){ afterTyping(); }
    }else if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
  });
  qSkip.addEventListener('click', function(e){
    e.stopPropagation();
    if (!skipOn && settings.skipSeen && waiting === 'say' && curLine && !curSkipOk){
      toast('这一行还没读过，先看完再快进吧。', 'ev');
      return;
    }
    skipOn = !skipOn;
    qSkip.classList.toggle('on', skipOn);
    Audio.sfx('click');
    if (skipOn){
      autoOn = false; qAuto.classList.remove('on');
      if (!settings.skipSeen) curSkipOk = true;   // 刚关掉“仅快进已读”时，当前这一行也按可快进处理
      if (waiting === 'say'){
        if (typing && curSkipOk) finishTyping();
        else if (!typing) afterTyping();
      }
    }else if (skipTimer){ clearTimeout(skipTimer); skipTimer = null; }
  });
  if (qVoice) qVoice.addEventListener('click', function(e){
    e.stopPropagation();
    if (!curVoiceUrl) return;
    if (!settings.voice){ toast('角色配音已关闭，可在「设置」里重新打开。', 'ev'); return; }
    Voice.replay(curVoiceUrl);
  });
  $('qHist').addEventListener('click', function(e){ e.stopPropagation(); Audio.sfx('click'); openHistory(); });

  // 游戏菜单
  $('mResume').addEventListener('click', function(){ closeAllModals(); });
  $('mHistory').addEventListener('click', function(){ closeAllModals(); openHistory(); });
  $('mSave').addEventListener('click', function(){ if (S) openSaveModal('save'); });
  $('mLoad').addEventListener('click', function(){ openSaveModal('load'); });
  $('mEvidence').addEventListener('click', function(){ closeAllModals(); openEvidence(); });
  $('mSettings').addEventListener('click', function(){ closeAllModals(); openSettings(); });
  $('mTitle').addEventListener('click', function(){ closeAllModals(); goTitle(); });

  // 弹窗关闭：点遮罩、点 × 都走同一条栈式关闭（Esc 只关最上面一层，与点 × 行为一致）
  document.querySelectorAll('.modal').forEach(function(m){
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    const ttl = m.querySelector('.sheet-title');
    if (ttl) m.setAttribute('aria-label', ttl.textContent.trim());
    m.addEventListener('click', function(e){ if (e.target === m) closeModal(m.id); });
    m.querySelectorAll('[data-close]').forEach(function(b){
      b.addEventListener('click', function(){ closeModal(m.id); });
    });
  });
  $('confirmOk').addEventListener('click', function(){
    const cb = confirmCb; confirmCb = null; closeAllModals(); if (cb) cb();
  });
  $('confirmNo').addEventListener('click', function(){ confirmCb = null; closeAllModals(); });

  // 设置
  $('setTextSpeed').addEventListener('input', function(e){
    settings.textSpeed = Math.max(0, Math.min(4, +e.target.value)); persistSettings(); syncSettingUI();
  });
  $('setAutoSpeed').addEventListener('input', function(e){
    settings.autoSpeed = Math.max(0, Math.min(4, +e.target.value)); persistSettings(); syncSettingUI();
  });
  $('setBgmVol').addEventListener('input', function(e){
    settings.bgmVol = Math.max(0, Math.min(100, +e.target.value)); persistSettings(); syncSettingUI(); applyAudioSettings();
  });
  $('setSfxVol').addEventListener('input', function(e){
    settings.sfxVol = Math.max(0, Math.min(100, +e.target.value)); persistSettings(); syncSettingUI(); applyAudioSettings();
  });
  $('setVoiceVol').addEventListener('input', function(e){
    settings.voiceVol = Math.max(0, Math.min(100, +e.target.value)); persistSettings(); syncSettingUI(); applyAudioSettings();
  });
  document.querySelectorAll('#segVoice button').forEach(function(b){
    b.addEventListener('click', function(){
      const v = +b.dataset.v;
      settings.voice = v ? 1 : 0; persistSettings(); syncSettingUI();
      if (!v) Voice.stop();     // 关掉时当前这句立刻静音；重开后可点「重听」或等下一句
    });
  });
  document.querySelectorAll('#segSkipSeen button').forEach(function(b){
    b.addEventListener('click', function(){
      settings.skipSeen = +b.dataset.v; persistSettings(); syncSettingUI();
    });
  });
  document.querySelectorAll('#segClean button').forEach(function(b){
    b.addEventListener('click', function(){
      settings.clean = +b.dataset.v; persistSettings(); syncSettingUI();
    });
  });
  $('btnResetAll').addEventListener('click', function(){
    confirmBox('清空之后，存档、结局、线索和设置都会回到最开始的样子。确定吗？', function(){
      try{
        localStorage.removeItem(LS_META); localStorage.removeItem(LS_SAVE); localStorage.removeItem(LS_SET);
      }catch(e){}
      location.reload();
    });
  });

  // 收藏室
  document.querySelectorAll('.gal-tab').forEach(function(b){
    b.addEventListener('click', function(){ switchGal(b.dataset.tab); });
  });
  $('cgLightbox').addEventListener('click', function(){ $('cgLightbox').classList.add('hidden'); });

  // 番外
  $('omSubmit').addEventListener('click', submitOmake);
  $('omBack').addEventListener('click', goTitle);

  // 键盘
  window.addEventListener('keydown', function(e){
    if (orientPaused) return;
    const key = e.key;
    const lb = $('cgLightbox');
    if (lb && !lb.classList.contains('hidden')){
      if (key === 'Escape' || key === 'Enter' || key === ' '){ e.preventDefault(); lb.classList.add('hidden'); }
      return;
    }
    if (key === 'Escape'){
      if (anyModalOpen()){ closeTopModal(); return; }
      if (!titleScreen.classList.contains('hidden')) return;
      if (!endingScreen.classList.contains('hidden') || !omakeScreen.classList.contains('hidden')) return;
      openModal('modalMenu');
      return;
    }
    if (anyModalOpen()){
      if (key === 'Tab') trapTab(e);
      return;
    }
    if (!titleScreen.classList.contains('hidden')) return;
    if (!endingScreen.classList.contains('hidden') || !omakeScreen.classList.contains('hidden')) return;
    // 焦点在按钮 / 输入框上时，让原生回车、空格生效（不再被全局快捷键吞掉）
    const t = e.target;
    if (t && t.closest && t.closest('button, input, label, a, select, textarea')) return;
    if (cardOpen){
      if (key === ' ' || key === 'Enter'){ e.preventDefault(); closeChapterCard(); }
      return;
    }
    if (waiting === 'choice'){
      const k = key.length === 1 ? key.toLowerCase() : '';
      const btns = Array.prototype.slice.call(document.querySelectorAll('#choiceBox .opt'));
      if (k >= '1' && k <= '9'){
        const idx = +k - 1;
        if (btns[idx]){ e.preventDefault(); btns[idx].click(); }
        return;
      }
      if (k >= 'a' && k <= 'h'){
        const idx = k.charCodeAt(0) - 97;
        if (btns[idx]){ e.preventDefault(); btns[idx].click(); }
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp'){
        e.preventDefault();
        if (btns.length){
          const cur = btns.indexOf(document.activeElement);
          const nxt = key === 'ArrowDown' ? (cur + 1) % btns.length : (cur - 1 + btns.length) % btns.length;
          btns[nxt].focus();
        }
      }
      return;
    }
    if (key !== ' ' && key !== 'Enter') return;
    e.preventDefault();
    onAdvanceInput();
  });

  // 切后台：暂停声音 + 暂停自动/快进/章节卡计时；回来时接着走
  document.addEventListener('visibilitychange', function(){
    if (document.hidden){
      hiddenPaused = true;
      syncTimerPause();
      flushMetaNow();
      if (S && waiting === 'say') saveAuto(true);
      Audio.pause();
    }else{
      hiddenPaused = false;
      syncTimerPause();
      if (!orientPaused) Audio.resume();
    }
  });
  window.addEventListener('pagehide', function(){
    flushMetaNow();
    if (S && waiting === 'say') saveAuto(true);
  });
}

/* ---------------------------------------------------------------
   17. 启动
   --------------------------------------------------------------- */
(function init(){
  compileChapters();
  HEART_MAX = Math.max(TRUE_LINE, computeHeartMax() || HEART_MAX);
  loadAll();
  META.cgs['cg_title'] = 1;
  bgFront = elBgA;
  bindEvents();
  syncOrientationGate();
  applyAudioSettings();
  Audio.setMood('warm');      // 预设标题曲：用户第一次点页面解锁音频后立刻有音乐
  refreshTitle();
  registerPWA();
  console.log('《第一题选C》 ready · PROGRAM ops:', PROG.length, '· hearts max:', HEART_MAX);
})();