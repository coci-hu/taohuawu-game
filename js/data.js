/* 《逃出桃花坞》关卡与结局数据 */

const ENDING_TYPES = {
  win: "过关",
  death: "死亡",
  weird: "荒诞",
  secret: "隐藏"
};

const CLUES = {
  c1: "他围裙的左口袋永远鼓着，像揣着一样不能给人看的东西。",
  c2: "何管家只会帮你一次。用过之后，他就只帮自己了。",
  c3: "厨房后门每天下午四点是开着的。",
  c4: "他半夜会一个人站在灶台前，把夸自己的话练一遍。",
  c5: "村口那条柴犬，谁给吃的，它就替谁办事。",
  c6: "他年轻时在镇上掌过勺，被人当众笑过一次。",
  c7: "拖拉机其实认人。他并不会开。",
  c8: "他洗手只洗三根手指。",
  c9: "他其实也吃不惯自己做的菜，只是没人敢先说。",
  c10: "第十天之后，路还在。"
};

const ITEMS = {
  cake: "半块焦饼",
  medkit: "医疗包",
  sugar: "两斤冰糖",
  key: "铜钥匙",
  tea: "解酒茶"
};

const DAYS = [
  {
    id: "day01", index: 1, title: "手捏西红柿火锅", subtitle: "他说，番茄要有手感",
    guest: "黄老师", art: "stove", tint: "#6e3a2c",
    endings: [
      { id: "e1", type: "win", title: "合格助手", desc: "他拍了拍你的肩，说你有悟性。你回房搓了很久，指缝里的番茄味三天没散。" },
      { id: "e2", type: "death", title: "那你先吃", desc: "你没有伸手。他沉默地把整锅推到你面前，说：那你先吃。锅沿还在冒泡。" },
      { id: "e3", type: "weird", title: "你洗掉的是火候", desc: "你回来时锅底已经焦黑。他笑着把糊锅推给你：你洗掉的不是泥，是火候。" },
      { id: "e4", type: "secret", title: "从此没有刀", desc: "你说，不如用刀切。他看了你很久，把菜刀收进抽屉。从那天起，厨房里再没有刀。" }
    ],
    clue: "c1",
    stills: [
      { src: "assets/day01/01-arrival.jpg", cap: "车停在桃林尽头" },
      { src: "assets/day01/02-kitchen.jpg", cap: "灶上的第一锅红汤" },
      { src: "assets/day01/03-wash.jpg", cap: "三米外的水龙头" },
      { src: "assets/day01/04-hands-tomato.jpg", cap: "番茄要用手感" },
      { src: "assets/day01/05-stove-fire.jpg", cap: "灶膛里的火" },
      { src: "assets/day01/06-night-room.jpg", cap: "第一夜" }
    ]
  },
  {
    id: "day02", index: 2, title: "三杯米糊", subtitle: "今天喝点养胃的",
    guest: "何管家", art: "cups", tint: "#3f4a44",
    endings: [
      { id: "e1", type: "win", title: "三杯都圆满", desc: "何管家替你端走了黑胡椒那杯。你喝下芝麻糊，他满意地点头。今晚没有人加菜。" },
      { id: "e2", type: "death", title: "笑容停了四秒", desc: "他喝下那杯。脸上的笑停了四秒，然后更温柔地给你添了一勺。当晚，你听见灶台在响。" },
      { id: "e3", type: "weird", title: "无人再提醒你", desc: "何管家替你挡了那一杯。他当场演了一出教科书级的表情。从此，没人再在你耳边说“快夸他”。" },
      { id: "e4", type: "secret", title: "够劲", desc: "你先一步端起黑胡椒那杯，一口喝干，说：够劲。他破天荒地笑了，笑到锅里的蒸汽都在抖。" }
    ],
    clue: "c2"
  },
  {
    id: "day03", index: 3, title: "两斤黄酒炖猪蹄", subtitle: "今天来了一位大人物",
    guest: "红姐", art: "pork", tint: "#5a3622",
    endings: [
      { id: "e1", type: "win", title: "全身而退", desc: "红姐先动了筷，你只舀汤拌饭。她醉倒在藤椅上，你有两个小时可以自由走动。" },
      { id: "e2", type: "death", title: "断片到第七天", desc: "你把猪脚和汤汁都吃干净了。醒来时已经是第七天，田埂上有人在喊你的名字。" },
      { id: "e3", type: "weird", title: "失手", desc: "红姐没醉，你自己先红了脸。话没说完，他已经把下一碗端到你面前。" },
      { id: "e4", type: "secret", title: "红姐的钥匙", desc: "红姐睁开一只眼，把一把铜钥匙塞进你手心，低声说：后门四点半。然后她继续装睡。" }
    ],
    clue: "c3"
  },
  {
    id: "day04", index: 4, title: "豆角没熟", subtitle: "再等等，再等等",
    guest: "宋阿姨", art: "corridor", tint: "#26312c",
    endings: [
      { id: "e1", type: "win", title: "豆角熟透", desc: "你把火拖到了最后一刻。豆角软了，他尝了半根，说今天的火候有耐心。" },
      { id: "e2", type: "death", title: "一起倒下", desc: "半夜走廊尽头传来呕吐声。灯一盏一盏灭，你没能找到药箱。" },
      { id: "e3", type: "weird", title: "吐到天亮", desc: "你回了房。宋阿姨在走廊吐到天亮，第二天没有一个人看你。" },
      { id: "e4", type: "secret", title: "院里的新芽", desc: "你把那根生豆角埋进院角。第二天早上，那里冒出一小片新芽。" }
    ],
    clue: "c4"
  },
  {
    id: "day05", index: 5, title: "焦了的葱油饼", subtitle: "火候是焦香，不是糊",
    guest: "两个帮工", art: "pancake", tint: "#3d3122",
    endings: [
      { id: "e1", type: "win", title: "左右逢源", desc: "你自己吃了一块，剩下的分得刚好。他夸你懂分配，帮工们也记得你的好。" },
      { id: "e2", type: "death", title: "焦香中毒", desc: "你吃了三块。焦苦在胃里翻上来，你听见他在耳边说：爱吃就多吃点。" },
      { id: "e3", type: "weird", title: "厨房少两个人", desc: "你把饼全推给了帮工。第二天厨房里少了两个人，他们再没出现。" },
      { id: "e4", type: "secret", title: "饼汤", desc: "你把焦饼泡进汤里。他舀了一勺，愣住，说这是他想过但没做出来的东西。此后每天都有饼汤。" }
    ],
    clue: "c5"
  },
  {
    id: "day06", index: 6, title: "厚得像砖的凉皮", subtitle: "你洗到了天黑",
    guest: "黄老师", art: "board", tint: "#2c3330",
    endings: [
      { id: "e1", type: "win", title: "这叫劲道", desc: "他咬不动，沉默三秒，然后说：这叫劲道。你跟着点头，全桌都松了口气。" },
      { id: "e2", type: "death", title: "卡在喉咙里", desc: "你替他吞下那块凉皮。它卡在喉咙里，像一块没有出口的砖。" },
      { id: "e3", type: "weird", title: "拆穿", desc: "你说，确实有点厚。空气停了三秒，他把盘子收走，从此不再让你进厨房。" },
      { id: "e4", type: "secret", title: "宽面", desc: "你把凉皮切成细条，说这是宽面。全桌都吃完了，他自己也吃了两筷。" }
    ],
    clue: "c6"
  },
  {
    id: "day07", index: 7, title: "拖拉机与田埂", subtitle: "让我试试",
    guest: "全村人", art: "tractor", tint: "#4a3f22",
    endings: [
      { id: "e1", type: "win", title: "日落前耕完", desc: "你赶在日落前耕完那块地。村民围过来夸你，他站在旁边笑，然后说：让我试试。" },
      { id: "e2", type: "death", title: "被他记恨", desc: "拖拉机熄了火，田埂塌了一角。村民笑出了声，他没有笑。那晚你听见灶台在响。" },
      { id: "e3", type: "weird", title: "永远留下", desc: "你说是地太软，不是车的问题。他顺着台阶下，然后拍板：那以后这块地就归你开。" },
      { id: "e4", type: "secret", title: "唯一承认的同行", desc: "你跳上车，把他从坡上接下来。他沉默很久，说：这车，你比我熟。" }
    ],
    clue: "c7"
  },
  {
    id: "day08", index: 8, title: "手搓葱油拌面", subtitle: "刚上完厕所，手都没洗",
    guest: "黄老师", art: "noodle", tint: "#3a3224",
    endings: [
      { id: "e1", type: "win", title: "留一半当宵夜", desc: "你吃了半碗，说剩下的留着当宵夜。他满意地点头，油光在灯下晃。" },
      { id: "e2", type: "death", title: "整碗下肚", desc: "你把整碗面吃完了。夜里油在胃里翻，你听见自己的心跳像水滴。" },
      { id: "e3", type: "weird", title: "你说了他没洗手", desc: "你说，师傅，你手上有面粉。他把你请出厨房，但没有把你赶出庄园。" },
      { id: "e4", type: "secret", title: "你是懂生活的", desc: "你陪他一起搓面。搓完你们俩的手都是油，他第一次笑得像个普通人，说：你是懂生活的。" }
    ],
    clue: "c8"
  },
  {
    id: "day09", index: 9, title: "四十度的竹林", subtitle: "回来给你煮绿豆汤",
    guest: "蝉声", art: "bamboo", tint: "#3f4a32",
    endings: [
      { id: "e1", type: "win", title: "活着走回院子", desc: "你在日落前砍够二十根，喝下那碗白水绿豆汤。汤是硬的，命是软的。" },
      { id: "e2", type: "death", title: "竹林里再没起来", desc: "蝉声盖过了你的心跳。你在竹林里坐下，就再也没有站起来。" },
      { id: "e3", type: "weird", title: "倒在汤碗前", desc: "你没去镇上。那碗汤端上来时，你的手先于碗落地。" },
      { id: "e4", type: "secret", title: "比我会过日子", desc: "你把两斤冰糖放在他灶台上。他沉默很久，说：你比我会过日子。" }
    ],
    clue: "c9"
  },
  {
    id: "day10", index: 10, title: "没有料酒的红烧肉", subtitle: "最后一顿，尝尝",
    guest: "一条柴犬", art: "plate", tint: "#3b2620",
    endings: [
      { id: "etrue", type: "win", title: "走出桃林", desc: "你以学成出师的名义被送出桃林。车开出三公里，你才发现围裙还系在身上，口袋里有一张纸条：明天来吃鱼。" },
      { id: "e1", type: "win", title: "狗睡着了", desc: "狗吃了地上的肉，趴在门槛上睡着了。你活下来了，但你还在这儿。" },
      { id: "e2", type: "death", title: "吐到天亮", desc: "你把整盘吃完了。夜里你吐到天亮，第二天没有人来敲门。" },
      { id: "e3", type: "secret", title: "新厨师", desc: "你系上那条洗到发白的围裙，站在灶台前，对门口的新客人笑着说：来了？尝尝。" }
    ],
    clue: "c10"
  }
];

/* 每日主剧照与现场照（真人剧照，随剧情推进） */
const DAY_PHOTOS = {
  day01: { cover: "assets/covers/day01.jpg", focal: "50% 45%" },
  day02: { cover: "assets/covers/day02.jpg", focal: "58% 40%" },
  day03: { cover: "assets/covers/day03.jpg", focal: "50% 45%" },
  day04: { cover: "assets/covers/day04.jpg", focal: "50% 45%" },
  day05: { cover: "assets/covers/day05.jpg", focal: "50% 45%" },
  day06: { cover: "assets/covers/day06.jpg", focal: "50% 40%" },
  day07: { cover: "assets/covers/day07.jpg", focal: "55% 50%" },
  day08: { cover: "assets/covers/day08.jpg", focal: "46% 40%" },
  day09: { cover: "assets/covers/day09.jpg", focal: "55% 45%" },
  day10: { cover: "assets/covers/day10.jpg", focal: "50% 45%" }
};

const DAY_STILLS = {
  day02: [
    { src: "assets/day02/01-three-cups.jpg", cap: "三杯并排" },
    { src: "assets/day02/02-steam-light.jpg", cap: "蒸汽里的光" },
    { src: "assets/day02/03-pour.jpg", cap: "最后一杯" },
    { src: "assets/day02/04-steward-hand.jpg", cap: "何管家的手" },
    { src: "assets/day02/05-drink.jpg", cap: "一口下去" },
    { src: "assets/day02/06-window-shadow.jpg", cap: "窗外的影子" }
  ],
  day03: [
    { src: "assets/day03/01-red-sister.jpg", cap: "红姐到了" },
    { src: "assets/day03/02-pork.jpg", cap: "两斤黄酒炖猪蹄" },
    { src: "assets/day03/03-pluck.jpg", cap: "一根都不许漏" },
    { src: "assets/day03/04-table.jpg", cap: "满桌的人" },
    { src: "assets/day03/05-sister-chair.jpg", cap: "藤椅上的红姐" },
    { src: "assets/day03/06-corridor-lamp.jpg", cap: "走廊的灯" }
  ],
  day04: [
    { src: "assets/day04/01-beans.jpg", cap: "豆角没熟" },
    { src: "assets/day04/02-firewood.jpg", cap: "灶膛里的火" },
    { src: "assets/day04/03-chopsticks.jpg", cap: "筷子停在半空" },
    { src: "assets/day04/04-lights-out.jpg", cap: "灯一盏一盏灭" },
    { src: "assets/day04/05-dark-search.jpg", cap: "黑暗里找药箱" },
    { src: "assets/day04/06-dawn-corner.jpg", cap: "院角的新芽" }
  ],
  day05: [
    { src: "assets/day05/01-burnt-cake.jpg", cap: "焦了的那张" },
    { src: "assets/day05/02-rolling-pin.jpg", cap: "擀面杖" },
    { src: "assets/day05/03-six-cakes.jpg", cap: "六张饼" },
    { src: "assets/day05/04-soup-bowl.jpg", cap: "饼汤" },
    { src: "assets/day05/05-workers.jpg", cap: "墙根下的帮工" },
    { src: "assets/day05/06-empty-seat.jpg", cap: "空出来的座位" }
  ],
  day06: [
    { src: "assets/day06/01-basin.jpg", cap: "洗到发白的面浆" },
    { src: "assets/day06/02-thick-sheet.jpg", cap: "厚得像砖的面皮" },
    { src: "assets/day06/03-cleaver.jpg", cap: "刀切不动" },
    { src: "assets/day06/04-chopsticks.jpg", cap: "筷子夹起的那一条" },
    { src: "assets/day06/05-silent-table.jpg", cap: "一桌人没说话" },
    { src: "assets/covers/day06.jpg", cap: "洗面盆边的黄昏" }
  ],
  day07: [
    { src: "assets/day07/01-tractor-fog.jpg", cap: "田埂上的红拖拉机" },
    { src: "assets/day07/02-wheel-hands.jpg", cap: "方向盘上的手" },
    { src: "assets/day07/03-villagers.jpg", cap: "村口看热闹的人" },
    { src: "assets/day07/04-mud-slope.jpg", cap: "陷进泥里的后轮" },
    { src: "assets/day07/05-finished-field.jpg", cap: "天黑前犁完的地" },
    { src: "assets/covers/day07.jpg", cap: "拖拉机熄了火" }
  ],
  day08: [
    { src: "assets/day08/01-scallion-oil.jpg", cap: "葱段在油里响" },
    { src: "assets/day08/02-oily-hands.jpg", cap: "满手都是油" },
    { src: "assets/day08/03-soap.jpg", cap: "水缸边的肥皂" },
    { src: "assets/day08/04-noodle-bowl.jpg", cap: "一碗葱油拌面" },
    { src: "assets/day08/05-night-stove.jpg", cap: "收工后的灶台" },
    { src: "assets/covers/day08.jpg", cap: "夜里的那口锅" }
  ],
  day09: [
    { src: "assets/day09/01-bamboo-noon.jpg", cap: "四十度的竹林" },
    { src: "assets/day09/02-machete.jpg", cap: "一刀下去" },
    { src: "assets/day09/03-bamboo-bundles.jpg", cap: "砍好的二十根" },
    { src: "assets/day09/04-mung-soup.jpg", cap: "淡得见底的绿豆汤" },
    { src: "assets/day09/05-courtyard-sunset.jpg", cap: "竹子影子拉得很长" },
    { src: "assets/covers/day09.jpg", cap: "竹林尽头" }
  ],
  day10: [
    { src: "assets/day10/01-empty-bottles.jpg", cap: "灶台上的空酒瓶" },
    { src: "assets/day10/02-shop.jpg", cap: "小卖部的料酒" },
    { src: "assets/day10/03-dog-threshold.jpg", cap: "门槛上的柴犬" },
    { src: "assets/day10/04-last-pork.jpg", cap: "最后一盘红烧肉" },
    { src: "assets/day10/05-peach-road.jpg", cap: "桃林尽头的路" },
    { src: "assets/covers/day10.jpg", cap: "院子里的最后一顿" }
  ]
};

DAYS.forEach((day) => {
  const photo = DAY_PHOTOS[day.id];
  if (photo) {
    day.cover = photo.cover;
    day.focal = photo.focal;
  }
  if (DAY_STILLS[day.id]) day.stills = DAY_STILLS[day.id];
});

const TOTAL_ENDINGS = DAYS.reduce((n, d) => n + d.endings.length, 0);
