/* 核心：存档、数值、章节地图、对话、结局 */

const SAVE_KEY = "taohuawu.save.v2";
const $ = (sel) => document.querySelector(sel);

const el = {
  hudTitle: $("#hud-title"),
  stats: $("#stats"),
  hub: $("#screen-hub"),
  day: $("#screen-day"),
  gallery: $("#screen-gallery"),
  scene: $("#scene"),
  sceneArt: $("#scene-art"),
  photo: $("#scene-photo"),
  stills: $("#stills"),
  playfield: $("#playfield"),
  caption: $("#caption"),
  dialog: $("#dialog"),
  dialogName: $("#dialog-name"),
  dialogText: $("#dialog-text"),
  dialogNext: $("#dialog-next"),
  choices: $("#choices"),
  modal: $("#modal"),
  toastWrap: $("#toast-wrap")
};

/* ---------- 存档 ---------- */
function defaultState() {
  return {
    stats: { face: 50, suspicion: 0, poison: 0, rep: 50, escape: 0 },
    days: {},
    clues: [],
    items: [],
    flags: {},
    currentDay: null
  };
}

let state = loadState();
let timers = [];
let tapHandler = null;

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      days: parsed.days || {},
      clues: Array.isArray(parsed.clues) ? parsed.clues : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
      flags: parsed.flags || {}
    };
  } catch (e) {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    /* 本地存档不可用时忽略 */
  }
}

function ensureRec(id) {
  if (!state.days[id]) state.days[id] = { cleared: false, endings: [], attempts: 0 };
  if (!Array.isArray(state.days[id].endings)) state.days[id].endings = [];
  return state.days[id];
}

function isUnlocked(index) {
  if (index <= 1) return true;
  const prev = DAYS[index - 2];
  return !!(state.days[prev.id] && state.days[prev.id].cleared);
}

function clearedCount() {
  return DAYS.filter((d) => state.days[d.id] && state.days[d.id].cleared).length;
}

function collectedCount() {
  return DAYS.reduce((n, d) => n + ((state.days[d.id] && state.days[d.id].endings.length) || 0), 0);
}

function allPreviousCleared() {
  return DAYS.slice(0, 9).every((d) => state.days[d.id] && state.days[d.id].cleared);
}

/* ---------- 数值 ---------- */
function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

const STAT_LABEL = { face: "体面", suspicion: "疑心", poison: "身子", rep: "口碑", escape: "路" };

function faceWord(v) {
  if (v >= 75) return "撑得住";
  if (v >= 45) return "尚可";
  if (v >= 20) return "有点挂不住";
  return "挂不住";
}
function suspicionWord(v) {
  if (v < 25) return "平稳";
  if (v < 55) return "起疑";
  if (v < 80) return "盯着你";
  return "要加菜了";
}
function poisonWord(v) {
  if (v < 30) return "还稳";
  if (v < 60) return "发沉";
  if (v < 85) return "翻江倒海";
  return "撑不住";
}
function repWord(v) {
  if (v >= 70) return "服众";
  if (v >= 40) return "寻常";
  return "没人理";
}

function renderHUD() {
  const s = state.stats;
  const rows = [
    ["face", "体面", faceWord(s.face), s.face],
    ["suspicion", "疑心", suspicionWord(s.suspicion), s.suspicion],
    ["poison", "身子", poisonWord(s.poison), s.poison],
    ["rep", "口碑", repWord(s.rep), s.rep]
  ];
  let html = rows
    .map(
      ([key, name, word, val]) => `
      <div class="stat ${key} ${(key === "suspicion" && val >= 70) || (key === "poison" && val >= 80) ? "warn" : ""}">
        <div class="stat-top"><span class="stat-name">${name}</span><span class="stat-word">${word}</span></div>
        <div class="stat-track"><i style="width:${clamp(val)}%"></i></div>
      </div>`
    )
    .join("");
  if (s.escape > 0) {
    html += `
      <div class="stat escape">
        <div class="stat-top"><span class="stat-name">路</span><span class="stat-word">${Math.round(s.escape)}%</span></div>
        <div class="stat-track"><i style="width:${clamp(s.escape)}%"></i></div>
      </div>`;
  }
  el.stats.innerHTML = html;
}

function addStat(key, delta, silent) {
  if (!(key in state.stats)) return;
  const before = state.stats[key];
  state.stats[key] = clamp(state.stats[key] + delta);
  if (!silent && state.stats[key] !== before) {
    const d = state.stats[key] - before;
    toast(`${STAT_LABEL[key]} ${d > 0 ? "+" : ""}${d}`);
  }
  saveState();
  renderHUD();
}

function changeStats(obj, silent) {
  Object.keys(obj).forEach((k, i) => addStat(k, obj[k], silent || i < Object.keys(obj).length - 1));
}

function unlockClue(id) {
  if (!id || state.clues.includes(id)) return;
  state.clues.push(id);
  state.stats.escape = clamp(state.stats.escape + 4);
  saveState();
  renderHUD();
  toast("记下一条情报");
}

function addItem(id) {
  if (!id || state.items.includes(id)) return;
  state.items.push(id);
  saveState();
  toast(`得到：${ITEMS[id] || id}`);
}

function removeItem(id) {
  const idx = state.items.indexOf(id);
  if (idx >= 0) {
    state.items.splice(idx, 1);
    saveState();
  }
}

function hasItem(id) {
  return state.items.includes(id);
}

/* ---------- 提示 ---------- */
function toast(text) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = text;
  el.toastWrap.appendChild(node);
  setTimeout(() => node.remove(), 1800);
}

/* ---------- 计时器 ---------- */
function later(fn, ms) {
  const id = setTimeout(fn, ms);
  timers.push(id);
  return id;
}
function every(fn, ms) {
  const id = setInterval(fn, ms);
  timers.push(id);
  return id;
}
function clearTimers() {
  timers.forEach((id) => {
    clearTimeout(id);
    clearInterval(id);
  });
  timers = [];
}
function alive(token) {
  return token === state._token;
}

/* ---------- 对话引擎 ---------- */
const D = {
  _typing: false,
  _timer: null,

  clear() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this._typing = false;
    if (tapHandler) {
      el.dialog.removeEventListener("pointerdown", tapHandler);
      tapHandler = null;
    }
    el.choices.innerHTML = "";
    el.dialogNext.classList.remove("show");
    el.dialogName.textContent = "";
    el.dialogText.textContent = "";
  },

  show() {
    el.dialog.classList.remove("hidden");
  },

  hide() {
    el.dialog.classList.add("hidden");
  },

  say(who, text, opts = {}) {
    return new Promise((resolve) => {
      this.clear();
      el.playfield.innerHTML = "";
      this.show();
      el.dialogName.textContent = who === "旁白" ? "" : who;
      el.dialogName.className = "dialog-name" + (who === "旁白" ? " narration" : "");
      el.dialogText.textContent = "";
      let i = 0;
      let typing = true;
      const speed = opts.speed || 17;

      const finishTyping = () => {
        if (!typing) return;
        typing = false;
        clearInterval(this._timer);
        this._timer = null;
        el.dialogText.textContent = text;
        el.dialogNext.classList.add("show");
        this._typing = false;
      };

      this._typing = true;
      this._timer = setInterval(() => {
        i += 1;
        el.dialogText.textContent = text.slice(0, i);
        if (i >= text.length) finishTyping();
      }, speed);
      timers.push(this._timer);

      const handler = (e) => {
        if (e.target.closest("button")) return;
        if (typing) {
          finishTyping();
          return;
        }
        el.dialog.removeEventListener("pointerdown", handler);
        tapHandler = null;
        el.dialogNext.classList.remove("show");
        resolve();
      };
      tapHandler = handler;
      el.dialog.addEventListener("pointerdown", handler);
    });
  },

  choice(prompt, options) {
    return new Promise((resolve) => {
      this.clear();
      el.playfield.innerHTML = "";
      this.show();
      el.dialogName.textContent = "";
      el.dialogName.className = "dialog-name narration";
      el.dialogText.textContent = prompt || "";
      el.choices.innerHTML = "";
      options.forEach((opt, i) => {
        const value = typeof opt === "string" ? opt : opt.value;
        const label = typeof opt === "string" ? opt : opt.label;
        const hint = typeof opt === "string" ? "" : opt.hint;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.i = String(i + 1).padStart(2, "0");
        btn.innerHTML = `<span class="c-label">${label}</span>${hint ? `<span class="c-hint">${hint}</span>` : ""}`;
        btn.addEventListener("click", () => {
          el.choices.innerHTML = "";
          resolve(value);
        });
        el.choices.appendChild(btn);
      });
    });
  },

  note(text) {
    toast(text);
  },

  caption(text, ms = 2600) {
    if (!el.caption) return;
    el.caption.textContent = text;
    el.caption.classList.add("show");
    later(() => el.caption.classList.remove("show"), ms);
  },

  reaction(src, cap = "", ms = 3400) {
    const box = $("#reaction");
    if (!box) return;
    const img = $("#reaction-img");
    const label = $("#reaction-cap");
    if (img) {
      img.src = src;
      img.alt = cap;
    }
    if (label) label.textContent = cap;
    box.classList.remove("show");
    void box.offsetWidth;
    box.classList.add("show");
    later(() => box.classList.remove("show"), ms);
  },

  wait(ms) {
    return new Promise((resolve) => later(resolve, ms));
  }
};

/* ---------- 场景画面 ---------- */
const ART = {
  stove() {
    return `
      <rect x="250" y="20" width="86" height="230" fill="#d8dccb" opacity=".05"/>
      <path d="M250 20 L336 250 L260 250 L200 20 Z" fill="#e8e2cf" opacity=".04"/>
      <ellipse cx="195" cy="480" rx="150" ry="60" fill="#000" opacity=".35"/>
      <rect x="0" y="472" width="390" height="228" fill="#16120f"/>
      <rect x="0" y="468" width="390" height="7" fill="#2e261d"/>
      <path d="M72 474 Q86 540 195 540 Q304 540 318 474" fill="#241b15" stroke="#3a2c20" stroke-width="2"/>
      <ellipse cx="195" cy="470" rx="122" ry="36" fill="#0b0907"/>
      <ellipse cx="195" cy="466" rx="108" ry="28" fill="#5a2418"/>
      <ellipse cx="195" cy="463" rx="88" ry="18" fill="#8a3524"/>
      <ellipse cx="168" cy="459" rx="26" ry="7" fill="#c0563d" opacity=".55"/>
      <g class="steam" fill="none" stroke="#e9e4d8" stroke-linecap="round">
        <path d="M150 438 q-14 -46 6 -84" stroke-width="9" opacity=".10"/>
        <path d="M196 432 q12 -52 -4 -96" stroke-width="11" opacity=".12"/>
        <path d="M240 440 q-10 -40 8 -74" stroke-width="8" opacity=".10"/>
      </g>
      <circle cx="195" cy="470" r="160" fill="url(#lampGlow)" opacity=".5"/>
      <g stroke="#4a3d2c" stroke-width="2" opacity=".6">
        <line x1="40" y1="120" x2="40" y2="240"/>
        <path d="M28 240 q12 26 24 0" fill="none"/>
        <line x1="70" y1="120" x2="70" y2="210"/>
        <rect x="62" y="210" width="16" height="40" rx="2" fill="none"/>
      </g>
      <rect x="0" y="620" width="390" height="80" fill="#0a0806"/>`;
  },
  cups() {
    return `
      <rect x="0" y="0" width="390" height="700" fill="#141a18"/>
      <rect x="30" y="60" width="86" height="180" fill="#cfd6c8" opacity=".07"/>
      <path d="M116 60 L210 300 L96 300 Z" fill="#dfe6d5" opacity=".04"/>
      <g class="steam" fill="none" stroke="#e9e4d8" stroke-linecap="round">
        <path d="M120 430 q-16 -50 4 -92" stroke-width="10" opacity=".08"/>
        <path d="M195 420 q14 -56 -2 -104" stroke-width="12" opacity=".10"/>
        <path d="M270 430 q-12 -44 6 -82" stroke-width="9" opacity=".08"/>
      </g>
      <path d="M60 470 L330 470 L360 700 L30 700 Z" fill="#1d211c"/>
      <rect x="0" y="464" width="390" height="10" fill="#2c3029"/>
      <g fill="#e6e0d2">
        <path d="M110 392 h48 l-5 58 h-38 z" opacity=".86"/>
        <path d="M183 392 h48 l-5 58 h-38 z" opacity=".9"/>
        <path d="M256 392 h48 l-5 58 h-38 z" opacity=".86"/>
      </g>
      <g fill="#2a2620" opacity=".6">
        <ellipse cx="134" cy="396" rx="20" ry="4"/>
        <ellipse cx="207" cy="396" rx="20" ry="4"/>
        <ellipse cx="280" cy="396" rx="20" ry="4"/>
      </g>
      <g fill="#0e1210" opacity=".82">
        <ellipse cx="128" cy="300" rx="34" ry="52"/>
        <ellipse cx="262" cy="306" rx="32" ry="48"/>
      </g>
      <path d="M128 254 q-6 -26 10 -34 q18 8 14 34" fill="#0b0f0d"/>
      <path d="M262 262 q-6 -24 9 -32 q17 8 13 32" fill="#0b0f0d"/>
      <circle cx="195" cy="300" r="150" fill="url(#lampGlow)" opacity=".35"/>`;
  },
  pork() {
    return `
      <rect x="0" y="0" width="390" height="700" fill="#1b1512"/>
      <ellipse cx="195" cy="470" rx="180" ry="70" fill="#000" opacity=".4"/>
      <rect x="0" y="470" width="390" height="230" fill="#191310"/>
      <path d="M80 476 Q96 548 195 548 Q294 548 310 476" fill="#2a1d16" stroke="#3d2b20" stroke-width="2"/>
      <ellipse cx="195" cy="472" rx="112" ry="34" fill="#3a1c12"/>
      <ellipse cx="195" cy="468" rx="92" ry="25" fill="#6b3219"/>
      <ellipse cx="170" cy="462" rx="30" ry="12" fill="#8a4a24" opacity=".85"/>
      <ellipse cx="218" cy="468" rx="24" ry="9" fill="#9a5a2e" opacity=".6"/>
      <g transform="rotate(-78 96 432)">
        <rect x="70" y="414" width="86" height="30" rx="8" fill="#3a4a34"/>
        <rect x="142" y="420" width="22" height="18" fill="#2a3826"/>
      </g>
      <g class="steam" fill="none" stroke="#e9e4d8" stroke-linecap="round">
        <path d="M160 430 q-12 -44 6 -80" stroke-width="9" opacity=".09"/>
        <path d="M216 424 q12 -50 -2 -92" stroke-width="11" opacity=".1"/>
      </g>
      <g transform="translate(300 300)" opacity=".9">
        <path d="M0 0 q46 -20 62 22 l-8 120 h-66 z" fill="#120f0c"/>
        <path d="M2 20 q40 -16 54 16" fill="none" stroke="#2a231c" stroke-width="3"/>
        <rect x="-14" y="132" width="86" height="10" fill="#241d16"/>
        <rect x="-10" y="142" width="8" height="64" fill="#241d16"/>
        <rect x="64" y="142" width="8" height="64" fill="#241d16"/>
      </g>
      <circle cx="195" cy="300" r="180" fill="url(#lampGlow)" opacity=".38"/>`;
  },
  corridor() {
    return `
      <rect x="0" y="0" width="390" height="700" fill="#0a0e0c"/>
      <path d="M0 0 L160 270 L160 470 L0 700 Z" fill="#121714"/>
      <path d="M390 0 L230 270 L230 470 L390 700 Z" fill="#101512"/>
      <rect x="160" y="270" width="70" height="200" fill="#050706"/>
      <rect x="222" y="278" width="5" height="186" fill="#e8c07a" opacity=".5"/>
      <path d="M164 270 L164 470" stroke="#2a2f2a" stroke-width="2"/>
      <circle cx="195" cy="300" r="160" fill="url(#lampGlow)" opacity=".18"/>
      <g fill="#1c211d">
        <rect x="40" y="150" width="26" height="240"/>
        <rect x="86" y="120" width="18" height="290"/>
        <rect x="290" y="140" width="24" height="260"/>
        <rect x="326" y="170" width="16" height="220"/>
      </g>
      <g opacity=".8">
        <ellipse cx="146" cy="620" rx="34" ry="10" fill="#0a0c0a"/>
        <path d="M122 610 h48 l-4 -14 h-40 z" fill="#3a3730"/>
        <ellipse cx="146" cy="596" rx="24" ry="7" fill="#4a453b"/>
      </g>
      <g class="steam" fill="none" stroke="#cfd6c8" stroke-linecap="round">
        <path d="M240 420 q10 -40 -4 -70" stroke-width="8" opacity=".07"/>
      </g>`;
  },
  pancake() {
    return `
      <rect x="0" y="0" width="390" height="700" fill="#16130f"/>
      <ellipse cx="195" cy="500" rx="180" ry="66" fill="#000" opacity=".4"/>
      <rect x="0" y="486" width="390" height="214" fill="#1a1510"/>
      <ellipse cx="195" cy="500" rx="120" ry="40" fill="#2a241c"/>
      <g>
        <ellipse cx="195" cy="466" rx="96" ry="30" fill="#241d16"/>
        <ellipse cx="195" cy="452" rx="88" ry="27" fill="#1d1711"/>
        <ellipse cx="195" cy="438" rx="78" ry="24" fill="#16110c"/>
        <ellipse cx="195" cy="424" rx="66" ry="21" fill="#100c08"/>
        <ellipse cx="195" cy="412" rx="52" ry="17" fill="#0b0806"/>
        <path d="M120 428 q30 -12 62 -8" stroke="#3a2c1e" stroke-width="2" fill="none" opacity=".7"/>
        <path d="M210 402 q26 -8 44 -2" stroke="#3a2c1e" stroke-width="2" fill="none" opacity=".6"/>
      </g>
      <g transform="rotate(18 300 470)" opacity=".8">
        <rect x="286" y="330" width="5" height="180" fill="#6a5436"/>
        <rect x="300" y="330" width="5" height="180" fill="#6a5436"/>
      </g>
      <circle cx="195" cy="330" r="170" fill="url(#lampGlow)" opacity=".36"/>`;
  },
  board() {
    return `
      <rect x="0" y="0" width="390" height="700" fill="#121513"/>
      <rect x="0" y="450" width="390" height="250" fill="#1a1c17"/>
      <rect x="34" y="330" width="322" height="150" rx="8" fill="#3a3021"/>
      <rect x="40" y="336" width="310" height="138" rx="6" fill="#4a3e2a"/>
      <path d="M68 384 q120 -18 250 0 q10 44 0 84 q-130 16 -250 0 q-10 -42 0 -84 z" fill="#e2d6bd"/>
      <path d="M92 400 q96 -12 200 0" stroke="#c9bca3" stroke-width="2" fill="none"/>
      <g transform="rotate(-12 300 360)">
        <rect x="286" y="250" width="30" height="96" rx="4" fill="#8d8f88"/>
        <rect x="256" y="336" width="90" height="26" rx="10" fill="#b8bab2"/>
      </g>
      <g fill="#e9e4d8" opacity=".35">
        <circle cx="120" cy="360" r="1.6"/>
        <circle cx="150" cy="352" r="1.2"/>
        <circle cx="210" cy="356" r="1.5"/>
        <circle cx="246" cy="366" r="1.2"/>
        <circle cx="170" cy="372" r="1"/>
      </g>
      <circle cx="195" cy="320" r="170" fill="url(#lampGlow)" opacity=".3"/>`;
  },
  tractor() {
    return `
      <defs>
        <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7a6234" stop-opacity=".55"/>
          <stop offset=".5" stop-color="#2a2a1c"/>
          <stop offset="1" stop-color="#0c0e0a"/>
        </linearGradient>
      </defs>
      <rect width="390" height="700" fill="url(#dusk)"/>
      <circle cx="300" cy="250" r="46" fill="#e8c07a" opacity=".22"/>
      <circle cx="300" cy="250" r="120" fill="url(#lampGlow)" opacity=".5"/>
      <path d="M0 380 q90 -46 190 -30 q110 18 200 -6 L390 700 L0 700 Z" fill="#1b1c12"/>
      <g stroke="#3d3a22" stroke-width="1" opacity=".5">
        <path d="M0 430 q120 -20 390 -10"/>
        <path d="M0 480 q120 -18 390 -6"/>
        <path d="M0 530 q120 -16 390 -2"/>
        <path d="M0 580 q120 -14 390 2"/>
        <path d="M0 630 q120 -12 390 6"/>
      </g>
      <path d="M0 520 q70 -20 150 -4 l-10 30 q-80 -16 -140 6 z" fill="#2a2116"/>
      <g transform="translate(228 430) rotate(-9)">
        <rect x="0" y="0" width="58" height="36" rx="4" fill="#4a3a24"/>
        <rect x="8" y="-16" width="34" height="18" rx="3" fill="#3a2c1a"/>
        <circle cx="12" cy="42" r="15" fill="#14130f" stroke="#4a453a" stroke-width="4"/>
        <circle cx="50" cy="48" r="20" fill="#14130f" stroke="#4a453a" stroke-width="5"/>
        <rect x="58" y="6" width="16" height="8" fill="#3a2c1a"/>
      </g>
      <g fill="#0e100b" opacity=".9">
        <ellipse cx="96" cy="404" rx="5" ry="16"/>
        <ellipse cx="116" cy="400" rx="5" ry="17"/>
        <ellipse cx="140" cy="402" rx="5" ry="16"/>
      </g>
      <path d="M250 470 q30 -8 44 2 l6 26 q-28 10 -56 2 z" fill="#2b2214"/>`;
  },
  noodle() {
    return `
      <rect x="0" y="0" width="390" height="700" fill="#141210"/>
      <ellipse cx="195" cy="510" rx="170" ry="60" fill="#000" opacity=".4"/>
      <rect x="0" y="500" width="390" height="200" fill="#1a1611"/>
      <ellipse cx="195" cy="500" rx="128" ry="46" fill="#26211a"/>
      <path d="M80 492 q8 74 115 74 q107 0 115 -74 z" fill="#2e281f"/>
      <ellipse cx="195" cy="492" rx="115" ry="40" fill="#0f0d0a"/>
      <ellipse cx="195" cy="490" rx="98" ry="31" fill="#c9a64e"/>
      <ellipse cx="195" cy="488" rx="92" ry="27" fill="#a4863a"/>
      <path d="M120 486 q70 -10 152 0" stroke="#e8d9a0" stroke-width="3" fill="none" opacity=".6"/>
      <path d="M130 496 q66 -8 138 2" stroke="#f0e6c0" stroke-width="1.5" fill="none" opacity=".4"/>
      <g transform="rotate(24 300 380)" opacity=".8">
        <rect x="286" y="290" width="4" height="180" fill="#6a5436"/>
        <rect x="298" y="290" width="4" height="180" fill="#6a5436"/>
      </g>
      <g class="steam" fill="none" stroke="#e9e4d8" stroke-linecap="round">
        <path d="M150 450 q-14 -46 4 -82" stroke-width="9" opacity=".09"/>
        <path d="M210 444 q14 -52 -2 -94" stroke-width="11" opacity=".1"/>
      </g>
      <circle cx="195" cy="330" r="170" fill="url(#lampGlow)" opacity=".34"/>`;
  },
  bamboo() {
    let stalks = "";
    const xs = [26, 68, 104, 148, 196, 238, 280, 322, 364];
    xs.forEach((x, i) => {
      const lean = (i % 2 ? 1 : -1) * (6 + (i % 3) * 4);
      stalks += `<path d="M${x} 700 Q${x + lean} 420 ${x + lean * 2} 96" stroke="#5d6b42" stroke-width="${10 + (i % 3) * 3}" opacity="${0.45 + (i % 4) * 0.09}" fill="none"/>`;
      for (let y = 180 + (i % 3) * 40; y < 640; y += 92) {
        stalks += `<path d="M${x - 16} ${y} q16 -8 30 0" stroke="#4a5634" stroke-width="2" opacity=".5" fill="none"/>`;
      }
    });
    return `
      <rect width="390" height="700" fill="#20261a"/>
      <rect width="390" height="700" fill="#7a8a52" opacity=".06"/>
      <circle cx="280" cy="140" r="90" fill="#e8dca0" opacity=".14"/>
      <circle cx="280" cy="140" r="170" fill="url(#lampGlow)" opacity=".35"/>
      ${stalks}
      <g fill="#e8dca0" opacity=".12">
        <circle cx="120" cy="260" r="24"/>
        <circle cx="250" cy="360" r="16"/>
        <circle cx="80" cy="430" r="12"/>
        <circle cx="320" cy="500" r="18"/>
      </g>
      <g transform="translate(300 560) rotate(20)" opacity=".85">
        <rect x="0" y="0" width="8" height="90" fill="#6a5436"/>
        <path d="M-6 0 h20 l-6 34 h-10 z" fill="#9a9c94"/>
      </g>
      <path d="M0 660 q100 -10 200 0 q96 10 190 0 L390 700 L0 700 Z" fill="#161a10"/>`;
  },
  plate() {
    return `
      <rect x="0" y="0" width="390" height="700" fill="#1a1310"/>
      <rect x="0" y="470" width="390" height="230" fill="#211814"/>
      <ellipse cx="195" cy="480" rx="160" ry="56" fill="#000" opacity=".35"/>
      <ellipse cx="178" cy="470" rx="122" ry="44" fill="#2a211a"/>
      <ellipse cx="178" cy="464" rx="112" ry="37" fill="#cfc7b7" opacity=".85"/>
      <ellipse cx="178" cy="460" rx="86" ry="26" fill="#5a2418"/>
      <g fill="#7a3a24" opacity=".95">
        <ellipse cx="150" cy="456" rx="24" ry="12"/>
        <ellipse cx="178" cy="450" rx="26" ry="13"/>
        <ellipse cx="206" cy="458" rx="22" ry="11"/>
        <ellipse cx="190" cy="466" rx="20" ry="9"/>
      </g>
      <path d="M120 452 q20 -10 40 -2" stroke="#c9a64e" stroke-width="2" fill="none" opacity=".5"/>
      <g transform="translate(292 500)" opacity=".9">
        <path d="M0 20 q34 -14 58 4 q10 22 -4 34 h-52 q-14 -16 -2 -38 z" fill="#7a5c34"/>
        <path d="M-6 12 q-18 -8 -16 -26 q16 2 22 16" fill="#7a5c34"/>
        <path d="M8 8 q2 -18 20 -18 q0 18 -12 24" fill="#7a5c34"/>
        <rect x="10" y="56" width="8" height="20" fill="#6a4e2c"/>
        <rect x="34" y="56" width="8" height="20" fill="#6a4e2c"/>
      </g>
      <circle cx="195" cy="330" r="180" fill="url(#lampGlow)" opacity=".3"/>`;
  }
};

function sceneSVG(day) {
  const tint = day.tint || "#3a3326";
  return `<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${tint}" stop-opacity=".9"/>
        <stop offset=".55" stop-color="#121512"/>
        <stop offset="1" stop-color="#070a08"/>
      </linearGradient>
      <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#f0c078" stop-opacity=".5"/>
        <stop offset="1" stop-color="#f0c078" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="390" height="700" fill="url(#bgGrad)"/>
    ${ART[day.art] ? ART[day.art]() : ""}
  </svg>`;
}

function renderScene(day) {
  const cover = day.cover;
  if (cover) {
    el.photo.style.backgroundImage = `url("${cover}")`;
    el.photo.style.backgroundPosition = day.focal || "50% 42%";
    el.photo.classList.add("on");
    el.scene.classList.add("has-photo");
    el.sceneArt.style.opacity = "0";
    el.sceneArt.innerHTML = "";
    return;
  }
  const first = day.stills && day.stills[0];
  if (first) {
    el.photo.style.backgroundImage = `url("${first.src}")`;
    el.photo.style.backgroundPosition = "50% 42%";
    el.photo.classList.add("on");
    el.scene.classList.add("has-photo");
    el.sceneArt.style.opacity = "0";
    el.sceneArt.innerHTML = "";
    return;
  }
  el.photo.classList.remove("on");
  el.scene.classList.remove("has-photo");
  el.sceneArt.style.opacity = "0";
  later(() => {
    el.sceneArt.innerHTML = sceneSVG(day);
    el.sceneArt.style.opacity = "1";
  }, 60);
}

/* ---------- 每日剧照 ---------- */
function showStills(dayId) {
  const day = DAYS.find((d) => d.id === dayId);
  if (!day || !day.stills || !day.stills.length) {
    toast("这一天的照片还没洗出来。");
    return;
  }
  const items = day.stills
    .map(
      (s, i) => `
      <figure class="still">
        <img src="${s.src}" alt="${s.cap}" loading="lazy">
        <figcaption class="s-cap">${String(i + 1).padStart(2, "0")} · ${s.cap}</figcaption>
      </figure>`
    )
    .join("");
  el.stills.innerHTML = `
    <div class="stills-head">
      <div>
        <div class="stills-kicker">DAY ${String(day.index).padStart(2, "0")} · 剧照</div>
        <div class="stills-title">${day.title}</div>
      </div>
      <button class="stills-close" id="stills-close" type="button">关闭</button>
    </div>
    <div class="stills-scroll">${items}</div>`;
  el.stills.classList.remove("hidden");
}

/* ---------- 章节地图 ---------- */
function renderHub() {
  const phone = $("#phone");
  phone.classList.add("paper");
  phone.classList.remove("in-day");
  const cleared = clearedCount();
  const collected = collectedCount();
  const next = DAYS.find(
    (d) => isUnlocked(d.index) && !(state.days[d.id] && state.days[d.id].cleared)
  );
  let rows = "";
  DAYS.forEach((day) => {
    const rec = state.days[day.id] || { cleared: false, endings: [] };
    const unlocked = isUnlocked(day.index);
    const got = rec.endings.length;
    const isNext = !!next && next.id === day.id;
    rows += `
      <button class="day-row ${unlocked ? "" : "locked"} ${isNext ? "is-next" : ""}" data-day="${day.id}" type="button">
        <span class="r-num">${String(day.index).padStart(2, "0")}</span>
        <span class="r-main">
          <span class="r-title">${unlocked ? day.title : "雾还没散"}</span>
          <span class="r-sub">${unlocked ? `${day.guest} · ${day.subtitle}` : "先把前一天过完"}</span>
        </span>
        <span class="r-mark">${unlocked ? `${got}/${day.endings.length}` : "—"}</span>
      </button>`;
  });
  const continueLabel = !cleared
    ? "开始 · 第 1 天"
    : next
      ? `继续 · 第 ${next.index} 天`
      : "重走最后一天";

  el.hub.innerHTML = `
    <div class="hub-hero">
      <img class="hub-key" src="assets/keyart/hero.jpg" alt="傍晚的桃花坞小院">
      <div class="hub-hero-title">
        <span>逃出桃花坞</span>
        <em>慢综艺 · 十日 · 真人实景</em>
      </div>
    </div>
    <div class="hub-body">
      <div class="hub-meta">
        <span>已过 <b>${cleared}</b> / 10 天</span>
        <span>结局 <b>${collected}</b> / ${TOTAL_ENDINGS}</span>
      </div>
      <div class="hub-actions">
        <button type="button" data-act="continue"><span>${continueLabel}</span><i>→</i></button>
      </div>
      <div class="hub-cast">
        <figure class="cast-card">
          <img src="assets/reactions/huang-hold-laugh.png" alt="黄老师" loading="lazy" style="object-position:50% 22%">
          <figcaption><b>黄老师</b><em>掌勺</em></figcaption>
        </figure>
        <figure class="cast-card">
          <img src="assets/reactions/he-stare-2.png" alt="何管家" loading="lazy" style="object-position:58% 26%">
          <figcaption><b>何管家</b><em>管家</em></figcaption>
        </figure>
      </div>
      <div class="hub-section-head"><span>十日菜单</span><span>10 DAYS</span></div>
      <div class="hub-path">${rows}</div>
      <div class="hub-foot"><p>第十天之后，路还在。</p></div>
    </div>`;
}

el.hub.addEventListener("click", (e) => {
  const actBtn = e.target.closest("[data-act]");
  if (actBtn) {
    const act = actBtn.dataset.act;
    if (act === "continue") {
      const next = DAYS.find(
        (d) => isUnlocked(d.index) && !(state.days[d.id] && state.days[d.id].cleared)
      );
      startDay(next ? next.id : "day10");
      return;
    }
    if (act === "gallery") {
      showGallery();
      return;
    }
  }
  const card = e.target.closest(".day-row");
  if (!card) return;
  const day = DAYS.find((d) => d.id === card.dataset.day);
  if (!day) return;
  if (!isUnlocked(day.index)) {
    toast("雾还没散。先把前一天过完。");
    return;
  }
  startDay(day.id);
});

/* ---------- 结局图鉴 ---------- */
function showGallery() {
  if (state.currentDay) {
    toast("先把这一天走完。");
    return;
  }
  el.day.classList.add("hidden");
  el.hub.classList.add("hidden");
  el.gallery.classList.remove("hidden");
  el.hudTitle.textContent = "桃花坞";
  const phone = $("#phone");
  phone.classList.add("paper");
  phone.classList.remove("in-day");

  const collected = collectedCount();
  let sections = "";
  DAYS.forEach((day) => {
    const rec = state.days[day.id] || { endings: [] };
    const got = rec.endings.length;
    let cards = "";
    day.endings.forEach((ending) => {
      const unlocked = rec.endings.includes(ending.id);
      if (!unlocked) {
        cards += `<div class="g-card locked"><div class="g-type">未显影</div><div class="g-title">？？？</div></div>`;
      } else {
        cards += `
          <div class="g-card">
            <div class="g-type">${ENDING_TYPES[ending.type]}${ending.id === "etrue" ? " · 真结局" : ""}</div>
            <div class="g-title">${ending.title}</div>
            <div class="g-desc">${ending.desc}</div>
            ${ending.type === "secret" ? '<div class="g-stamp">藏</div>' : ""}
          </div>`;
      }
    });
    sections += `
      <div class="g-section">
        <h3>DAY ${String(day.index).padStart(2, "0")} · ${day.title}<span>${got}/${day.endings.length}</span></h3>
        <div class="g-grid">${cards}</div>
      </div>`;
  });

  const clueList = Object.keys(CLUES)
    .map((id) =>
      state.clues.includes(id)
        ? `<li>${CLUES[id]}</li>`
        : `<li class="locked">尚未记录的情报</li>`
    )
    .join("");

  const bag = state.items.length
    ? state.items.map((id) => `<span>${ITEMS[id] || id}</span>`).join("")
    : '<span style="border:none;color:#5f5b52">行囊是空的</span>';

  el.gallery.innerHTML = `
    <div class="g-head">
      <div class="g-heading">
        <div class="g-kicker">GALLERY · 10 DAYS</div>
        <h1>结局图鉴</h1>
        <div class="g-count">已收集 <b>${collected}</b> / ${TOTAL_ENDINGS}</div>
      </div>
      <button class="g-back" id="g-back" type="button">返回</button>
    </div>
    <div class="g-progress"><i style="width:${(collected / TOTAL_ENDINGS) * 100}%"></i></div>
    ${sections}
    <div class="clue-block">
      <h3>情报 · ${state.clues.length}/10</h3>
      <ul>${clueList}</ul>
      <h3 style="margin-top:18px">行囊</h3>
      <div class="bag-items">${bag}</div>
    </div>`;
}

el.gallery.addEventListener("click", (e) => {
  if (e.target.closest("#g-back")) showHub();
});

/* ---------- 屏幕切换 ---------- */
function showHub() {
  clearTimers();
  state._token = (state._token || 0) + 1;
  D.clear();
  D.hide();
  const chip = $("#phase-chip");
  if (chip) {
    chip.textContent = "";
    chip.classList.remove("show");
  }
  el.playfield.innerHTML = "";
  el.sceneArt.innerHTML = "";
  el.stills.classList.add("hidden");
  el.day.classList.add("hidden");
  el.gallery.classList.add("hidden");
  el.hub.classList.remove("hidden");
  el.hudTitle.textContent = "桃花坞";
  const phone = $("#phone");
  phone.classList.add("paper");
  phone.classList.remove("in-day");
  const intro = $("#day-intro");
  if (intro) intro.classList.remove("show");
  const reaction = $("#reaction");
  if (reaction) reaction.classList.remove("show");
  state.currentDay = null;
  renderHub();
  renderHUD();
}

/* ---------- 开始一天 ---------- */
async function startDay(id) {
  const day = DAYS.find((d) => d.id === id);
  if (!day) return;
  state.currentDay = id;
  state._token = (state._token || 0) + 1;
  state._endingShown = false;
  clearTimers();
  D.clear();
  el.playfield.innerHTML = "";
  el.choices.innerHTML = "";
  el.stills.classList.add("hidden");
  el.dialogText.textContent = "";
  const chip = $("#phase-chip");
  if (chip) {
    chip.textContent = "";
    chip.classList.remove("show");
  }
  el.hub.classList.add("hidden");
  el.gallery.classList.add("hidden");
  el.day.classList.remove("hidden");
  el.hudTitle.textContent = `DAY ${String(day.index).padStart(2, "0")}`;
  const phone = $("#phone");
  phone.classList.remove("paper");
  phone.classList.add("in-day");
  const reaction = $("#reaction");
  if (reaction) reaction.classList.remove("show");
  const intro = $("#day-intro");
  if (intro) {
    intro.querySelector(".di-day").textContent = `DAY ${String(day.index).padStart(2, "0")}`;
    intro.querySelector(".di-title").textContent = day.title;
    intro.querySelector(".di-sub").textContent = day.subtitle;
    intro.classList.remove("show");
    void intro.offsetWidth;
    intro.classList.add("show");
    later(() => intro.classList.remove("show"), 2400);
  }
  renderHUD();
  renderScene(day);
  D.hide();
  saveState();

  const runner = DAY_RUNNERS[id];
  if (!runner) {
    toast("这一天的路还没长出来");
    showHub();
    return;
  }
  try {
    await runner(day);
  } catch (err) {
    console.error(err);
    toast("这一天出了点岔子");
  }
}

/* ---------- 结束一天 ---------- */
function finishDay(endingId) {
  if (state._endingShown) return;
  const day = DAYS.find((d) => d.id === state.currentDay);
  if (!day) return;
  const ending = day.endings.find((e) => e.id === endingId) || day.endings[0];
  state._endingShown = true;

  const rec = ensureRec(day.id);
  rec.cleared = true;
  rec.attempts = (rec.attempts || 0) + 1;
  const isNew = !rec.endings.includes(ending.id);
  if (isNew) rec.endings.push(ending.id);

  if (ending.type === "secret") state.stats.escape = clamp(state.stats.escape + 10);
  if (ending.id === "etrue") {
    state.stats.escape = 100;
    unlockClue("c10");
  }
  saveState();
  renderHUD();
  clearTimers();
  state._token = (state._token || 0) + 1;
  D.clear();
  D.hide();
  showEndingModal(day, ending, isNew);
}

function showEndingModal(day, ending, isNew) {
  const rec = state.days[day.id];
  const collected = collectedCount();
  const passed = ending.type === "win" || ending.type === "secret";
  const nextDay = DAYS[day.index] || null;
  const canNext = passed && !!nextDay;
  el.modal.classList.remove("hidden");
  el.modal.innerHTML = `
    <div class="ending-card">
      <div class="ending-stamp">${ending.type === "secret" ? "藏" : ending.type === "death" ? "殁" : ending.type === "weird" ? "谬" : "过"}</div>
      <div class="e-kicker">DAY ${String(day.index).padStart(2, "0")} · ${day.title}</div>
      <div class="e-type ${ending.type}">${ENDING_TYPES[ending.type]}${ending.id === "etrue" ? " · 真结局" : ""}</div>
      <h2>${ending.title}</h2>
      <p>${ending.desc}</p>
      <div class="e-collect">本日结局 ${rec.endings.length}/${day.endings.length} · 总收集 ${collected}/${TOTAL_ENDINGS}${isNew ? " · 新结局" : ""}</div>
      <div class="e-btns">
        <button type="button" data-e="hub">回到地图</button>
        <button type="button" class="primary" data-e="retry">${canNext ? "进入下一天" : "重进这一天"}</button>
      </div>
    </div>`;
  el.modal.querySelector('[data-e="hub"]').addEventListener("click", () => {
    el.modal.classList.add("hidden");
    el.modal.innerHTML = "";
    showHub();
  });
  el.modal.querySelector('[data-e="retry"]').addEventListener("click", () => {
    el.modal.classList.add("hidden");
    el.modal.innerHTML = "";
    startDay(canNext ? nextDay.id : day.id);
  });
}

/* ---------- 设置 ---------- */
function openMenu() {
  el.modal.classList.remove("hidden");
  el.modal.innerHTML = `
    <div class="ending-card">
      <div class="e-kicker">桃花坞 · 设置</div>
      <h2 style="font-size:20px;margin-top:14px">这一局，还想继续吗</h2>
      <p style="font-size:11.5px">进度会自动保存在本机。重新开始会清空通关记录、情报与行囊，但收藏过的结局图鉴也会一起消失。</p>
      <div class="e-btns" style="flex-direction:column">
        <button type="button" class="primary" data-m="close">继续游戏</button>
        <button type="button" data-m="reset">重新开始</button>
      </div>
    </div>`;
  el.modal.querySelector('[data-m="close"]').addEventListener("click", () => {
    el.modal.classList.add("hidden");
    el.modal.innerHTML = "";
  });
  const resetBtn = el.modal.querySelector('[data-m="reset"]');
  let armed = false;
  resetBtn.addEventListener("click", () => {
    if (!armed) {
      armed = true;
      resetBtn.textContent = "再点一次，确认清空";
      resetBtn.style.color = "#cf7a68";
      return;
    }
    localStorage.removeItem(SAVE_KEY);
    state = defaultState();
    el.modal.classList.add("hidden");
    el.modal.innerHTML = "";
    showHub();
    toast("都回到了第一天");
  });
}

$("#btn-gallery").addEventListener("click", () => {
  if (!el.gallery.classList.contains("hidden")) {
    showHub();
  } else {
    showGallery();
  }
});
$("#btn-menu").addEventListener("click", openMenu);

$("#day-stills").addEventListener("click", () => {
  if (el.playfield.children.length) {
    toast("先把手里的事做完。");
    return;
  }
  if (state.currentDay) showStills(state.currentDay);
});
el.stills.addEventListener("click", (e) => {
  if (e.target.closest("#stills-close") || e.target === el.stills) {
    el.stills.classList.add("hidden");
  }
});

$("#leave-day").addEventListener("click", () => {
  el.modal.classList.remove("hidden");
  el.modal.innerHTML = `
    <div class="ending-card">
      <div class="e-kicker">离开</div>
      <h2 style="font-size:20px;margin-top:14px">先回地图？</h2>
      <p style="font-size:11.5px">这一天还没走完，不会记下结局。已经发生的变化会留着。</p>
      <div class="e-btns">
        <button type="button" data-l="stay">留下</button>
        <button type="button" class="primary" data-l="leave">回地图</button>
      </div>
    </div>`;
  el.modal.querySelector('[data-l="stay"]').addEventListener("click", () => {
    el.modal.classList.add("hidden");
    el.modal.innerHTML = "";
  });
  el.modal.querySelector('[data-l="leave"]').addEventListener("click", () => {
    el.modal.classList.add("hidden");
    el.modal.innerHTML = "";
    showHub();
  });
});

/* ---------- 初始化 ---------- */
state.currentDay = null;
renderHUD();
renderHub();
