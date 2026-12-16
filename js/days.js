/* 十天剧情：迎客点菜 → 搭把手 → 下厨 → 晚饭套话 → 夜里收场 */

/* 阶段指示：始终显示当天走到哪一步 */
function phase(text) {
  const chip = document.getElementById("phase-chip");
  if (chip) {
    chip.textContent = text;
    chip.classList.add("show");
  }
}

/* 多轮提问引擎：每个选项都可带线索、数值、行囊与台词 */
function applyQA(opt) {
  if (opt.clue) unlockClue(opt.clue);
  if (opt.face) addStat("face", opt.face);
  if (opt.suspicion) addStat("suspicion", opt.suspicion);
  if (opt.poison) addStat("poison", opt.poison);
  if (opt.rep) addStat("rep", opt.rep);
  if (opt.item) addItem(opt.item);
  if (opt.flag) state.flags[opt.flag] = true;
}

async function askRounds(rounds) {
  for (let i = 0; i < rounds.length; i++) {
    const r = rounds[i];
    const options = r.options.map((o, j) => ({
      label: o.label,
      hint: o.hint,
      value: String(j)
    }));
    const picked = await D.choice(`第 ${i + 1}/${rounds.length} 问 · ${r.prompt}`, options);
    const opt = r.options[Number(picked)];
    if (!opt) continue;
    applyQA(opt);
    for (const line of opt.lines || []) {
      await D.say(line[0], line[1]);
    }
  }
}

/* 拖拉机救人的限时小交互 */
function quickAction(text, ms) {
  return new Promise((resolve) => {
    D.hide();
    el.playfield.innerHTML = `
      <div class="game-wrap">
        <div class="game-tip">${text}</div>
        <div class="game-body"></div>
        <div class="game-foot"><button class="btn primary" id="quickBtn" type="button">跳上车，把他接下来</button></div>
      </div>`;
    const btn = el.playfield.querySelector("#quickBtn");
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      el.playfield.innerHTML = "";
      D.show();
      resolve(v);
    };
    btn.addEventListener("pointerdown", () => finish(true));
    later(() => finish(false), ms);
  });
}

/* ---------- DAY 1 ---------- */
async function runDay1(day) {
  phase("① 清晨 · 接客");
  await D.say("旁白", "车停在桃林尽头。司机没熄火，等你一下车就把车开走了。");
  await D.say("黄老师", "来了。今天吃手捏番茄火锅。");
  await D.say("黄老师", "刀切的番茄是死的。手捏的才有魂。");
  await D.say("旁白", "水龙头在三米外。他已经在催。");
  const prep = await D.choice("第一件事：洗手。", [
    { label: "去洗手", value: "wash", hint: "他会说：这么讲究？" },
    { label: "不洗，直接上手", value: "dirty", hint: "指缝里的红会被锅气蒸成暗褐色" },
    { label: "提议用刀切", value: "knife", hint: "厨房里那把刀，很新" }
  ]);

  if (prep === "knife") {
    addStat("suspicion", 20);
    await D.say("黄老师", "……刀？");
    await D.say("旁白", "他看了你很久，把菜刀收进抽屉。从那天起，厨房里再没有刀。");
    return finishDay("e4");
  }
  if (prep === "wash") {
    addStat("suspicion", 15);
    addStat("face", -5);
    state.flags.handWashed = true;
    await D.say("黄老师", "这么讲究？");
  } else {
    addStat("poison", 10);
    state.flags.dirtyHands = true;
  }

  phase("② 上午 · 搭把手");
  await D.say("黄老师", "先别捏。陪我说话。");
  await askRounds([
    {
      prompt: "围裙旧得发白。问哪一句？",
      options: [
        {
          label: "这围裙穿很多年了吧",
          clue: day.clue,
          lines: [
            ["黄老师", "十年。"],
            ["旁白", "他左手按了一下鼓着的口袋，又移开。"]
          ]
        },
        { label: "您这手艺，镇上第一", face: 6, lines: [["黄老师", "镇上？哼，镇上不行。"]] },
        {
          label: "厨房的刀怎么不用",
          suspicion: 12,
          lines: [["黄老师", "刀不好使。"], ["旁白", "他的笑停了半拍。"]]
        }
      ]
    },
    {
      prompt: "他等着你接话。",
      options: [
        { label: "我帮您添柴", face: 4, lines: [["黄老师", "手别抖。"]] },
        { label: "后门平时开着吗", suspicion: 6, lines: [["黄老师", "下午四点。你问这个做什么？"]] },
        { label: "番茄是后园摘的？", lines: [["黄老师", "后园。别往深处走。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 下厨");
  await D.say("旁白", "你低头按番茄。余光里，黄老师站在门边，偷偷笑了。");
  D.reaction("assets/reactions/huang-peek-laugh.png", "黄老师 · 偷看你干活");
  await D.say("黄老师", "三颗。跟着我的口令。");
  const r = await GAMES.pinch();
  if (!r.success) {
    addStat("suspicion", 35);
    addStat("poison", 20);
    await D.say("旁白", "他伸手过来“帮你”。那只手捏住的，不是番茄。");
    await D.say("黄老师", "不急。我们慢慢来。");
    return finishDay(prep === "wash" ? "e3" : "e2");
  }
  addStat("face", 8);
  if (prep === "dirty") addStat("poison", 8);
  await D.say("旁白", "三颗番茄都捏开了。案板上全是红的。");
  D.reaction("assets/reactions/huang-pinch-tomato.png", "黄老师 · 手捏番茄");
  await D.say("黄老师", "过关了。手上有东西。");
  await D.say("旁白", "他凑过来，在你额头亲了一口。说是奖励。");
  D.reaction("assets/reactions/huang-kiss-reward.png", "黄老师 · 奖励一个吻");

  phase("④ 晚饭 · 饭桌");
  await D.say("黄老师", "坐。今天这锅，你有一半。");
  await askRounds([
    {
      prompt: "第一口下去。问一句。",
      options: [
        { label: "这锅有名字吗", face: 4, lines: [["黄老师", "红手。"]] },
        { label: "您自己尝过吗", suspicion: 8, lines: [["黄老师", "厨子不先吃。"]] },
        {
          label: "左口袋里是什么",
          suspicion: 15,
          lines: [["黄老师", "吃饭。"], ["旁白", "他把口袋往身后挪了挪。"]]
        }
      ]
    },
    {
      prompt: "他给你添了一勺。",
      options: [
        { label: "谢谢师傅", face: 4, lines: [["黄老师", "多吃。"]] },
        { label: "太多了，我吃不下", suspicion: 12, lines: [["黄老师", "吃不下，就慢慢吃。"]] },
        { label: "我先敬您", face: 6, lines: [["黄老师", "嘴甜。"]] }
      ]
    },
    {
      prompt: "夜快深了。",
      options: [
        { label: "我帮您收拾", face: 5, lines: [["黄老师", "碗放着。"]] },
        { label: "明天能歇一天吗", suspicion: 10, lines: [["黄老师", "明天的菜，明天再说。"]] },
        { label: "您教我做下一道吧", face: 7, lines: [["黄老师", "不急。你先学会吃。"]] }
      ]
    }
  ]);
  unlockClue(day.clue);
  await D.say("黄老师", "有悟性。明天还来。");

  phase("⑤ 夜里 · 收场");
  await D.say("旁白", "你回房时，灶房还亮着。");
  await D.say("黄老师", "（低声）番茄要手捏……刀切的……是死的……");
  await D.say("旁白", "他一遍一遍地说，像在练习明天怎么夸自己。");
  await D.say("旁白", "你把门闩上。指缝里那点红，三天都没洗掉。");
  const night = await D.choice("门闩上了。灶房还有声音。", [
    { label: "出去看看", value: "go" },
    { label: "装作没听见", value: "ignore" },
    { label: "把耳朵贴在墙上", value: "listen" }
  ]);
  if (night === "go") {
    addStat("suspicion", 10);
    await D.say("旁白", "你走到灶房门口。声音停了。门缝里有一双鞋，鞋尖朝外。");
  } else if (night === "listen") {
    addStat("face", 3);
    await D.say("旁白", "你听见他在数：第一遍，第二遍……一直数到第七遍。");
  } else {
    addStat("poison", 3);
    await D.say("旁白", "你闭上眼睛。那声音一直响到天亮。");
  }
  return finishDay("e1");
}

/* ---------- DAY 2 ---------- */
async function runDay2(day) {
  phase("① 清晨 · 点菜");
  await D.say("旁白", "天没亮，灶房已经亮了。");
  await D.say("黄老师", "今天喝点养胃的。三杯米糊。");
  D.reaction("assets/reactions/huang-three-porridge.png", "黄老师 · 三杯米糊");
  await D.say("何管家", "快夸他。今天他心情好，只做三杯。");
  const greet = await D.choice("三杯还没端上来。", [
    { label: "先夸这香气", value: "praise" },
    { label: "问：为什么只做三杯", value: "ask" },
    { label: "先帮着摆碗", value: "bowl" }
  ]);
  if (greet === "praise") {
    addStat("face", 6);
    await D.say("黄老师", "鼻子还挺灵。");
  } else if (greet === "ask") {
    addStat("suspicion", 6);
    await D.say("何管家", "第四杯……他不喝。");
  } else {
    addStat("rep", 4);
    await D.say("何管家", "懂事。");
  }
  await D.say("旁白", "三杯摆上桌。他自己先端起一杯。");
  D.reaction("assets/reactions/huang-porridge.png", "黄老师 · 先尝一口");

  phase("② 上午 · 帮厨");
  await D.say("何管家", "记住，我只帮你一次。");
  await askRounds([
    {
      prompt: "何管家在擦杯子。问什么？",
      options: [
        { label: "您会帮我吗", clue: day.clue, lines: [["何管家", "只一次。用过之后，我就只帮自己了。"]] },
        { label: "黑胡椒那杯原本给谁", lines: [["何管家", "给最会捧场的人。"]] },
        { label: "您自己喝哪杯", lines: [["何管家", "我喝剩下的。"]] }
      ]
    },
    {
      prompt: "他在灶边哼歌。",
      options: [
        { label: "夸：这香气镇上没有", face: 6, lines: [["黄老师", "镇上？他们闻都没闻过。"]] },
        { label: "问：米糊里放了什么", suspicion: 4, lines: [["黄老师", "蜂蜜、炼乳、芝麻。还有一杯，你别碰。"]] },
        { label: "沉默地擦桌子", lines: [["旁白", "他把最后一杯推到你面前。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 三杯");
  await D.say("何管家", "看住黑胡椒那杯。");
  const r = await GAMES.shell();
  if (!r.right) {
    addStat("suspicion", 100);
    await D.say("旁白", "三只杯子同时停住。蒸汽里浮出一张不属于任何人的侧脸。");
    await D.say("旁白", "他喝下那杯。脸上的笑停了四秒，然后更温柔地给你添了一勺。");
    return finishDay("e2");
  }

  const how = await D.choice("黑胡椒那杯在你手里。何管家正看着你。", [
    { label: "给他使个眼色", value: "eyes" },
    { label: "说：何老师您嗓子不舒服，喝咸的养胃", value: "praise" },
    { label: "装作没看见，让他自己拿", value: "ignore" },
    { label: "自己一口喝掉，说一声“够劲”", value: "self" }
  ]);

  if (how === "self") {
    addStat("poison", 25);
    addStat("suspicion", -10);
    await D.say("旁白", "你先一步端起那杯，一口喝干。喉咙像被人点着了。");
    await D.say("黄老师", "……够劲。");
    await D.say("旁白", "他破天荒地笑了，笑到锅里的蒸汽都在抖。");
    return finishDay("e4");
  }
  if (how === "ignore") {
    addStat("rep", -20);
    unlockClue(day.clue);
    await D.say("旁白", "何管家端起那杯，一口下去。他当场演出了教科书级的表情。");
    await D.say("何管家", "……好。好。够味。");
    D.reaction("assets/reactions/he-bad-porridge.png", "何管家 · 这杯不对劲");
    await D.say("旁白", "你活下来了。但从那以后，他不再在你耳边说“快夸他”。");
    return finishDay("e3");
  }

  addStat("face", how === "praise" ? 10 : 7);
  addStat("rep", 6);
  state.flags.heUsed = true;
  unlockClue(day.clue);
  await D.say("何管家", "就这一次。下次你自求多福。");
  D.reaction("assets/reactions/he-stare.png", "何管家 · 盯着你");

  phase("④ 晚饭 · 饭桌");
  await D.say("黄老师", "今天谁最会说话？");
  await askRounds([
    {
      prompt: "他盯着你。",
      options: [
        { label: "何管家", face: 2, lines: [["黄老师", "他话多。"], ["旁白", "何管家的笑僵了一下。"]] },
        { label: "您", face: 8, lines: [["黄老师", "算你会说。"]] },
        { label: "这杯里是什么", suspicion: 10, lines: [["黄老师", "你喝的那杯，问它做什么。"]] }
      ]
    },
    {
      prompt: "何管家给你使眼色。",
      options: [
        { label: "我替您尝", suspicion: 6, lines: [["何管家", "你疯了？"]] },
        { label: "何管家嗓子不舒服", rep: 4, lines: [["何管家", "……对。我嗓子疼。"]] },
        { label: "装作没看见", rep: -4, lines: [["旁白", "何管家把脸转开了。"]] }
      ]
    },
    {
      prompt: "他忽然问：你怕我吗？",
      options: [
        { label: "怕您做菜太好吃", face: 8, lines: [["黄老师", "这话，我爱听。"]] },
        { label: "不怕", suspicion: 12, lines: [["黄老师", "不怕好。不怕的人，能多吃几碗。"]] },
        { label: "怕您不让我走", suspicion: 6, lines: [["旁白", "他看了你一会儿，笑了。"]] }
      ]
    }
  ]);
  unlockClue(day.clue);
  await D.say("何管家", "你活下来了。");
  D.reaction("assets/reactions/he-laugh.png", "何管家 · 笑你");

  phase("⑤ 夜里 · 收场");
  await D.say("旁白", "夜里，三只杯子在窗台上轻轻碰了一下。");
  await D.say("何管家", "（门外）只帮一次。记住了。");
  await D.say("旁白", "你数了数，窗外只有两只影子。");
  const night = await D.choice("窗台上的杯子又响了。", [
    { label: "开窗看看", value: "open" },
    { label: "数一数杯子", value: "count" },
    { label: "继续睡", value: "sleep" }
  ]);
  if (night === "open") {
    addStat("suspicion", 8);
    await D.say("旁白", "窗外只有风。三只杯子摆在窗台上，杯口都朝里。");
  } else if (night === "count") {
    addStat("face", 4);
    await D.say("旁白", "你数了三遍，都是三只。可你明明记得，晚饭时只收了两只。");
  } else {
    await D.say("旁白", "你把被子拉过头顶。那声音一直没停。");
  }
  return finishDay("e1");
}

/* ---------- DAY 3 ---------- */
async function runDay3(day) {
  phase("① 清晨 · 来客");
  await D.say("旁白", "晌午，红姐到了。她坐下的那一刻，全桌都安静了。");
  await D.say("黄老师", "两斤黄酒炖猪蹄，一滴水没放。你去拔毛。");
  await D.say("黄老师", "一根都不许漏。我看见了。");
  D.reaction("assets/reactions/huang-pork-trotter.png", "黄老师 · 两斤黄酒炖猪蹄");
  await D.say("红姐", "小同志，猪脚上的毛，比人身上的好拔。");
  const greet = await D.choice("两个人都看着你。", [
    { label: "先应红姐", value: "red", hint: "咖位最大的人先开口" },
    { label: "先应黄老师", value: "huang", hint: "他是庄主" },
    { label: "谁都不应，直接去拔毛", value: "none" }
  ]);
  if (greet === "red") {
    addStat("rep", 4);
    await D.say("红姐", "会看人。");
  } else if (greet === "huang") {
    addStat("face", 4);
    await D.say("黄老师", "去吧。");
  } else {
    addStat("suspicion", 8);
    await D.say("旁白", "两个人一起看着你走进厨房。");
  }

  phase("② 上午 · 备菜");
  await D.say("何管家", "红姐咖位大。她先动筷，你就能只喝汤。");
  await askRounds([
    {
      prompt: "问红姐什么？",
      options: [
        { label: "您常来桃花坞吗", lines: [["红姐", "第三次请我。前两次我没来。"]] },
        { label: "您酒量好吗", face: 4, lines: [["红姐", "两斤黄酒，漱口。"]] },
        { label: "您知道这猪脚怎么做吗", suspicion: 6, lines: [["红姐", "知道。所以我不吃第一口。"]] }
      ]
    },
    {
      prompt: "问何管家什么？",
      options: [
        { label: "后门几点开", clue: day.clue, lines: [["何管家", "四点。你别乱走。"]] },
        { label: "解酒茶在哪", lines: [["何管家", "我口袋里。先让我高兴。"]] },
        { label: "红姐真会醉吗", lines: [["何管家", "她醉不醉，看谁先敬。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 拔毛");
  const r = await GAMES.pork();
  if (r.missed >= 3) {
    addStat("suspicion", 20);
  } else {
    addStat("face", 5);
  }
  if (r.collapsed) {
    await D.say("旁白", "你醒来的时候，已经是第七天。窗外有人在喊你的名字。");
    return finishDay("e2");
  }
  if (!r.redDrunk) {
    addStat("suspicion", 15);
    await D.say("旁白", "红姐没醉。你自己的脸先红了。");
    await D.say("黄老师", "没事。多吃点。");
    return finishDay("e3");
  }

  unlockClue(day.clue);
  phase("④ 晚饭 · 藤椅");
  if (r.key) {
    addStat("face", 6);
    await D.say("旁白", "红姐醉倒在藤椅上。他亲自给她盖毯子、烧热水、守在旁边。");
    await D.say("旁白", "红姐睁开一只眼，把一把铜钥匙塞进你手心。");
  } else {
    await D.say("旁白", "红姐醉倒在藤椅上。他守在旁边，一夜没回房。");
    await D.say("旁白", "你有两个小时可以自由走动。");
  }
  await D.say("旁白", "他坐回桌边，给自己盛了一碗饭。");
  D.reaction("assets/reactions/huang-table-rice.png", "黄老师 · 坐在桌边吃饭");
  await askRounds([
    {
      prompt: "红姐闭着眼。",
      options: [
        { label: "红姐，您真睡着了？", face: 3, lines: [["红姐", "……别吵。"]] },
        { label: "黄老师，您去歇会儿", lines: [["黄老师", "她值得我守。"]] },
        { label: "我去倒杯水", lines: [["旁白", "厨房里只剩灶火的声响。"]] }
      ]
    },
    {
      prompt: "问黄老师：您为什么对她这么好？",
      options: [
        { label: "她咖位大", suspicion: 8, lines: [["黄老师", "你不懂。"]] },
        { label: "她像您什么人", lines: [["黄老师", "像第一个夸我的人。"]] },
        { label: "我也可以夸您", face: 8, lines: [["黄老师", "那你夸一句听听。"]] }
      ]
    },
    {
      prompt: "两个小时快过去了。",
      options: [
        { label: "我去后门看看", suspicion: 8, lines: [["旁白", "后门的锁，是新的。"]] },
        { label: "我陪您守夜", face: 8, lines: [["黄老师", "坐着吧。"]] },
        { label: "我回房睡了", rep: -5, lines: [["旁白", "你走的时候，他一直没有回头。"]] }
      ]
    }
  ]);

  phase("⑤ 夜里 · 收场");
  await D.say("旁白", "红姐睡到半夜，忽然坐起来，问了一句：“几点了？”");
  await D.say("黄老师", "四点。还早。");
  await D.say("旁白", "后门的锁，在黑暗里响了一声。");
  await D.say("旁白", "厨房后门，每天下午四点是开着的。");
  const night = await D.choice("后门的锁又响了一声。", [
    { label: "去看后门", value: "go" },
    { label: "叫醒红姐", value: "red" },
    { label: "锁好房门", value: "lock" }
  ]);
  if (night === "go") {
    addStat("suspicion", 10);
    await D.say("旁白", "你走到后门。锁是新的。门缝底下，有一小片湿泥。");
  } else if (night === "red") {
    addStat("rep", 4);
    await D.say("旁白", "红姐翻了个身，说：别管。然后继续睡。");
  } else {
    await D.say("旁白", "你把房门反锁。锁舌很凉。");
  }
  if (r.key) {
    return finishDay("e4");
  }
  return finishDay("e1");
}

/* ---------- DAY 4 ---------- */
async function runDay4(day) {
  phase("① 清晨 · 来客");
  await D.say("旁白", "宋阿姨提着一篮豆角来。豆角还带着露水。");
  await D.say("宋阿姨", "今天的豆角，我地里摘的。");
  D.reaction("assets/reactions/huang-pick-beans.png", "黄老师 · 地里摘豆角");
  await D.say("黄老师", "炖。炖到软。");
  const greet = await D.choice("篮子递到你面前。", [
    { label: "先接宋阿姨的篮子", value: "song", hint: "给她留个好印象" },
    { label: "先应黄老师", value: "huang" },
    { label: "先去看火", value: "fire" }
  ]);
  if (greet === "song") {
    addStat("rep", 4);
    await D.say("宋阿姨", "这孩子，手稳。");
  } else if (greet === "huang") {
    addStat("face", 4);
    await D.say("黄老师", "豆角别掐太短。");
  } else {
    await D.say("旁白", "灶上的锅已经咕嘟了一个上午。");
  }

  phase("② 上午 · 看火");
  await D.say("黄老师", "豆角要炖透。急不得。");
  await askRounds([
    {
      prompt: "问宋阿姨什么？",
      options: [
        { label: "这豆角炖多久了", lines: [["宋阿姨", "从晌午到现在。"]] },
        { label: "您吃他做的菜吗", suspicion: 4, lines: [["宋阿姨", "吃。不吃不行。"]] },
        { label: "您晚上住哪", lines: [["宋阿姨", "走廊尽头。"]] }
      ]
    },
    {
      prompt: "问黄老师什么？",
      options: [
        { label: "豆角为什么不关火", lines: [["黄老师", "再等等。"]] },
        { label: "您半夜也看火吗", clue: day.clue, lines: [["黄老师", "灶台离不开人。"]] },
        { label: "我帮您尝咸淡", face: 5, lines: [["黄老师", "用嘴尝。别用筷子。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 火候");
  const fire = await GAMES.fire();
  if (fire.cooked) {
    addStat("face", 10);
    await D.say("黄老师", "再炖一会儿。今天有耐心。");
  } else {
    addStat("suspicion", 15);
    await D.say("黄老师", "火候不够。将就吃吧。");
  }

  phase("④ 晚饭 · 豆角");
  await D.say("旁白", "他自己先夹了一根，嚼了两下，点了点头：这样才入味。");
  D.reaction("assets/reactions/huang-bean.png", "黄老师 · 吃豆角");
  await D.say("旁白", "他嚼得很慢。喉结动了一下，还是把剩下半根咽了下去。");
  D.reaction("assets/reactions/huang-bean-unwell.png", "黄老师 · 忍着");
  const tasteOptions = [
    { label: "尝一口", value: "eat" },
    { label: "端到嘴边，假装尝", value: "fake" },
    { label: "直接吞下去", value: "swallow" }
  ];
  if (!fire.cooked) {
    tasteOptions.unshift({
      label: "抢在他前面，把那根生的挑出来",
      value: "pick",
      hint: "只有一次机会"
    });
  }
  const taste = await D.choice("他夹起一根豆角，递到你嘴边：来，先尝尝咸淡。", tasteOptions);

  if (taste === "pick") {
    addStat("face", 5);
    await D.say("旁白", "你把那根还硬挺发青的豆角，从锅边挑进了袖子。");
    const bury = await D.choice("袖子里的豆角还是生的。", [
      { label: "埋进院角", value: "bury" },
      { label: "丢进灶膛烧了", value: "burn" }
    ]);
    if (bury === "bury") {
      await D.say("旁白", "第二天早上，院角冒出一小片新芽。没有人注意到。");
      return finishDay("e4");
    }
    addStat("suspicion", 5);
  } else if (taste === "swallow") {
    addStat("poison", 30);
    addStat("face", 10);
    await D.say("旁白", "你直接吞了。那根豆角在胃里，像一根没熄的火柴。");
  } else if (taste === "eat") {
    addStat("poison", 15);
    addStat("face", 4);
    await D.say("旁白", "他别开脸，去收拾灶台，始终没看你。");
    D.reaction("assets/reactions/huang-guilty.png", "黄老师 · 不敢看你");
  } else {
    addStat("suspicion", 18);
    await D.say("旁白", "你只是碰了碰嘴唇。他看了你一眼，什么都没说。");
    D.reaction("assets/reactions/huang-raise-hand.png", "黄老师 · 你糊弄他");
  }

  await askRounds([
    {
      prompt: "宋阿姨放下碗。",
      options: [
        { label: "宋阿姨，您脸色不太好", lines: [["宋阿姨", "豆角没熟。"]] },
        { label: "黄老师，您也吃一口", suspicion: 8, lines: [["黄老师", "你先。"]] },
        { label: "我给大家添饭", rep: 5, lines: [["宋阿姨", "谢谢。"]] }
      ]
    },
    {
      prompt: "宋阿姨问你：你信这锅豆角吗？",
      options: [
        { label: "信", face: 4, lines: [["宋阿姨", "信就好。"]] },
        { label: "我只信火候", face: 5, lines: [["黄老师", "说得对。"]] },
        { label: "不信", suspicion: 10, lines: [["旁白", "两个人都放下了筷子。"]] }
      ]
    },
    {
      prompt: "灯开始闪。",
      options: [
        { label: "我去看看电闸", lines: [["旁白", "电闸在走廊尽头。你看见一只打翻的碗。"]] },
        { label: "我扶宋阿姨回房", rep: 6, lines: [["宋阿姨", "你是个好人。"]] },
        { label: "我回房", rep: -8, lines: [["旁白", "走廊里的灯，一盏一盏灭。"]] }
      ]
    }
  ]);
  unlockClue(day.clue);
  if (!fire.cooked) {
    await D.say("旁白", "灯闪了一下。灶台边那个背影，比刚才高了一截。");
    D.reaction("assets/reactions/huang-mutant.png", "黄老师 · 不太对劲");
  }
  await D.say("旁白", "散席后，黄老师一个人蹲到菜地边，吐了很久。");
  D.reaction("assets/reactions/huang-vomit-alone.png", "黄老师 · 一个人吐");
  await D.say("旁白", "回到屋里，宋阿姨也捂住嘴。两个人并排坐在灯下，谁也不看谁。");
  D.reaction("assets/reactions/huang-song-vomit.png", "黄老师 & 宋老师 · 一起吐");

  phase("⑤ 夜里 · 找药");
  const night = await D.choice("半夜，呕吐声又响起来。灯一盏一盏灭。", [
    { label: "出去找医疗包", value: "search" },
    { label: "关上门，回床上", value: "sleep" }
  ]);
  if (night === "sleep") {
    addStat("rep", -30);
    await D.say("旁白", "你把被子蒙过头。宋阿姨在走廊吐到天亮。第二天，没有一个人看你。");
    return finishDay("e3");
  }
  const found = await GAMES.darkSearch();
  if (found.found) {
    addStat("face", 8);
    addStat("poison", -25);
    await D.say("旁白", "你把医疗包塞给他。他吞下药，靠在门框上，看了你很久。");
    await D.say("黄老师", "……你是个过日子的人。");
    return finishDay("e1");
  }
  await D.say("旁白", "最后一盏灯灭了。黑暗里，呕吐声离你越来越近。");
  return finishDay("e2");
}

/* ---------- DAY 5 ---------- */
async function runDay5(day) {
  phase("① 清晨 · 点菜");
  await D.say("旁白", "两个帮工把一摞焦黑的饼端上桌。");
  await D.say("黄老师", "面你擀厚了。这一锅，你负责。");
  await D.say("何管家", "快说焦香，快说焦香。");
  const greet = await D.choice("一桌人都在等你开口。", [
    { label: "先认错", value: "sorry" },
    { label: "先说焦香", value: "praise" },
    { label: "先问帮工", value: "ask" }
  ]);
  if (greet === "sorry") {
    addStat("face", 4);
    await D.say("黄老师", "认错就好。");
  } else if (greet === "praise") {
    addStat("face", 6);
    await D.say("黄老师", "还是你懂吃。");
  } else {
    addStat("rep", 4);
    await D.say("帮工", "火太大了。他不让说。");
  }

  phase("② 上午 · 擀面");
  await D.say("黄老师", "越薄越好。别偷懒。");
  await askRounds([
    {
      prompt: "问帮工什么？",
      options: [
        { label: "饼怎么焦的", lines: [["帮工", "火太大。他不让说。"]] },
        { label: "村口那条柴犬是谁的", clue: day.clue, lines: [["帮工", "没主。谁给吃的，它替谁办事。"]] },
        { label: "你们常吃焦的吗", lines: [["帮工", "常吃。吃完就不饿了。"]] }
      ]
    },
    {
      prompt: "问黄老师什么？",
      options: [
        { label: "这饼还能救吗", lines: [["黄老师", "泡汤。"]] },
        { label: "您先尝一块", suspicion: 8, lines: [["黄老师", "你们先。"]] },
        { label: "我手艺不到家", face: 5, lines: [["黄老师", "知道就好。"]] }
      ]
    },
    {
      prompt: "帮工压低声音。",
      options: [
        { label: "问：你们怕他吗", lines: [["帮工", "怕。怕他不让吃饭。"]] },
        { label: "问：村口那条狗今晚会来吗", face: 4, lines: [["帮工", "会。它闻着味儿来。"]] },
        { label: "问：明天还做饼吗", lines: [["帮工", "他说了算。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 擀面下锅");
  await D.say("黄老师", "面给你。擀薄，下锅。");
  D.reaction("assets/reactions/huang-flour-flatbread.png", "黄老师 · 给你面粉做饼");
  const r = await GAMES.pancake();
  addStat("poison", r.self * 14);

  phase("④ 晚饭 · 焦饼");
  await D.say("黄老师", "说说，这饼什么味？");
  await askRounds([
    {
      prompt: "他等你评价。",
      options: [
        { label: "焦香", face: 8, lines: [["黄老师", "对。焦香。"]] },
        { label: "糊了", suspicion: 20, lines: [["旁白", "他把筷子放下了。"]] },
        { label: "像锅巴", face: 3, lines: [["黄老师", "锅巴也是门手艺。"]] }
      ]
    },
    {
      prompt: "帮工看着你。",
      options: [
        { label: "分给他们", rep: 5, lines: [["帮工", "……谢谢。"]] },
        { label: "自己再吃一块", poison: 8, lines: [["旁白", "焦苦在舌根散开。"]] },
        { label: "推给何管家", rep: -5, lines: [["何管家", "我胃小。"]] }
      ]
    },
    {
      prompt: "他忽然说：明天还做饼。",
      options: [
        { label: "我帮您擀", face: 5, lines: [["黄老师", "早点起。"]] },
        { label: "换一道吧", suspicion: 12, lines: [["黄老师", "你点菜？"]] },
        { label: "我明天想歇", suspicion: 8, lines: [["黄老师", "歇着也得吃饭。"]] }
      ]
    }
  ]);

  if (r.soup && r.self <= 2 && r.workers <= 4) {
    addStat("face", 10);
    await D.say("旁白", "你把一块焦饼按进汤里。他舀了一勺，愣住。");
    await D.say("黄老师", "这……这是我想过，但没做出来的东西。");
    return finishDay("e4");
  }
  if (r.self >= 3) {
    addStat("poison", 25);
    await D.say("旁白", "你吃了三块。焦苦从胃里翻上来。");
    await D.say("黄老师", "爱吃就多吃点。锅里还有。");
    D.reaction("assets/reactions/huang-laugh.png", "黄老师 · 笑到停不下来");
    return finishDay("e2");
  }
  if (r.self === 0) {
    addStat("face", -50);
    addStat("suspicion", 40);
    await D.say("旁白", "你一块都没吃。他脸上的笑没有变，只是把整盘推到了你面前。");
    return finishDay("e2");
  }
  if (r.workers >= 5) {
    addStat("rep", -30);
    await D.say("旁白", "你把饼全推给了帮工。他们不敢不吃。");
    await D.say("旁白", "第二天，厨房里少了两个人。他们再没出现。");
    return finishDay("e3");
  }

  addStat("face", 8);
  addStat("rep", 5);
  addItem("cake");
  unlockClue(day.clue);
  await D.say("旁白", "你自己吃了一块，剩下的分得刚好。他夸你懂分配。");

  phase("⑤ 夜里 · 收场");
  await D.say("旁白", "回房路上，那条柴犬一直跟到门口。");
  await D.say("旁白", "你把半块焦饼放在门槛上。它没吃，只是看着你。");
  await D.say("旁白", "远处，黄老师还在灶房里刷锅。水声一直没停。");
  const night = await D.choice("狗还在门口。", [
    { label: "再给它半块饼", value: "feed" },
    { label: "关门", value: "close" },
    { label: "跟它走", value: "follow" }
  ]);
  if (night === "feed") {
    addStat("face", 4);
    await D.say("旁白", "它低头吃了。吃完没有走，只是把下巴搁在门槛上。");
  } else if (night === "follow") {
    addStat("suspicion", 8);
    await D.say("旁白", "它带你走到村口，停下。路的尽头，没有灯。");
  } else {
    await D.say("旁白", "你关上门。门外没有爪子的声音。");
  }
  return finishDay("e1");
}

/* ---------- DAY 6 ---------- */
async function runDay6(day) {
  phase("① 清晨 · 点菜");
  await D.say("旁白", "他从中午开始洗面。水换了一盆又一盆。");
  await D.say("黄老师", "凉皮要手洗。洗到水清为止。");
  const greet = await D.choice("面团在盆里，越洗越散。", [
    { label: "一起洗", value: "join" },
    { label: "问为什么不用机器", value: "ask" },
    { label: "先去烧水", value: "water" }
  ]);
  if (greet === "join") {
    addStat("face", 4);
    await D.say("黄老师", "手要轻。");
  } else if (greet === "ask") {
    addStat("suspicion", 6);
    await D.say("黄老师", "机器洗的不干净。");
  } else {
    await D.say("旁白", "水烧开了，面还是散的。");
  }

  phase("② 上午 · 搭话");
  await askRounds([
    {
      prompt: "问他什么？",
      options: [
        {
          label: "您在镇上掌过勺？",
          clue: day.clue,
          lines: [
            ["黄老师", "谁说的？"],
            ["何管家", "他在镇上被人笑过一次。"]
          ]
        },
        { label: "这面要洗多久", lines: [["黄老师", "洗到水清。"]] },
        { label: "您累不累", face: 3, lines: [["黄老师", "不累。"]] }
      ]
    },
    {
      prompt: "水又浑了。",
      options: [
        { label: "我帮您换水", face: 5, lines: [["黄老师", "嗯。"]] },
        { label: "机器洗得更快", suspicion: 12, lines: [["黄老师", "你嫌慢？"]] },
        { label: "这面洗散了", suspicion: 8, lines: [["黄老师", "散了也是面。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 洗面");
  await GAMES.wash();
  await D.say("旁白", "天黑了。案板上那张面皮厚得不自然，刀切下去纹丝不动。");

  const lines = [
    { label: "① 这厚度才有嚼劲，您这手艺别人做不出来", value: 0 },
    { label: "② 您先尝尝，是不是我拌的酱不对", value: 1 },
    { label: "③ 把盘子推到他面前，自己退半步", value: 2 }
  ];
  let step = 0;
  while (step < 3) {
    const shown = [...lines].sort(() => Math.random() - 0.5);
    const v = await D.choice("该说哪一句？（按 ① → ② → ③ 的顺序）", shown);
    if (v !== step) {
      addStat("suspicion", 25);
      await D.say("旁白", "话说岔了。他抬眼看你，手里的筷子停在半空。");
      continue;
    }
    step += 1;
    if (step === 1) await D.say("黄老师", "……那倒是。别人做不出来。");
    if (step === 2) await D.say("黄老师", "酱？我尝尝。");
    if (step === 3) await D.say("旁白", "盘子推到他面前。他低下头，咬了一口。");
  }

  await D.say("旁白", "他咬不动。空气凝固了三秒。");
  D.reaction("assets/reactions/huang-bite-liangpi.png", "黄老师 · 自己也咬不动");
  await D.wait(900);
  const react = await D.choice("全桌都在看你。", [
    { label: "接着说：这叫劲道，别人做不出来", value: "praise" },
    { label: "小声说：确实有点厚", value: "truth" },
    { label: "替他吃掉", value: "eat" },
    { label: "把凉皮切成细条，说这是宽面", value: "wide" }
  ]);
  D.reaction("assets/reactions/huang-hold-laugh.png", "黄老师 · 憋着笑");

  if (react === "truth") {
    addStat("suspicion", 40);
    await D.say("黄老师", "……厚？");
    await D.say("旁白", "他把盘子收走，从此不再让你进厨房。");
    return finishDay("e3");
  }
  if (react === "eat") {
    addStat("poison", 45);
    await D.say("旁白", "你替他吞下那块凉皮。它卡在喉咙里，像一块没有出口的砖。");
    return finishDay("e2");
  }

  phase("④ 晚饭 · 凉皮");
  await askRounds([
    {
      prompt: "他问：你是不是觉得我老了？",
      options: [
        { label: "您手艺没老", face: 8, lines: [["黄老师", "算你会说。"]] },
        { label: "有一点", suspicion: 20, lines: [["旁白", "他慢慢放下了筷子。"]] },
        { label: "我什么都没觉得", suspicion: 6, lines: [["黄老师", "没觉得，就是觉得。"]] }
      ]
    },
    {
      prompt: "他问：明天想吃什么？",
      options: [
        { label: "您做什么我吃什么", face: 6, lines: [["黄老师", "好。"]] },
        { label: "清淡点", suspicion: 6, lines: [["黄老师", "清淡？"]] },
        { label: "我自己做", suspicion: 8, lines: [["黄老师", "厨房是我的。"]] }
      ]
    }
  ]);
  unlockClue(day.clue);

  if (react === "wide") {
    addStat("face", 12);
    await D.say("旁白", "你把凉皮切成细条，撒上葱花，说这是宽面。");
    await D.say("旁白", "全桌都吃完了，他自己也吃了两筷。");

    phase("⑤ 夜里 · 收场");
    await D.say("旁白", "收桌时，他把那盘“宽面”的汤底也喝完了。");
    await D.say("旁白", "你听见他在厨房里练：这叫劲道。别人做不出来。");
    return finishDay("e4");
  }
  addStat("face", 10);
  await D.say("黄老师", "对。这叫劲道。");
  await D.say("旁白", "全桌都松了口气。没有人再动第二筷。");

  phase("⑤ 夜里 · 收场");
  await D.say("旁白", "你路过院子，听见他在黑暗里练一句话。");
  await D.say("黄老师", "（低声）这叫劲道。别人做不出来。");
  await D.say("旁白", "他练了七遍。第八遍，声音已经像别人。");
  const night = await D.choice("他在院子里练话。", [
    { label: "推门出去", value: "out" },
    { label: "在门后听完", value: "listen" },
    { label: "回床上", value: "bed" }
  ]);
  if (night === "out") {
    addStat("suspicion", 10);
    await D.say("旁白", "你推门出去。院子里没有人，只有一张面皮晾在绳上。");
  } else if (night === "listen") {
    addStat("face", 3);
    await D.say("旁白", "你听完第七遍。第八遍，他换了一个人的声音。");
  } else {
    await D.say("旁白", "你回到床上。那声音隔着墙，一直到天亮。");
  }
  return finishDay("e1");
}

/* ---------- DAY 7 ---------- */
async function runDay7(day) {
  phase("① 清晨 · 点菜");
  await D.say("旁白", "天刚亮，拖拉机钥匙丢到你脚边。");
  await D.say("黄老师", "日落前，把那块地耕完。");
  await D.say("黄老师", "不难。这车认人。");
  await D.say("村民", "这车认人？它只认他徒弟。");
  const greet = await D.choice("全村人都在看。", [
    { label: "直接上车", value: "drive" },
    { label: "先问村民", value: "ask" },
    { label: "说自己不会开", value: "honest" }
  ]);
  if (greet === "drive") {
    addStat("face", 4);
    await D.say("旁白", "你踩上踏板，车抖了一下。");
  } else if (greet === "ask") {
    addStat("rep", 4);
    await D.say("村民", "别压田埂。压了要赔。");
  } else {
    addStat("suspicion", 8);
    await D.say("黄老师", "不会就学。");
  }

  phase("② 上午 · 下地");
  await askRounds([
    {
      prompt: "问村民什么？",
      options: [
        { label: "这车好开吗", lines: [["村民", "认人。"]] },
        { label: "师傅自己开过吗", clue: day.clue, lines: [["村民", "没见他开过。"]] },
        { label: "耕不完会怎样", lines: [["村民", "地不会跑。人会。"]] }
      ]
    },
    {
      prompt: "问黄老师什么？",
      options: [
        { label: "您教我先踩哪只脚", face: 6, lines: [["黄老师", "左脚。别慌。"]] },
        { label: "您坐旁边看着我", suspicion: 6, lines: [["黄老师", "我不坐。"]] },
        { label: "我要是耕不完呢", suspicion: 10, lines: [["黄老师", "那就留到明天。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 耕地");
  const r = await GAMES.drive();
  if (!r.success) {
    addStat("suspicion", 30);
    addStat("rep", -20);
    await D.say("旁白", "拖拉机斜卡在田埂上。村民远远看着，有人笑出了声。");
    await D.say("黄老师", "……先回去。");
    return finishDay("e2");
  }

  addStat("face", 12);
  addStat("rep", 10);
  await D.say("旁白", "日落前，地耕完了。村民围过来夸你。");
  await D.say("黄老师", "让我试试。");
  await D.say("旁白", "他一上车就熄了火，卡在坡上，车还在往下滑。全村人憋着笑。");
  D.reaction("assets/reactions/huang-tractor-awkward.png", "黄老师 · 卡在坡上");
  D.caption("车在往下滑");

  const saved = await quickAction("跳上车，把他接下来", 2600);
  if (saved) {
    state.flags.savedHuang = true;
    addStat("face", 15);
    unlockClue(day.clue);
    await D.say("旁白", "你跳上车，踩住刹车，把他从坡上接下来。");
    await D.say("黄老师", "……这车，你比我熟。");

    phase("④ 晚饭 · 田埂");
    await askRounds([
      {
        prompt: "他蹲在田埂上，不说话。",
        options: [
          { label: "您只是不常开", face: 8, lines: [["黄老师", "嗯。"]] },
          { label: "全村人都看见了", suspicion: 12, lines: [["黄老师", "你也看见了？"]] },
          { label: "我陪您再练一圈", face: 6, lines: [["黄老师", "改天。"]] }
        ]
      },
      {
        prompt: "他问：这车以后归谁开？",
        options: [
          { label: "归您", face: 6, lines: [["黄老师", "算你懂事。"]] },
          { label: "归我", suspicion: 10, lines: [["黄老师", "你倒是敢想。"]] },
          { label: "谁有空谁开", lines: [["黄老师", "那就谁有空谁开。"]] }
        ]
      }
    ]);
    phase("⑤ 夜里 · 收场");
    await D.say("旁白", "夜里，拖拉机停在院里，熄了火。");
    await D.say("旁白", "他站在车旁边，很久都没有说话。");
    return finishDay("e4");
  }

  const reply = await D.choice("全村人憋着笑。你必须立刻说点什么。", [
    { label: "这车认人，只认师傅教出来的", value: "a" },
    { label: "是这块地太软，不是车的问题", value: "b" },
    { label: "沉默", value: "c" }
  ]);
  if (reply === "a") {
    addStat("face", 10);
    unlockClue(day.clue);
    await D.say("黄老师", "听见没有？这车认人。");
    await D.say("旁白", "村民跟着笑，笑的是车，不是他。");

    phase("④ 晚饭 · 院子");
    await D.say("旁白", "晚饭摆在院子里。全村人端着碗，谁也没先动筷。");
    await askRounds([
      {
        prompt: "村民问你：这车你到底会不会开？",
        options: [
          { label: "会一点", face: 4, lines: [["村民", "一点也是会。"]] },
          { label: "比他强", suspicion: 10, lines: [["旁白", "桌上安静了一瞬。"]] },
          { label: "我只会踩刹车", face: 6, lines: [["村民", "会刹车就够了。"]] }
        ]
      },
      {
        prompt: "他给自己倒了一杯。",
        options: [
          { label: "我敬您", face: 6, lines: [["黄老师", "嗯。"]] },
          { label: "您少喝点", suspicion: 8, lines: [["黄老师", "今天高兴。"]] },
          { label: "我帮您添饭", face: 4, lines: [["黄老师", "不用。"]] }
        ]
      }
    ]);

    phase("⑤ 夜里 · 收场");
    await D.say("旁白", "半夜，拖拉机在院里自己响了一声。");
    await D.say("旁白", "全村没有一盏灯亮。");
    await D.say("旁白", "你想起他白天说的那句话：这车认人。");
    const night = await D.choice("拖拉机响了一声。", [
      { label: "出去看看", value: "go" },
      { label: "叫醒村民", value: "wake" },
      { label: "蒙头睡", value: "sleep" }
    ]);
    if (night === "go") {
      addStat("suspicion", 10);
      await D.say("旁白", "你走到院里。拖拉机的座位还是热的。");
    } else if (night === "wake") {
      addStat("rep", 4);
      await D.say("旁白", "村民隔着窗说：别管，它认人。");
    } else {
      await D.say("旁白", "你把被子蒙过头顶。那声响没有再出现。");
    }
    return finishDay("e1");
  }
  if (reply === "b") {
    await D.say("黄老师", "对，地太软。");
    await D.say("旁白", "他顺着台阶下，然后拍板：那以后这块地，就归你开。");

    phase("④ 晚饭 · 院子");
    await D.say("旁白", "晚饭时，村民轮流来敬你。他坐在主位，一直没说话。");
    await askRounds([
      {
        prompt: "村民问你：地以后归你种了？",
        options: [
          { label: "归大家", face: 6, lines: [["村民", "会说话。"]] },
          { label: "归我", suspicion: 8, lines: [["旁白", "他放下了酒杯。"]] },
          { label: "听师傅的", face: 4, lines: [["黄老师", "嗯。"]] }
        ]
      }
    ]);

    phase("⑤ 夜里 · 收场");
    await D.say("旁白", "夜里，拖拉机停在院里。钥匙在你兜里。");
    return finishDay("e3");
  }
  addStat("suspicion", 40);
  await D.say("旁白", "你没有说话。村民的笑声大了起来，他的脸一点点沉下去。");
  return finishDay("e2");
}

/* ---------- DAY 8 ---------- */
async function runDay8(day) {
  phase("① 清晨 · 点菜");
  await D.say("旁白", "他从卫生间出来，手在围裙上随便蹭了两下。");
  await D.say("黄老师", "今天吃手搓的葱油拌面。");
  if (state.flags.handWashed) {
    await D.say("黄老师", "你今天倒讲究。洗手洗那么久。");
  }

  phase("② 上午 · 八秒");
  await D.say("旁白", "他正往案板走。你只有八秒。");
  const w = await GAMES.window8();
  if (w.choice === "accuse") {
    addStat("suspicion", 55);
    await D.say("旁白", "你说：师傅，您手上有面粉。");
    await D.say("黄老师", "……哦。");
    await D.say("旁白", "他把你请出厨房，但没有把你赶出庄园。");
    return finishDay("e3");
  }
  if (w.choice === "towel" || w.choice === "water") {
    addStat("face", 5);
    state.flags.handTended = true;
    await D.say("旁白", "他愣了一下，接过毛巾，慢慢擦干了手。");
  } else {
    addStat("poison", 10);
    await D.say("旁白", "你什么都没做。他回到案板前，继续搓面。");
  }

  phase("③ 午后 · 搓面");
  await D.say("旁白", "他把面拉得又长又细，案板上全是面粉。");
  D.reaction("assets/reactions/huang-pull-noodles.png", "黄老师 · 擀面拉面");
  await D.say("黄老师", "你刚在走廊站着做什么？");
  await askRounds([
    {
      prompt: "他盯着你。",
      options: [
        { label: "想帮您打水", face: 5, lines: [["黄老师", "不用。"]] },
        { label: "看看您洗手了没", suspicion: 15, lines: [["旁白", "他搓面的手停了。"]] },
        { label: "什么都没做", suspicion: 6, lines: [["黄老师", "那就继续站着。"]] }
      ]
    },
    {
      prompt: "他伸出三根手指去蘸水。",
      options: [
        {
          label: "您洗手只洗三根手指？",
          clue: day.clue,
          lines: [
            ["黄老师", "三根够用了。"],
            ["旁白", "另外两根手指上，是洗不掉的暗色。"]
          ]
        },
        { label: "您这习惯很多年了吧", lines: [["黄老师", "一辈子。"]] },
        { label: "我帮您再洗洗", face: 5, lines: [["黄老师", "不用。"]] }
      ]
    }
  ]);

  const oil = await GAMES.oil();
  if (oil.zone === "good") {
    addStat("face", 8);
    await D.say("黄老师", "你懂。香油不能盖住葱。");
  } else if (oil.zone === "over") {
    addStat("poison", 18);
    await D.say("旁白", "油倒多了。那碗面在灯下反光，油面上浮着一层散不开的膜。");
  } else if (oil.zone === "low") {
    addStat("suspicion", 8);
    await D.say("旁白", "你叫停得太早。他又补了半勺。");
  }
  await D.say("旁白", "他提着面，在油瓶边抖了两下。");
  D.reaction("assets/reactions/huang-hand-oil-noodles.png", "黄老师 · 手工油面");

  phase("④ 晚饭 · 面");
  await D.say("旁白", "他给你盛了一大碗。面粗细不一，泡在油里。");
  await askRounds([
    {
      prompt: "整碗面泡在油里。",
      options: [
        { label: "香", face: 5, lines: [["黄老师", "香油管够。"]] },
        { label: "油太多了", suspicion: 10, lines: [["黄老师", "油多才不坨。"]] },
        { label: "我吃一半，留一半当宵夜", face: 6, lines: [["黄老师", "会过日子。"]] }
      ]
    },
    {
      prompt: "他问：你嫌不嫌我脏？",
      options: [
        { label: "您是师傅", face: 4, lines: [["黄老师", "师傅也是人。"]] },
        { label: "不嫌", face: 3, lines: [["黄老师", "嘴上不嫌。"]] },
        { label: "有一点", suspicion: 20, lines: [["旁白", "他把碗往自己面前挪了挪。"]] }
      ]
    },
    {
      prompt: "他说：明天吃鱼。",
      options: [
        { label: "我给您打下手", face: 5, lines: [["黄老师", "早点来。"]] },
        { label: "明天我想走", suspicion: 10, lines: [["黄老师", "鱼还没吃。"]] },
        { label: "鱼新鲜吗", lines: [["黄老师", "活的。"]] }
      ]
    }
  ]);
  unlockClue(day.clue);

  const eat = await D.choice("他坐在对面看着你。", [
    { label: "吃一半，剩下的说留着当宵夜", value: "half" },
    { label: "把整碗吃完", value: "all" },
    { label: "放下筷子，说吃不下", value: "none" }
  ]);
  if (eat === "all") {
    addStat("poison", 40);
    await D.say("旁白", "你把整碗吃完了。夜里油在胃里翻，你听见自己的心跳像水滴。");
    return finishDay("e2");
  }
  if (eat === "none") {
    addStat("suspicion", 40);
    addStat("face", -20);
    await D.say("旁白", "你放下了筷子。他看了你一会儿，把碗端走了。");
    return finishDay("e3");
  }

  const after = await D.choice("你把筷子放下。", [
    { label: "说：剩下的留着当宵夜", value: "left" },
    { label: "陪他再搓一盘面", value: "mate" }
  ]);
  if (after === "mate") {
    addStat("face", 10);
    await D.say("旁白", "你卷起袖子，陪他一起搓面。搓完你们俩的手都是油。");
    await D.say("黄老师", "你是懂生活的。");

    phase("⑤ 夜里 · 收场");
    await D.say("旁白", "你把剩下的面端回房。油在碗里结了一层白。");
    await D.say("旁白", "隔壁的搓面声，又响了起来。");
    return finishDay("e4");
  }
  addStat("face", 6);
  await D.say("旁白", "你吃了半碗，说剩下的留着当宵夜。他满意地点头。");

  phase("⑤ 夜里 · 收场");
  await D.say("旁白", "你洗了很久的手。油味还在。");
  await D.say("旁白", "隔壁传来他搓面的声音，一下，一下，像在数什么。");
  await D.say("旁白", "数到第八下，停了。");
  const night = await D.choice("搓面声停了。", [
    { label: "去看看", value: "go" },
    { label: "数到八", value: "count" },
    { label: "睡觉", value: "sleep" }
  ]);
  if (night === "go") {
    addStat("suspicion", 10);
    await D.say("旁白", "你走到厨房门口。案板上摆着八根面条，一样长。");
  } else if (night === "count") {
    addStat("face", 4);
    await D.say("旁白", "你在心里数到八。第九下没有来。");
  } else {
    await D.say("旁白", "你闭上眼睛。油味从门缝里渗进来。");
  }
  return finishDay("e1");
}

/* ---------- DAY 9 ---------- */
async function runDay9(day) {
  phase("① 清晨 · 点菜");
  await D.say("旁白", "正午四十度。竹林里没有风，蝉声像一层铁皮罩在头顶。");
  await D.say("黄老师", "砍二十根。回来给你煮绿豆汤。");
  const greet = await D.choice("他把柴刀递过来。", [
    { label: "直接去竹林", value: "go" },
    { label: "问能不能带水", value: "water" },
    { label: "问砍哪片", value: "ask" }
  ]);
  if (greet === "go") {
    addStat("face", 3);
    await D.say("旁白", "刀柄上全是别人的汗。");
  } else if (greet === "water") {
    addStat("suspicion", 6);
    await D.say("黄老师", "竹林里有露水。");
  } else {
    await D.say("黄老师", "最里面那片。别砍新竹。");
  }

  phase("② 上午 · 竹林");
  await askRounds([
    {
      prompt: "问他什么？",
      options: [
        { label: "为什么砍二十根", lines: [["黄老师", "少一根，汤就少一味。"]] },
        { label: "您自己喝绿豆汤吗", clue: day.clue, lines: [["黄老师", "我不用吃。"]] },
        { label: "我能带水吗", suspicion: 6, lines: [["黄老师", "竹林里有露水。"]] }
      ]
    },
    {
      prompt: "蝉声更响了。",
      options: [
        { label: "您歇着，我去了", face: 4, lines: [["黄老师", "日落之前。"]] },
        { label: "太热了，傍晚再砍", suspicion: 15, lines: [["黄老师", "傍晚有傍晚的活。"]] },
        { label: "我请个帮工", suspicion: 10, lines: [["黄老师", "这活，外人干不了。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 砍竹");
  const r = await GAMES.chop();
  if (r.failed === "heat") {
    await D.say("旁白", "蝉声盖过了你的心跳。你在竹林里坐下，就再也没有站起来。");
    return finishDay("e2");
  }
  if (r.failed === "stamina" || r.count < 20) {
    addStat("poison", 30);
    await D.say("旁白", "你没能砍够。回到院子时，天已经黑了。");
    await D.say("旁白", "他端出一碗白水绿豆汤。豆子还是硬的。");
    return finishDay("e3");
  }
  addStat("face", 8);
  if (r.sugar) {
    unlockClue(day.clue);
    addStat("face", 15);
    await D.say("旁白", "你把两斤冰糖放在他灶台上。他看着那包糖，沉默了很久。");
    await D.say("黄老师", "你比我会过日子。");

    phase("④ 晚饭 · 糖");
    await askRounds([
      {
        prompt: "他问：糖是给谁的？",
        options: [
          { label: "给您的", face: 6, lines: [["黄老师", "我很少吃甜的。"]] },
          { label: "给汤的", face: 4, lines: [["黄老师", "汤不用糖。"]] },
          { label: "给我自己的", suspicion: 6, lines: [["黄老师", "你倒实在。"]] }
        ]
      },
      {
        prompt: "他问：你为什么买糖？",
        options: [
          { label: "怕您嘴里苦", face: 8, lines: [["旁白", "他低头笑了一下。"]] },
          { label: "镇上只剩这个", lines: [["黄老师", "那也巧。"]] },
          { label: "我猜您会喜欢", face: 6, lines: [["黄老师", "猜得准。"]] }
        ]
      }
    ]);
    phase("⑤ 夜里 · 收场");
    await D.say("旁白", "夜里，他把那包冰糖放进灶台最里面的柜子。");
    await D.say("旁白", "你听见柜门关上的声音，很轻，像怕惊动谁。");
    return finishDay("e4");
  }

  await D.say("旁白", "他端出一碗绿豆汤。白水煮的，没放糖，豆子沉在底下发硬。");

  phase("④ 晚饭 · 绿豆汤");
  await askRounds([
    {
      prompt: "汤是白水煮的。",
      options: [
        { label: "解暑", face: 4, lines: [["黄老师", "懂。"]] },
        { label: "没放糖", suspicion: 8, lines: [["黄老师", "糖会盖住豆子。"]] },
        { label: "豆子没熟", suspicion: 15, lines: [["旁白", "他把勺子放下了。"]] }
      ]
    },
    {
      prompt: "他问：你比我会过日子吗？",
      options: [
        { label: "您才是", face: 6, lines: [["黄老师", "嘴甜。"]] },
        { label: "我会", suspicion: 8, lines: [["黄老师", "会过日子的人，不会来这儿。"]] },
        { label: "明天我给您买糖", face: 5, lines: [["黄老师", "明天再说。"]] }
      ]
    },
    {
      prompt: "他说：明天是第十天。",
      options: [
        { label: "我准备好了", face: 5, lines: [["黄老师", "那就好。"]] },
        { label: "第十天之后呢", lines: [["黄老师", "路还在。"]] },
        { label: "我能留下吗", suspicion: 6, lines: [["黄老师", "看你想不想。"]] }
      ]
    }
  ]);
  unlockClue(day.clue);

  if (r.ateTown) {
    addStat("poison", -20);
    await D.say("旁白", "你在镇上吃过东西。你把汤喝了，做样子，胃里居然还撑得住。");

    phase("⑤ 夜里 · 收场");
    await D.say("旁白", "你回房时，那包冰糖在包里化了一角。");
    await D.say("旁白", "灶房的灯还亮着。锅里的绿豆汤，没有人动过。");
    await D.say("旁白", "你第一次觉得，他也许真的不吃自己做的饭。");
    const night = await D.choice("灶房的灯还亮着。", [
      { label: "去关灯", value: "off" },
      { label: "敲门", value: "knock" },
      { label: "回房", value: "back" }
    ]);
    if (night === "off") {
      addStat("suspicion", 8);
      await D.say("旁白", "你伸手关灯。灶台后面，有人先一步把灯拉亮了。");
    } else if (night === "knock") {
      addStat("face", 4);
      await D.say("旁白", "你敲了敲门。里面说：汤在锅里，自己盛。");
    } else {
      await D.say("旁白", "你回到房里。那盏灯亮了一夜。");
    }
    return finishDay("e1");
  }
  const drink = await D.choice("他把碗推到你面前。", [
    { label: "喝下去", value: "drink" },
    { label: "说太烫，等一会儿", value: "wait" }
  ]);
  addStat("poison", 35);
  if (drink === "drink") {
    await D.say("旁白", "你喝下那碗汤。眼前先黑了一下，然后碗从手里滑了下去。");
  } else {
    await D.say("旁白", "你等了一会儿，还是没等到力气。碗在桌上，你的人在桌下。");
  }
  return finishDay("e3");
}

/* ---------- DAY 10 ---------- */
async function runDay10(day) {
  phase("① 清晨 · 点菜");
  await D.say("旁白", "第十天。他说要做红烧肉，发现料酒和黄酒都用光了。");
  D.reaction("assets/reactions/huang-empty-wine.png", "黄老师 · 料酒没了");
  await D.say("黄老师", "你去跑一趟。快去快回。");
  await D.say("旁白", "何管家站在门后，没说话，只看着你们。");
  D.reaction("assets/reactions/he-stare-2.png", "何管家 · 盯着你们");
  if (state.flags.savedHuang) {
    await D.say("黄老师", "看在你把车给我开回来的份上，走路小心点。");
  }
  if (hasItem("sugar")) {
    await D.say("黄老师", "对了，把那包冰糖带上。今天我想试试。");
  }

  phase("② 上午 · 跑腿");
  await askRounds([
    {
      prompt: "出门前问一句。",
      options: [
        { label: "料酒真的要买？", lines: [["黄老师", "真的。"]] },
        { label: "第十天之后呢", clue: "c10", lines: [["黄老师", "路还在。"]] },
        { label: "我能不回来吗", suspicion: 15, lines: [["旁白", "他没有回答，只是把门推开了。"]] }
      ]
    },
    {
      prompt: "他站在门口。",
      options: [
        { label: "我很快回来", face: 4, lines: [["黄老师", "嗯。"]] },
        { label: "让小卖部送来", suspicion: 8, lines: [["黄老师", "人家不送。"]] },
        { label: "我走了", lines: [["旁白", "门在身后合上。"]] }
      ]
    }
  ]);

  phase("③ 午后 · 跑腿");
  const r = await GAMES.errand();
  if (r.timeout || !r.hasWine) {
    addStat("suspicion", 25);
    await D.say("旁白", "你回来晚了。肉已经出锅，只过了油，加了老抽，没有去腥。");
  } else {
    addStat("face", 10);
    await D.say("旁白", "你把料酒放在灶台上。他看了一眼，没说什么，但锅里的火小了。");
  }
  if (r.fedDog) {
    await D.say("旁白", "那条柴犬跟在你后面进了院子，趴在门槛上。");
  }

  phase("④ 晚饭 · 最后一盘");
  await D.say("旁白", "他夹起第一块肉，放到你碗里：尝尝。");
  D.reaction("assets/reactions/huang-force-pork.png", "黄老师 · 强迫你吃红烧肉");
  const p = await GAMES.plate();

  await askRounds([
    {
      prompt: "第一块肉在碗里。",
      options: [
        { label: "先敬您", face: 6, lines: [["黄老师", "你吃。"]] },
        { label: "狗还没吃", suspicion: 8, lines: [["黄老师", "狗有狗的。"]] },
        { label: "我自己来", suspicion: 4, lines: [["旁白", "筷子停在半空。"]] }
      ]
    },
    {
      prompt: "他问：吃完这顿，你想去哪？",
      options: [
        { label: "留在这儿", face: 6, lines: [["黄老师", "这儿不缺人。"]] },
        { label: "回家", suspicion: 8, lines: [["黄老师", "家？"]] },
        { label: "听您的", face: 4, lines: [["黄老师", "那就听我的。"]] }
      ]
    },
    {
      prompt: "他问：明天还来吗？",
      options: [
        { label: "来", face: 5, lines: [["黄老师", "明天吃鱼。"]] },
        { label: "不了", suspicion: 12, lines: [["旁白", "他没有再问。"]] },
        { label: "看路", lines: [["黄老师", "路一直都在。"]] }
      ]
    },
    {
      prompt: "他问：如果明天我不在，你会自己开火吗？",
      options: [
        { label: "会", face: 6, lines: [["黄老师", "那就好。"]] },
        { label: "不会", suspicion: 8, lines: [["黄老师", "那就别走。"]] },
        { label: "看您留不留饭", face: 5, lines: [["黄老师", "嘴还是甜。"]] }
      ]
    }
  ]);

  if (p.ateAll) {
    await D.say("旁白", "你把整盘吃完了。夜里你吐到天亮，第二天没有人来敲门。");
    return finishDay("e2");
  }
  if (p.knocked) {
    await D.say("旁白", "盘子“失手”扣在地上。狗冲过来，把肉叼走了。");
  }

  const canEscape =
    allPreviousCleared() &&
    state.clues.length >= 4 &&
    state.stats.face >= 60 &&
    state.stats.poison < 80;

  if (canEscape) {
    await D.say("旁白", "他忽然抱了你一下。很轻，像在确认什么。");
    D.reaction("assets/reactions/huang-hug.png", "黄老师 · 抱了你一下");
    await D.say("旁白", "第二天一早，他以“学成出师”的名义，让车把你送出桃林。");
    await D.say("旁白", "车开出三公里，你才发现围裙还系在身上，口袋里有一张纸条。");
    await D.say("旁白", "上面写着：明天来吃鱼。");
    return finishDay("etrue");
  }
  if (state.stats.face >= 85 && state.stats.rep <= 45) {
    await D.say("旁白", "那天夜里，你第一次自己站到了灶台前。");
    await D.say("旁白", "围裙是洗到发白的那一条。门口又来了新的客人。");
    await D.say("旁白", "你听见自己说：来了？尝尝。");
    return finishDay("e3");
  }
  await D.say("旁白", "狗吃了地上的肉，趴在门槛上睡着了。");
  await D.say("旁白", "你活下来了。但你还在这儿。");
  await D.say("旁白", "回头时，何管家站在院门口，手里多了一样不该有的东西。");
  D.reaction("assets/reactions/he-hunter.png", "何管家 · 不想再演了");
  return finishDay("e1");
}

const DAY_RUNNERS = {
  day01: runDay1,
  day02: runDay2,
  day03: runDay3,
  day04: runDay4,
  day05: runDay5,
  day06: runDay6,
  day07: runDay7,
  day08: runDay8,
  day09: runDay9,
  day10: runDay10
};
