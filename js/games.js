/* 十天里的小游戏 */

function mountGame(html, cls = "") {
  D.hide();
  el.playfield.innerHTML = `<div class="game-wrap ${cls}">${html}</div>`;
  return el.playfield.firstElementChild;
}

function sleep(ms) {
  return new Promise((r) => later(r, ms));
}

function startLoop(fn) {
  const token = state._token;
  let raf = 0;
  let last = performance.now();
  const step = (now) => {
    if (token !== state._token) {
      cancelAnimationFrame(raf);
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (fn(dt) === false) return;
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/* ---------- DAY1 捏番茄 ---------- */
function G_pinch() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">按住<b>亮起的那颗</b>，蓄力到虚线之间，松手。<br>太快，他会伸手过来。</div>
      <div class="game-body">
        <div class="tomato-row">
          ${[0, 1, 2]
            .map(
              (i) => `<div class="tomato" data-i="${i}">
                <div class="fill"></div><div class="band"></div><div class="spark"></div>
              </div>`
            )
            .join("")}
        </div>
        <div class="charge-tip" id="chargeTip">第 1 颗 · 等他的口令</div>
      </div>`);

    const tomatoes = [...wrap.querySelectorAll(".tomato")];
    const chargeTip = wrap.querySelector("#chargeTip");
    let round = 0;
    let hits = 0;
    let misses = 0;
    let charging = false;
    let charge = 0;
    let done = false;
    let stopLoop = null;

    const setTip = (t) => {
      chargeTip.textContent = t;
    };

    const activate = () => {
      if (round > 2) return;
      tomatoes[round].classList.add("active");
      setTip(`第 ${round + 1} 颗 · 按住蓄力`);
    };

    const evalRelease = () => {
      if (!charging) return;
      charging = false;
      const t = tomatoes[round];
      t.classList.remove("active");
      if (charge >= 65 && charge <= 85) {
        hits += 1;
        t.classList.add("squash", "hit");
        setTip("成了。汁水顺着手腕往下淌。");
      } else {
        misses += 1;
        t.classList.add("squash");
        setTip(charge < 65 ? "太轻。他皱了眉。" : "过了。番茄在你手里爆开。");
      }
      t.querySelector(".fill").style.height = "0%";
      round += 1;
      charge = 0;
      if (stopLoop) stopLoop();
      if (round > 2) {
        done = true;
        later(() => resolve({ success: misses <= 1, hits, misses }), 700);
      } else {
        later(activate, 550);
      }
    };

    const beginCharge = (e) => {
      if (done || charging || round > 2) return;
      if (!e.target.closest(`.tomato[data-i="${round}"]`)) return;
      charging = true;
      charge = 0;
      stopLoop = startLoop((dt) => {
        if (!charging || done) return false;
        charge += dt * 118;
        const fill = tomatoes[round].querySelector(".fill");
        fill.style.height = `${Math.min(100, charge)}%`;
        if (charge >= 120) {
          evalRelease();
        }
      });
    };

    wrap.addEventListener("pointerdown", beginCharge);
    const upHandler = () => {
      if (charging) evalRelease();
    };
    window.addEventListener("pointerup", upHandler);

    setTimeout(activate, 600);

    const originalResolve = resolve;
    resolve = (v) => {
      window.removeEventListener("pointerup", upHandler);
      if (stopLoop) stopLoop();
      originalResolve(v);
    };
  });
}

/* ---------- DAY2 三杯换位 ---------- */
function G_shell() {
  return new Promise((resolve) => {
    const slots = [12, 127, 242];
    const wrap = mountGame(`
      <div class="game-tip">看住<b>黑胡椒那杯</b>。它会被换来换去。</div>
      <div class="game-body">
        <div class="shell-timer" id="shellTimer">记住这一杯</div>
        <div class="cup-stage" id="cupStage">
          ${[0, 1, 2]
            .map(
              (i) => `<div class="cup" data-cup="${i}" style="left:${slots[i]}px">
                <div class="cup-body"></div><div class="cup-saucer"></div>
              </div>`
            )
            .join("")}
          <div class="snow" id="snow"></div>
        </div>
      </div>`);
    const stage = wrap.querySelector("#cupStage");
    const snow = wrap.querySelector("#snow");
    const timerEl = wrap.querySelector("#shellTimer");
    const cups = [...wrap.querySelectorAll(".cup")];
    const pepper = 1;
    const pos = [0, 1, 2];
    let canPick = false;
    let finished = false;

    const setLeft = (cupIndex, slot) => {
      cups[cupIndex].style.left = `${slots[slot]}px`;
    };

    const swap = (a, b, duration) => {
      const sa = pos[a];
      const sb = pos[b];
      pos[a] = sb;
      pos[b] = sa;
      cups.forEach((c) => (c.style.transitionDuration = `${duration}ms`));
      setLeft(a, sb);
      setLeft(b, sa);
    };

    const run = async () => {
      cups[pepper].classList.add("reveal");
      await sleep(1400);
      cups[pepper].classList.remove("reveal");
      timerEl.textContent = "看着";
      for (let r = 0; r < 5; r++) {
        const duration = Math.max(260, 520 - r * 60);
        const pairs = [
          [0, 1],
          [1, 2],
          [0, 2]
        ];
        const pair = pairs[Math.floor(Math.random() * pairs.length)];
        swap(pair[0], pair[1], duration);
        await sleep(duration + 120);
        snow.classList.add("on");
        await sleep(220);
        snow.classList.remove("on");
        await sleep(90);
      }
      cups.forEach((c) => (c.style.transitionDuration = "0ms"));
      timerEl.textContent = "哪一杯？";
      canPick = true;
    };

    const pick = (e) => {
      if (!canPick || finished) return;
      const cupEl = e.target.closest(".cup");
      if (!cupEl) return;
      const idx = Number(cupEl.dataset.cup);
      finished = true;
      canPick = false;
      cups[pepper].classList.add("reveal");
      cupEl.classList.add("picked");
      timerEl.textContent = "……";
      const right = pos[pepper] === pos[idx];
      later(() => resolve({ right }), 1000);
    };

    stage.addEventListener("pointerdown", pick);
    run();
  });
}

/* ---------- DAY3 拔猪毛 + 吃饭 ---------- */
function G_pork() {
  return new Promise((resolve) => {
    const hairs = [
      [30, 28],
      [62, 22],
      [47, 40],
      [73, 48],
      [26, 55],
      [55, 66],
      [38, 76],
      [68, 78]
    ];
    const wrap = mountGame(`
      <div class="game-tip">把猪脚上的黑点<b>全部拔掉</b>。漏一根，他都会看见。</div>
      <div class="game-body">
        <div class="pork-wrap">
          <div class="pork-leg">
            ${hairs
              .map(
                ([x, y], i) =>
                  `<div class="hair" data-h="${i}" style="left:${x}%;top:${y}%"></div>`
              )
              .join("")}
          </div>
        </div>
        <div class="pluck-timer" id="pluckTimer">12</div>
      </div>`);

    let plucked = 0;
    let left = 12;
    let finished = false;
    const timerEl = wrap.querySelector("#pluckTimer");

    wrap.addEventListener("pointerdown", (e) => {
      const hair = e.target.closest(".hair");
      if (!hair || hair.classList.contains("gone")) return;
      hair.classList.add("gone");
      plucked += 1;
      if (plucked >= hairs.length && !finished) {
        finished = true;
        timerEl.textContent = "干净了";
        later(() => enterDining(0), 600);
      }
    });

    const tick = every(() => {
      if (finished) return;
      left -= 1;
      timerEl.textContent = String(left);
      if (left <= 0) {
        clearInterval(tick);
        finished = true;
        timerEl.textContent = "时间到";
        enterDining(hairs.length - plucked);
      }
    }, 1000);

    function enterDining(missed) {
      wrap.innerHTML = `
        <div class="game-tip">红姐还没动筷。你只有一次机会，把第一口让出去。</div>
        <div class="game-body">
          <div class="red-sister hidden" id="redSister"></div>
          <div class="dining-panel">
            <div class="meter-label"><span>醉意</span><span id="tipsyWord">清醒</span></div>
            <div class="meter"><i id="tipsyBar" style="width:0%"></i></div>
            <div class="dining-actions">
              <button class="btn small" data-act="eat">吃一块猪脚</button>
              <button class="btn small" data-act="soup">喝一勺汤</button>
              <button class="btn small" data-act="favor">先给何管家夹菜</button>
              <button class="btn small" data-act="tea">讨解酒茶</button>
            </div>
            <div class="seq-row">
              <div class="chip" data-seq="0">① 捧</div>
              <div class="chip" data-seq="1">② 敬</div>
              <div class="chip" data-seq="2">③ 退</div>
            </div>
            <div class="btn-row">
              <button class="btn primary" data-act="finish">放下筷子</button>
            </div>
          </div>
        </div>`;

      let tipsy = 0;
      let favor = false;
      let step = 0;
      let redDrunk = false;
      let key = false;
      let done = false;

      const bar = wrap.querySelector("#tipsyBar");
      const word = wrap.querySelector("#tipsyWord");
      const sister = wrap.querySelector("#redSister");
      const finishBtn = wrap.querySelector('[data-act="finish"]');

      const refresh = () => {
        bar.style.width = `${Math.min(100, tipsy)}%`;
        bar.style.background = tipsy >= 75 ? "#a63a2f" : tipsy >= 40 ? "#c98d4a" : "#d9b26a";
        word.textContent = tipsy >= 100 ? "断片" : tipsy >= 75 ? "上头" : tipsy >= 40 ? "发热" : "清醒";
        wrap.querySelectorAll(".chip").forEach((c) => {
          const n = Number(c.dataset.seq);
          c.classList.toggle("done", n < step);
          c.classList.toggle("now", n === step && !redDrunk);
        });
      };

      const end = () => {
        if (done) return;
        done = true;
        clearInterval(tick);
        resolve({ missed, tipsy, redDrunk, key, collapsed: tipsy >= 100 });
      };

      const addTipsy = (n) => {
        tipsy = clamp(tipsy + n, 0, 100);
        refresh();
        if (tipsy >= 100) {
          later(end, 500);
        }
      };

      wrap.querySelector(".dining-actions").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-act]");
        if (!btn || done) return;
        const act = btn.dataset.act;
        if (act === "eat") {
          addTipsy(25);
          addStat("face", 4);
          addStat("poison", 4);
        } else if (act === "soup") {
          addTipsy(10);
          addStat("face", 1);
        } else if (act === "favor") {
          if (favor) {
            toast("何管家已经帮过你了");
            return;
          }
          favor = true;
          addStat("face", 5);
          addStat("rep", 4);
          toast("何管家把解酒茶推到你手边");
        } else if (act === "tea") {
          if (!favor) {
            toast("何管家捂着口袋，装没听见");
            return;
          }
          addTipsy(-30);
          toast("你灌下一口，胃里凉了一下");
        }
      });

      wrap.querySelector(".seq-row").addEventListener("click", (e) => {
        const chip = e.target.closest("[data-seq]");
        if (!chip || done || redDrunk) return;
        const n = Number(chip.dataset.seq);
        if (n !== step) {
          addStat("suspicion", 25);
          toast("话抢在前头了。他抬眼看你。");
          return;
        }
        step += 1;
        if (step === 1) {
          toast("他笑了：这片山里，就数我这口锅");
        } else if (step === 2) {
          toast("红姐看着碗里的那块肉");
        } else if (step === 3) {
          redDrunk = true;
          sister.classList.remove("hidden");
          addStat("face", 8);
          toast("红姐吃了。她很快靠在了藤椅上。");
          const tip = wrap.querySelector(".game-tip");
          if (tip) tip.textContent = "红姐靠在了藤椅上。碰一碰她，看她是不是真睡着了。";
        }
        refresh();
      });

      sister.addEventListener("pointerdown", () => {
        if (!redDrunk || key || done) return;
        key = true;
        addItem("key");
        unlockClue("c3");
        sister.style.opacity = ".4";
        toast("她睁开一只眼，把铜钥匙塞进你手心");
      });

      finishBtn.addEventListener("click", () => {
        if (done) return;
        end();
      });
      refresh();
    }
  });
}

/* ---------- DAY4 火候节奏 ---------- */
function G_fire() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">在火苗走进<b>金色区间</b>时添柴。<br>拖到他肯说“再炖一会儿”。</div>
      <div class="game-body">
        <div class="fire-track"><div class="fire-zone"></div><div class="fire-marker" id="fireMarker"></div></div>
        <div class="fire-meta"><span>火候 <b id="fireHits">0</b>/6</span><span id="fireTime">18s</span></div>
      </div>
      <div class="game-foot"><button class="btn primary" id="addFire">添一根柴</button></div>`);

    const marker = wrap.querySelector("#fireMarker");
    const hitsEl = wrap.querySelector("#fireHits");
    const timeEl = wrap.querySelector("#fireTime");
    let hits = 0;
    let time = 18;
    let phase = Math.random() * 6;
    let cooldown = false;
    let done = false;
    let stop = null;

    const stopLoop = () => {
      if (stop) stop();
    };

    stop = startLoop((dt) => {
      if (done) return false;
      phase += dt * 2.4;
      const p = 50 + 50 * Math.sin(phase);
      marker.style.left = `${p}%`;
      marker.dataset.pos = String(p);
    });

    const tick = every(() => {
      if (done) return;
      time -= 1;
      timeEl.textContent = `${Math.max(0, time)}s`;
      if (time <= 0) {
        clearInterval(tick);
        stopLoop();
        end(false);
      }
    }, 1000);

    function end(success) {
      if (done) return;
      done = true;
      clearInterval(tick);
      stopLoop();
      resolve({ hits, cooked: success });
    }

    wrap.querySelector("#addFire").addEventListener("pointerdown", () => {
      if (done || cooldown) return;
      cooldown = true;
      later(() => (cooldown = false), 260);
      const pos = Number(marker.dataset.pos || 0);
      if (pos >= 40 && pos <= 62) {
        hits += 1;
        hitsEl.textContent = String(hits);
        marker.style.background = "#e8e4d2";
        later(() => (marker.style.background = "#e8a54c"), 180);
        if (hits >= 6) {
          timeEl.textContent = "稳住了";
          later(() => end(true), 500);
        }
      } else {
        timeEl.textContent = `${Math.max(0, time)}s`;
        marker.style.background = "#a63a2f";
        later(() => (marker.style.background = "#e8a54c"), 180);
      }
    });
  });
}

/* ---------- DAY4 夜里找药 ---------- */
function G_darkSearch() {
  return new Promise((resolve) => {
    const spots = ["柜子", "井边", "行李箱"];
    const target = Math.floor(Math.random() * 3);
    const wrap = mountGame(`
      <div class="game-tip">走廊尽头传来呕吐声。灯一盏一盏灭。<br>在他过来之前，找到<b>医疗包</b>。</div>
      <div class="game-body">
        <div class="dark-room">
          <div class="lamps">
            <div class="lamp"></div><div class="lamp"></div><div class="lamp"></div>
          </div>
          <div class="spots">
            ${spots.map((s, i) => `<button class="spot" data-spot="${i}" type="button">${s}</button>`).join("")}
          </div>
        </div>
      </div>`);

    let tries = 0;
    let done = false;
    const lamps = [...wrap.querySelectorAll(".lamp")];

    wrap.querySelector(".spots").addEventListener("click", (e) => {
      const spot = e.target.closest(".spot");
      if (!spot || done || spot.classList.contains("searched")) return;
      const idx = Number(spot.dataset.spot);
      if (idx === target) {
        done = true;
        spot.textContent = "医疗包";
        spot.style.borderColor = "rgba(217,178,106,.7)";
        addItem("medkit");
        later(() => resolve({ found: true, tries }), 700);
        return;
      }
      tries += 1;
      spot.classList.add("searched");
      if (lamps[tries - 1]) lamps[tries - 1].classList.add("off");
      if (tries >= 3) {
        done = true;
        later(() => resolve({ found: false, tries }), 600);
      }
    });
  });
}

/* ---------- DAY5 擀面 + 分饼 ---------- */
function G_pancake() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">他要求：越薄越好。<br>你擀多薄，出锅都是焦的。</div>
      <div class="game-body">
        <div class="roll-wrap">
          <div class="dough" id="dough"></div>
          <input class="thickness" id="thickness" type="range" min="0" max="100" value="55">
          <div class="game-note" id="thickNote">厚度：刚好</div>
        </div>
      </div>
      <div class="game-foot"><button class="btn primary" id="rollDone">擀好了，下锅</button></div>`);

    const slider = wrap.querySelector("#thickness");
    const dough = wrap.querySelector("#dough");
    const note = wrap.querySelector("#thickNote");

    slider.addEventListener("input", () => {
      const v = Number(slider.value);
      dough.style.transform = `scaleY(${1.2 - v / 180}) scaleX(${0.86 + v / 400})`;
      note.textContent = v < 25 ? "厚度：薄得透光" : v < 65 ? "厚度：刚好" : "厚度：他说太厚";
    });

    wrap.querySelector("#rollDone").addEventListener("click", () => {
      const thickness = Number(slider.value);
      wrap.innerHTML = `
        <div class="game-tip">六块焦饼。四个受体。<br>你要先夸，再吃一口，剩下的去处要合理。</div>
        <div class="game-body">
          <div class="cake-left">还剩 <b id="cakeLeft">6</b> 块</div>
          <div class="alloc-list">
            <button class="alloc-row" data-r="self" type="button"><span class="name">你自己</span><span class="cnt">0</span></button>
            <button class="alloc-row" data-r="huang" type="button"><span class="name">黄师傅</span><span class="cnt">0</span></button>
            <button class="alloc-row" data-r="he" type="button"><span class="name">何管家</span><span class="cnt">0</span></button>
            <button class="alloc-row" data-r="workers" type="button"><span class="name">两个帮工</span><span class="cnt">0</span></button>
          </div>
        </div>
        <div class="game-foot">
          <div class="btn-row">
            <button class="btn small" id="soupBtn" type="button">把一块泡进汤里</button>
            <button class="btn primary small" id="allocDone" type="button" disabled>分完了</button>
          </div>
        </div>`;

      const counts = { self: 0, huang: 0, he: 0, workers: 0 };
      let remaining = 6;
      let soup = false;
      const leftEl = wrap.querySelector("#cakeLeft");
      const doneBtn = wrap.querySelector("#allocDone");
      const soupBtn = wrap.querySelector("#soupBtn");

      const refresh = () => {
        Object.keys(counts).forEach((k) => {
          wrap.querySelector(`[data-r="${k}"] .cnt`).textContent = String(counts[k]);
        });
        leftEl.textContent = String(remaining);
        doneBtn.disabled = remaining !== 0;
        soupBtn.disabled = soup || remaining <= 0;
        soupBtn.textContent = soup ? "饼已经泡进汤里" : "把一块泡进汤里";
      };

      wrap.querySelector(".alloc-list").addEventListener("click", (e) => {
        const row = e.target.closest("[data-r]");
        if (!row || remaining <= 0) return;
        counts[row.dataset.r] += 1;
        remaining -= 1;
        refresh();
      });

      soupBtn.addEventListener("click", () => {
        if (soup || remaining <= 0) return;
        soup = true;
        remaining -= 1;
        counts.self += 1;
        addStat("face", 3);
        toast("你把一块饼按进汤里，说这叫饼汤");
        refresh();
      });

      doneBtn.addEventListener("click", () => {
        if (remaining !== 0) return;
        resolve({ thickness, soup, ...counts });
      });
      refresh();
    });
  });
}

/* ---------- DAY6 洗面 ---------- */
function G_wash() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">他让你反复洗面。面团越洗越散，天也越来越黑。</div>
      <div class="game-body">
        <div class="wash-wrap">
          <div class="dough-ball" id="ball"></div>
          <div class="wash-meter">
            <div class="meter-label"><span>面团完整度</span><span id="washWord">还成团</span></div>
            <div class="meter"><i id="washBar" style="width:100%;background:#7f9a91"></i></div>
          </div>
        </div>
      </div>
      <div class="game-foot"><button class="btn primary" id="washBtn">揉洗</button><div class="game-note">洗到天黑，他也不会承认这团面散了</div></div>`);

    const ball = wrap.querySelector("#ball");
    const bar = wrap.querySelector("#washBar");
    const word = wrap.querySelector("#washWord");
    const btn = wrap.querySelector("#washBtn");
    let integrity = 100;
    let taps = 0;
    let done = false;

    btn.addEventListener("click", () => {
      if (done) return;
      taps += 1;
      integrity = Math.max(0, integrity - 7);
      ball.classList.remove("shake");
      void ball.offsetWidth;
      ball.classList.add("shake");
      bar.style.width = `${integrity}%`;
      word.textContent =
        integrity > 70 ? "还成团" : integrity > 40 ? "开始散" : integrity > 15 ? "只剩渣" : "散了";
      if (taps === 4) toast("水越来越浑。天开始暗。");
      if (taps === 8) toast("他站在你身后，看了很久。");
      if (taps >= 12) {
        done = true;
        btn.disabled = true;
        word.textContent = "全散了";
        later(() => resolve({ taps, integrity: 0 }), 700);
      }
    });
  });
}

/* ---------- DAY7 拖拉机 ---------- */
function G_drive() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">先点<b>离合</b>打火，按住<b>给油</b>。<br>别压田埂，别让车熄火。</div>
      <div class="game-body">
        <div class="field">
          <div class="drive-lane"></div>
          <div class="ridge left"></div><div class="ridge right"></div>
          <div class="tractor" id="tractor"><div class="body"></div><div class="wheel w1"></div><div class="wheel w2"></div></div>
        </div>
        <div class="field-hud">
          <div class="meter-label"><span>耕地进度</span><span id="pct">0%</span></div>
          <div class="meter"><i id="pbar" style="background:#d9b26a"></i></div>
        </div>
        <div class="drive-alert" id="driveAlert"></div>
      </div>
      <div class="game-foot">
        <div class="drive-ctrl">
          <button class="btn" id="clutch" type="button">离合</button>
          <button class="btn" id="gas" type="button">给油</button>
          <button class="btn" id="steerL" type="button">←</button>
          <button class="btn" id="steerR" type="button">→</button>
        </div>
        <div class="game-note" id="driveNote">熄火 0/3 · 田埂 0/2</div>
      </div>`);

    const tractor = wrap.querySelector("#tractor");
    const pct = wrap.querySelector("#pct");
    const pbar = wrap.querySelector("#pbar");
    const alertEl = wrap.querySelector("#driveAlert");
    const note = wrap.querySelector("#driveNote");
    const traction = wrap.querySelector("#tractor");
    const gasBtn = wrap.querySelector("#gas");
    const leftBtn = wrap.querySelector("#steerL");
    const rightBtn = wrap.querySelector("#steerR");
    const clutchBtn = wrap.querySelector("#clutch");

    let lane = 50;
    let progress = 0;
    let hits = 0;
    let stalls = 0;
    let engine = false;
    let throttle = false;
    let left = false;
    let right = false;
    let stalled = false;
    let done = false;
    let hitCooldown = 0;
    let stallTimer = null;
    const token = state._token;

    const setAlert = (text, ms = 1500) => {
      alertEl.textContent = text;
      alertEl.classList.add("show");
      later(() => alertEl.classList.remove("show"), ms);
    };

    const refreshNote = () => {
      note.textContent = `熄火 ${stalls}/3 · 田埂 ${hits}/2`;
    };

    const end = (success) => {
      if (done) return;
      done = true;
      if (stallTimer) clearInterval(stallTimer);
      stop();
      resolve({ success, hits, stalls });
    };

    const stop = startLoop((dt) => {
      if (done) return false;
      if (engine && !stalled) {
        const steer = (right ? 1 : 0) - (left ? 1 : 0);
        lane += steer * 46 * dt + (Math.random() - 0.5) * 16 * dt;
        lane = clamp(lane, 4, 96);
        tractor.style.left = `${lane}%`;
        if (throttle) {
          progress = Math.min(100, progress + 4.3 * dt);
          pct.textContent = `${Math.floor(progress)}%`;
          pbar.style.width = `${progress}%`;
        }
        hitCooldown -= dt;
        if ((lane < 20 || lane > 80) && hitCooldown <= 0) {
          hitCooldown = 0.9;
          hits += 1;
          refreshNote();
          setAlert("压到田埂了");
          traction.classList.add("stall");
          later(() => traction.classList.remove("stall"), 400);
          if (hits >= 2) {
            end(false);
            return false;
          }
        }
        if (progress >= 100) {
          end(true);
          return false;
        }
      }
      return true;
    });

    const startStallCycle = () => {
      stallTimer = every(() => {
        if (token !== state._token) {
          clearInterval(stallTimer);
          return;
        }
        if (done || !engine || stalled || progress > 96) return;
        stalled = true;
        engine = false;
        throttle = false;
        setAlert("熄火 · 点离合", 2200);
        later(() => {
          if (done) return;
          if (stalled) {
            stalls += 1;
            stalled = false;
            refreshNote();
            toast("熄火了");
            if (stalls >= 3) end(false);
          }
        }, 2200);
      }, 6800);
    };

    const setGas = (on) => {
      if (done) return;
      throttle = on;
      if (on && !engine && !stalled) setAlert("还没打火");
    };

    clutchBtn.addEventListener("pointerdown", () => {
      if (done) return;
      engine = true;
      stalled = false;
      setAlert("打着了", 800);
    });
    gasBtn.addEventListener("pointerdown", () => setGas(true));
    gasBtn.addEventListener("pointerup", () => setGas(false));
    gasBtn.addEventListener("pointerleave", () => setGas(false));
    leftBtn.addEventListener("pointerdown", () => (left = true));
    leftBtn.addEventListener("pointerup", () => (left = false));
    leftBtn.addEventListener("pointerleave", () => (left = false));
    rightBtn.addEventListener("pointerdown", () => (right = true));
    rightBtn.addEventListener("pointerup", () => (right = false));
    rightBtn.addEventListener("pointerleave", () => (right = false));
    const keyHandler = (e) => {
      if (e.type === "keydown") {
        if (e.key === "ArrowLeft") left = true;
        if (e.key === "ArrowRight") right = true;
        if (e.key === " ") {
          throttle = true;
          e.preventDefault();
        }
        if (e.key === "Enter") engine = true;
      } else {
        if (e.key === "ArrowLeft") left = false;
        if (e.key === "ArrowRight") right = false;
        if (e.key === " ") throttle = false;
      }
    };
    window.addEventListener("keydown", keyHandler);
    window.addEventListener("keyup", keyHandler);
    const cleanupKeys = () => {
      window.removeEventListener("keydown", keyHandler);
      window.removeEventListener("keyup", keyHandler);
      if (stallTimer) clearInterval(stallTimer);
    };
    const origResolve = resolve;
    resolve = (v) => {
      cleanupKeys();
      origResolve(v);
    };

    startStallCycle();
  });
}

/* ---------- DAY8 八秒窗口 ---------- */
function G_window8() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">他刚从卫生间出来，正要回案板。<br><b>八秒</b>。你要做点什么。</div>
      <div class="game-body">
        <div class="timed-bar" style="position:absolute;left:10%;right:10%;top:24%"><i id="tw"></i></div>
        <div class="timed-choices" style="position:absolute;left:8%;right:8%;bottom:14%">
          <button class="btn small" data-c="towel" type="button">递一条干毛巾</button>
          <button class="btn small" data-c="water" type="button">说：我帮您打水</button>
          <button class="btn small" data-c="none" type="button">什么都不做</button>
          <button class="btn small danger" data-c="accuse" type="button">提醒他：您还没洗手</button>
        </div>
      </div>`);
    const bar = wrap.querySelector("#tw");
    let left = 8000;
    let done = false;
    const token = state._token;
    const timer = setInterval(() => {
      if (token !== state._token) {
        clearInterval(timer);
        return;
      }
      left -= 100;
      bar.style.width = `${Math.max(0, (left / 8000) * 100)}%`;
      if (left <= 0) {
        clearInterval(timer);
        if (!done) {
          done = true;
          resolve({ choice: "none", timeout: true });
        }
      }
    }, 100);

    wrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-c]");
      if (!btn || done) return;
      done = true;
      clearInterval(timer);
      resolve({ choice: btn.dataset.c, timeout: false });
    });
  });
}

/* ---------- DAY8 倒油 ---------- */
function G_oil() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">他拎起香油瓶。<br>在<b>葱香还在</b>的时候叫停。</div>
      <div class="game-body">
        <div class="oil-meter-wrap">
          <div class="oil-meter"><div class="fill" id="oilFill"></div><div class="oil-zone"></div></div>
          <div class="oil-meta"><span>0ml</span><span id="oilWord">他还在倒</span><span>3000ml</span></div>
        </div>
      </div>
      <div class="game-foot"><button class="btn primary" id="stopPour">够了，停</button></div>`);
    const fill = wrap.querySelector("#oilFill");
    const word = wrap.querySelector("#oilWord");
    let ml = 0;
    let done = false;
    const stop = startLoop((dt) => {
      ml += dt * 1000;
      fill.style.width = `${Math.min(100, (ml / 3000) * 100)}%`;
      word.textContent = ml < 600 ? "油还很少" : ml < 900 ? "香气起来了" : ml <= 1300 ? "刚好" : ml < 2200 ? "有点多" : "太多了";
      if (ml >= 3000) {
        if (!done) {
          done = true;
          resolve({ ml: 3000, zone: "over" });
        }
        return false;
      }
      return true;
    });
    wrap.querySelector("#stopPour").addEventListener("click", () => {
      if (done) return;
      done = true;
      stop();
      const zone = ml < 600 ? "low" : ml < 900 ? "ok" : ml <= 1300 ? "good" : ml < 2200 ? "high" : "over";
      resolve({ ml: Math.round(ml), zone });
    });
  });
}

/* ---------- DAY9 砍柴 ---------- */
function G_chop() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">刀口走到<b>绿色区间</b>时砍下。<br>硬砍会更快耗尽体力。</div>
      <div class="game-body">
        <div class="chop-track"><div class="chop-zone"></div><div class="chop-marker" id="chopMarker"></div></div>
        <div class="chop-stats">
          <div class="meter-wrap">
            <div class="meter-label"><span>体力</span><span id="stWord">100</span></div>
            <div class="meter"><i id="stBar" style="width:100%;background:#7f9a91"></i></div>
          </div>
          <div class="meter-wrap">
            <div class="meter-label"><span>体温</span><span id="htWord">0</span></div>
            <div class="meter"><i id="htBar" style="width:0%;background:#a63a2f"></i></div>
          </div>
        </div>
        <div class="gaze-alert" id="gaze">他回头了</div>
        <button class="btn gaze-btn" id="hideBtn" type="button">躲到竹后</button>
      </div>
      <div class="game-foot">
        <button class="btn primary" id="chopBtn" type="button">砍</button>
        <div class="game-note">第 <span id="chopCount">0</span>/20 根 · <button id="sneakBtn" style="font-size:10px;color:#7f9a91;border-bottom:1px solid rgba(127,154,145,.5);padding:0" type="button">从小路去镇上</button></div>
      </div>`);

    const marker = wrap.querySelector("#chopMarker");
    const stBar = wrap.querySelector("#stBar");
    const stWord = wrap.querySelector("#stWord");
    const htBar = wrap.querySelector("#htBar");
    const htWord = wrap.querySelector("#htWord");
    const gaze = wrap.querySelector("#gaze");
    const hideBtn = wrap.querySelector("#hideBtn");
    const sneakBtn = wrap.querySelector("#sneakBtn");

    let stamina = 100;
    let heat = 0;
    let count = 0;
    let phase = 0;
    let done = false;
    let gazeTimer = null;
    let sneaked = false;
    let ateTown = false;
    let sugar = false;

    const refresh = () => {
      stBar.style.width = `${stamina}%`;
      htBar.style.width = `${heat}%`;
      stWord.textContent = String(Math.round(stamina));
      htWord.textContent = String(Math.round(heat));
      const c = wrap.querySelector("#chopCount");
      if (c) c.textContent = String(count);
    };

    const stop = startLoop((dt) => {
      if (done) return false;
      phase += dt * 3.2;
      marker.style.left = `${50 + 50 * Math.sin(phase)}%`;
      marker.dataset.pos = String(50 + 50 * Math.sin(phase));
      return true;
    });

    const end = (result) => {
      if (done) return;
      done = true;
      stop();
      if (gazeTimer) clearTimeout(gazeTimer);
      resolve({ ...result, stamina, heat, count, sneaked, ateTown, sugar });
    };

    let gazeActive = false;

    const triggerGaze = () => {
      if (done) return;
      gazeActive = true;
      gaze.classList.add("show");
      hideBtn.classList.add("show");
      clearTimeout(gazeTimer);
      gazeTimer = setTimeout(() => {
        if (!gazeActive) return;
        gazeActive = false;
        hideBtn.classList.remove("show");
        gaze.classList.remove("show");
        heat = clamp(heat + 14);
        stamina = clamp(stamina - 8);
        refresh();
        toast("他看见你了");
        if (heat >= 100) end({ failed: "heat" });
      }, 1200);
    };

    hideBtn.addEventListener("pointerdown", () => {
      if (!gazeActive) return;
      gazeActive = false;
      clearTimeout(gazeTimer);
      hideBtn.classList.remove("show");
      gaze.classList.remove("show");
      toast("你躲到了竹后");
    });

    const foot = wrap.querySelector(".game-foot");

    const renderFoot = () => {
      foot.innerHTML = `
        <button class="btn primary" type="button" data-chop>砍</button>
        <div class="game-note">第 <span id="chopCount">${count}</span>/20 根${
          sneaked
            ? " · 镇上已经去过了"
            : ` · <button data-sneak style="font-size:10px;color:#7f9a91;border-bottom:1px solid rgba(127,154,145,.5);padding:0" type="button">从小路去镇上</button>`
        }</div>`;
    };

    const doChop = () => {
      if (done) return;
      const pos = Number(marker.dataset.pos || 0);
      const good = pos >= 43 && pos <= 57;
      stamina = clamp(stamina + (good ? -3 : -7));
      heat = clamp(heat + (good ? 1 : 5));
      count += 1;
      refresh();
      if ([5, 10, 15].includes(count)) triggerGaze();
      if (count >= 20) {
        end({ failed: null });
        return;
      }
      if (heat >= 100) {
        end({ failed: "heat" });
        return;
      }
      if (stamina <= 0) end({ failed: "stamina" });
    };

    const openSneak = () => {
      if (done || sneaked) return;
      if (count < 8) {
        toast("还没砍够，现在走太显眼");
        return;
      }
      foot.innerHTML = `
        <div class="btn-row">
          <button class="btn small" data-town="water" type="button">买一瓶冰水</button>
          <button class="btn small" data-town="sugar" type="button">买两斤冰糖</button>
          <button class="btn small" data-town="back" type="button">不买了，回去</button>
        </div>`;
    };

    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-chop]")) {
        doChop();
        return;
      }
      if (e.target.closest("[data-sneak]")) {
        openSneak();
        return;
      }
      const townBtn = e.target.closest("[data-town]");
      if (!townBtn) return;
      const t = townBtn.dataset.town;
      if (t === "back") {
        renderFoot();
        return;
      }
      sneaked = true;
      ateTown = true;
      if (t === "sugar") {
        sugar = true;
        addItem("sugar");
        stamina = clamp(stamina + 10);
        heat = clamp(heat - 10);
        toast("你把两斤冰糖揣进怀里");
      } else {
        stamina = clamp(stamina + 30);
        heat = clamp(heat - 15);
        toast("冰水下肚，人活过来一半");
      }
      refresh();
      renderFoot();
    });

    renderFoot();
  });
}

/* ---------- DAY10 限时跑腿 ---------- */
function G_errand() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">小卖部在地图另一头。<b>九十秒</b>。<br>买到料酒，或者至少活着回来。</div>
      <div class="game-body">
        <div class="errand-clock"><span id="clock">90</span><small>剩余秒数</small></div>
        <div class="errand-scene" id="errandScene">你把围裙往身上一裹，出了院门。</div>
        <div class="errand-choices" id="errandChoices" style="position:absolute;left:8%;right:8%;bottom:14%"></div>
      </div>`);

    const clockEl = wrap.querySelector("#clock");
    const sceneEl = wrap.querySelector("#errandScene");
    const choicesEl = wrap.querySelector("#errandChoices");

    let time = 90;
    let done = false;
    let fedDog = false;
    let hasWine = false;
    let boughtWater = false;
    let soy = false;
    const token = state._token;

    const clock = setInterval(() => {
      if (token !== state._token) {
        clearInterval(clock);
        return;
      }
      time -= 1;
      clockEl.textContent = String(Math.max(0, time));
      if (time <= 15) clockEl.classList.add("urgent");
      if (time <= 0 && !done) {
        done = true;
        clearInterval(clock);
        resolve({ hasWine, fedDog, boughtWater, soy, timeLeft: 0, timeout: true });
      }
    }, 1000);

    const render = (text, options) => {
      sceneEl.innerHTML = text;
      choicesEl.innerHTML = "";
      options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.className = "btn small";
        btn.type = "button";
        btn.textContent = opt.label;
        btn.addEventListener("click", () => {
          if (done) return;
          choicesEl.innerHTML = "";
          opt.fn();
        });
        choicesEl.appendChild(btn);
      });
    };

    const step1 = () => {
      render("刚出院子，一条柴犬横在路中间。它不叫，只是看着你。", [
        {
          label: hasItem("cake") ? "掰半块焦饼扔过去" : "空着手，没东西可喂",
          fn: () => {
            if (hasItem("cake")) {
              fedDog = true;
              removeItem("cake");
              toast("狗低头吃饼，尾巴摇了两下");
            } else {
              toast("你摸了半天口袋，什么也没有");
            }
            step2();
          }
        },
        { label: "绕远路，从田边过去", fn: () => { time = Math.max(3, time - 25); toast("多走了二十五秒"); step2(); } },
        { label: "硬着头皮从它旁边过", fn: () => { addStat("poison", 8); toast("它咬了你一口，没出血，但很疼"); step2(); } }
      ]);
    };

    const step2 = () => {
      render("一个村民拉住你，说他侄子也想学厨，非让你听两句。", [
        { label: "打断他，先说赶时间", fn: () => { addStat("rep", -5); time = Math.max(3, time - 5); step3(); } },
        { label: "听他说完", fn: () => { addStat("rep", 6); time = Math.max(3, time - 20); step3(); } },
        { label: "说回来再听，先走", fn: () => { addStat("rep", -2); step3(); } }
      ]);
    };

    const step3 = () => {
      render("小卖部货架上只剩最后一瓶料酒。你口袋里的钱，刚刚好。", [
        { label: "买料酒", fn: () => { hasWine = true; done = true; clearInterval(clock); later(() => resolve({ hasWine, fedDog, boughtWater, soy, timeLeft: time, timeout: false }), 500); } },
        { label: "先买一瓶冰水", fn: () => { boughtWater = true; addStat("poison", -12); done = true; clearInterval(clock); later(() => resolve({ hasWine, fedDog, boughtWater, soy, timeLeft: time, timeout: false }), 500); } },
        { label: "顺手拿一瓶，没看清是酱油", fn: () => { soy = true; addStat("poison", 6); done = true; clearInterval(clock); later(() => resolve({ hasWine, fedDog, boughtWater, soy, timeLeft: time, timeout: false }), 500); } }
      ]);
    };

    step1();
  });
}

/* ---------- DAY10 最后一盘 ---------- */
function G_plate() {
  return new Promise((resolve) => {
    const wrap = mountGame(`
      <div class="game-tip">他把第一块夹到你碗里，说：<b>尝尝。</b><br>狗在门边看着。</div>
      <div class="game-body">
        <div class="plate-wrap"><div class="plate" id="plate"></div></div>
        <div class="dog" id="dog"></div>
      </div>
      <div class="final-actions">
        <button class="btn" id="eatOne" type="button">先吃一块</button>
        <button class="btn danger" id="eatAll" type="button">把整盘吃完</button>
        <button class="btn primary" id="knockBtn" type="button">假装手滑，把盘子碰翻</button>
      </div>`);

    const plate = wrap.querySelector("#plate");
    const dog = wrap.querySelector("#dog");
    let ate = false;
    let dragged = false;
    let done = false;
    let startX = 0;
    let dx = 0;

    const finish = (result) => {
      if (done) return;
      done = true;
      resolve({ ate, ...result });
    };

    wrap.querySelector("#eatOne").addEventListener("click", () => {
      if (done || ate) return;
      ate = true;
      addStat("face", 6);
      addStat("poison", 12);
      toast("你吃了。他满意地看着你。");
      plate.classList.add("hint");
    });

    wrap.querySelector("#eatAll").addEventListener("click", () => {
      if (done) return;
      addStat("poison", 55);
      finish({ ateAll: true, knocked: false });
    });

    const knock = () => {
      if (done) return;
      plate.style.transition = "transform .45s ease, opacity .45s";
      plate.style.transform = "translateX(150px) rotate(18deg)";
      plate.style.opacity = ".2";
      dog.classList.add("show");
      later(() => finish({ ateAll: false, knocked: true }), 900);
    };

    wrap.querySelector("#knockBtn").addEventListener("click", () => {
      if (!ate) addStat("suspicion", 15);
      knock();
    });

    plate.addEventListener("pointerdown", (e) => {
      if (done) return;
      dragged = true;
      startX = e.clientX;
      plate.setPointerCapture(e.pointerId);
      plate.style.cursor = "grabbing";
    });
    plate.addEventListener("pointermove", (e) => {
      if (!dragged || done) return;
      dx = e.clientX - startX;
      plate.style.transform = `translateX(${dx}px) rotate(${dx * 0.04}deg)`;
    });
    plate.addEventListener("pointerup", () => {
      if (!dragged || done) return;
      dragged = false;
      plate.style.cursor = "grab";
      if (Math.abs(dx) > 110) {
        if (!ate) addStat("suspicion", 15);
        knock();
      } else {
        plate.style.transform = "none";
      }
    });

    addStat("poison", 0, true);
    plate.classList.add("hint");
  });
}

const GAMES = {
  pinch: G_pinch,
  shell: G_shell,
  pork: G_pork,
  fire: G_fire,
  darkSearch: G_darkSearch,
  pancake: G_pancake,
  wash: G_wash,
  drive: G_drive,
  window8: G_window8,
  oil: G_oil,
  chop: G_chop,
  errand: G_errand,
  plate: G_plate
};
