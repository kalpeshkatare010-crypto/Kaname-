import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { UNITS, ALL, HIRA, KATA, BOX, GOAL, ALT, HINT, sayHint } from "./data.js";
import { sfx, setMuteSource } from "./sound.js";
import { initSpeech, speak, onVoice, openVoiceInstall, isNative } from "./speech.js";
import { blobHTML, Blob, petals } from "./blob.js";

const $ = (id) => document.getElementById(id);
const STORE = "kaname.v1";
const dayStr = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const yesterday = () => { const y = new Date(); y.setDate(y.getDate() - 1); return dayStr(y); };
const blank = () => ({ xp: 0, streak: 0, best: 0, last: "", today: "", todayXp: 0, done: {}, srs: {}, seen: {}, ok: 0, tot: 0, mute: false, auto: true, theme: "system" });

// ---------- state ----------
let S = blank();
try {
  const raw = localStorage.getItem(STORE) || localStorage.getItem("kanaDojo");
  if (raw) S = Object.assign(blank(), JSON.parse(raw));
} catch { /* fresh start */ }
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch { /* storage blocked */ } };
setMuteSource(() => S.mute);

const haptic = (kind) => {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === "tap") Haptics.impact({ style: ImpactStyle.Light });
    else if (kind === "wrong") Haptics.notification({ type: NotificationType.Error });
    else if (kind === "done") Haptics.notification({ type: NotificationType.Success });
  } catch { /* no vibrator */ }
};

// ---------- theme ----------
const darkMQ = window.matchMedia("(prefers-color-scheme: dark)");
const isDark = () => S.theme === "dark" || (S.theme === "system" && darkMQ.matches);
function applyTheme() {
  const root = document.documentElement;
  if (S.theme === "system") delete root.dataset.theme; else root.dataset.theme = S.theme;
  $("themeIcon").setAttribute("href", isDark() ? "#sun" : "#moon");
  $("themeBtn").setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme");
  document.querySelector('meta[name="theme-color"]').setAttribute("content", isDark() ? "#121212" : "#f3efea");
  document.querySelectorAll("#themeSeg button").forEach((b) => b.classList.toggle("on", b.dataset.t === S.theme));
}
try { darkMQ.addEventListener("change", applyTheme); } catch { /* old browser */ }

// ---------- helpers ----------
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const unlocked = (i) => i === 0 || !!S.done[UNITS[i - 1].id];
const nextUnit = () => { const i = UNITS.findIndex((u) => !S.done[u.id]); return i < 0 ? UNITS.length - 1 : i; };
const due = () => Object.keys(S.srs).filter((k) => ALL[k] && S.srs[k].due <= dayStr());
const kindOf = (it) => (it.kind === "word" ? "w" : /[゠-ヿ]/.test(it.kana) ? "k" : "h");
const TAG = { h: "ひらがな", k: "カタカナ", w: "ことば" };
const ICON = (id) => `<svg><use href="#${id}"/></svg>`;

// ---------- home ----------
let chartSet = "h";
let lastXP = null;
const bump = (el) => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); };
function render() {
  if (S.today !== dayStr()) { S.today = dayStr(); S.todayXp = 0; }
  if (S.last !== dayStr() && S.last !== yesterday()) S.streak = 0;
  if (lastXP !== null && S.xp > lastXP) bump($("xp").parentElement);
  lastXP = S.xp;
  $("xp").textContent = S.xp;
  $("streak").textContent = S.streak;

  const g = Math.min(S.todayXp, GOAL);
  $("goalTxt").textContent = `${g} / ${GOAL}`;
  $("sunFill").style.y = `${90 - (80 * g) / GOAL}px`;
  $("goalTxt").closest(".goal").classList.toggle("full", g >= GOAL);
  $("goalMsg").textContent = g >= GOAL ? "Sun is full. おつかれさま — well done today!" : `${GOAL - g} XP to fill the sun today.`;

  const ni = nextUnit(), u = UNITS[ni];
  const allDone = UNITS.every((x) => S.done[x.id]);
  $("hero").textContent = u.pool[0].kana.slice(0, 1);
  $("nextTag").textContent = TAG[u.id[0]];
  $("nextTitle").textContent = allDone ? "All lessons done" : u.t;
  $("nextSub").textContent = allDone ? "Keep your reviews going." : `${u.s} · about 4 minutes`;
  $("startTxt").textContent = allDone ? "Practise again" : S.done[u.id] ? "Practise" : "Start lesson";
  const dn = due().length;
  $("reviewBtn").textContent = `Review (${dn})`;
  $("reviewBtn").disabled = dn === 0;

  $("path").innerHTML = UNITS.map((x, i) => {
    const lock = !unlocked(i), done = S.done[x.id];
    const st = lock ? `<span class="st">${ICON("lock")}</span>` : done ? `<span class="st done">${ICON("tick")}</span>` : `<span class="st go">${ICON("arrow")}</span>`;
    return `<button class="unit rise ${x.id[0]} ${lock ? "locked" : ""}" style="--d:${120 + i * 45}ms" data-i="${i}" ${lock ? 'aria-disabled="true"' : ""}>
      <span class="kc">${x.pool[0].kana.slice(0, 1)}</span><span><b>${x.t}</b><small>${x.s}</small></span>${st}</button>`;
  }).join("");

  renderChart();
  $("sLearned").textContent = Object.keys(S.srs).length;
  $("sAcc").textContent = S.tot ? `${Math.round((100 * S.ok) / S.tot)}%` : "–";
  $("sBest").textContent = S.best;
  $("soundSwitch").setAttribute("aria-checked", String(!S.mute));
  $("autoSwitch").setAttribute("aria-checked", String(S.auto));
  applyTheme();
}

function renderChart() {
  const set = chartSet === "h" ? HIRA : KATA;
  const cells = [];
  set.forEach((c) => {
    if (c.r === "yu" || c.r === "yo") cells.push(null);
    if (c.r === "wo") cells.push(null, null, null);
    cells.push(c);
  });
  $("chart").innerHTML = cells.map((c) => c
    ? `<button class="cell ${S.srs[c.k] && S.srs[c.k].box > 0 ? "known" : ""}" data-k="${c.k}" aria-label="${c.k}, ${c.r}"><b>${c.k}</b><span>${c.r}</span></button>`
    : '<div class="cell blank"></div>').join("");
}

// ---------- lesson engine ----------
// A lesson is a list of steps: {teach: item} introduces a new letter, {it, t} asks a question.
let Q = [], qi = 0, cur = null, picked = null, answered = false, unitIdx = -1, mistakes = 0;

function quizFor(it, i) {
  const types = it.kind === "word" ? ["k2m", "m2k"] : ["k2r", "r2k", "type"];
  return { it, t: i === undefined ? types[(Math.random() * types.length) | 0] : types[i % (it.kind === "word" ? 2 : 2)] };
}
function buildLesson(u) {
  const fresh = u.pool.filter((p) => !S.seen[p.key] && !S.srs[p.key]);
  const steps = [];
  // Teach new letters two at a time, each pair followed by a quick check
  for (let i = 0; i < fresh.length; i += 2) {
    const pair = fresh.slice(i, i + 2);
    pair.forEach((it) => steps.push({ teach: it }));
    pair.forEach((it) => steps.push(quizFor(it, 0)));
    if (pair.length === 2) steps.push(quizFor(pair[(Math.random() * 2) | 0], 1));
  }
  // Then a mixed round over the whole lesson
  const mix = shuffle(u.pool.slice()).slice(0, fresh.length ? 6 : 10);
  mix.forEach((it) => steps.push(quizFor(it)));
  return steps;
}
function poolFor(it) {
  const base = unitIdx >= 0 ? UNITS[unitIdx].pool : Object.values(ALL).filter((x) => x.kind === it.kind);
  // Prefer distractors you've already met, so options aren't strangers
  const met = base.filter((p) => S.seen[p.key] || S.srs[p.key]);
  return met.length >= 4 ? met : base.length >= 4 ? base : Object.values(ALL).filter((x) => x.kind === it.kind);
}
function distract(it, field) {
  const src = poolFor(it).filter((x) => x[field] !== it[field]);
  return shuffle([it, ...shuffle(src.slice()).slice(0, 3)]);
}

function startLesson(i) { unitIdx = i; Q = buildLesson(UNITS[i]); begin(); }
function startReview() {
  const keys = shuffle(due()).slice(0, 12);
  if (!keys.length) return;
  unitIdx = -1;
  Q = keys.map((k) => quizFor(ALL[k]));
  begin();
}
function begin() {
  sfx("start");
  qi = 0; mistakes = 0;
  $("lesson").classList.add("on");
  document.body.style.overflow = "hidden";
  show();
}

function setBar(state, msg, btn, enabled) {
  $("checkBar").className = `check ${state}`;
  $("msg").textContent = msg;
  $("checkTxt").textContent = btn;
  $("checkBtn").disabled = !enabled;
}

function showTeach(it) {
  S.seen[it.key] = 1; persist();
  const k = kindOf(it);
  const label = it.kind === "word" ? "new word · あたらしいことば" : `new letter · ${TAG[k]}`;
  const body = it.kind === "word"
    ? `<div class="q word">${it.kana}</div><div class="rom" style="font-size:30px">${it.r}</div><p class="how">means “${it.m}”</p>`
    : `<div class="sq"><div class="q">${it.kana}</div></div><div class="rom">${it.r}</div><p class="how">Say it: ${sayHint(it.r)}</p>
       <div class="mem"><b>memory hint</b>${HINT[it.kana] || ""}</div>`;
  $("lbody").innerHTML = `<div class="step"><div class="teach">${blobHTML("tkc")}<span class="newchip">${label}</span>${body}
    <button class="listen" id="listenBtn">${ICON("speaker")} Hear it again</button></div></div>`;
  const tb = new Blob($("lbody").querySelector(".tkc"));
  setTimeout(() => tb.mood("hop", 700), 250);
  $("listenBtn").onclick = () => speak(it.kana);
  setTimeout(() => speak(it.kana), 350);
  setBar("", "", "Got it", true);
  answered = true;
}

function show() {
  cur = Q[qi]; picked = null; answered = false;
  $("progBar").style.width = `${(100 * qi) / Q.length}%`;
  if (cur.teach) { showTeach(cur.teach); return; }
  const it = cur.it, t = cur.t, k = kindOf(it);
  const sayBtn = `<button class="say" id="sayBtn" aria-label="Hear pronunciation">${ICON("speaker")}</button>`;
  let html = "", opts = [];
  if (t === "k2r") {
    html = `<p class="ask">What sound is this?</p><div class="card ${k}">${sayBtn}<div class="sq"><div class="q">${it.kana}</div></div></div>`;
    opts = distract(it, "r").map((o) => ({ v: o.r, l: o.r, c: "" }));
  } else if (t === "r2k") {
    html = `<p class="ask">Which letter says this?</p><div class="card ${k}">${sayBtn}<div class="q latin">${it.r}</div></div>`;
    opts = distract(it, "kana").map((o) => ({ v: o.kana, l: o.kana, c: "jp" }));
  } else if (t === "k2m") {
    html = `<p class="ask">What does this mean?</p><div class="card w">${sayBtn}<div class="q word">${it.kana}</div><div class="sub">${it.r}</div></div>`;
    opts = distract(it, "m").map((o) => ({ v: o.m, l: o.m, c: "" }));
  } else if (t === "m2k") {
    html = `<p class="ask">How do you write this?</p><div class="card w">${sayBtn}<div class="q latin">${it.m}</div></div>`;
    opts = distract(it, "kana").map((o) => ({ v: o.kana, l: o.kana, c: "jp" }));
  } else {
    html = `<p class="ask">Type the sound in English letters</p><div class="card ${k}">${sayBtn}<div class="sq"><div class="q">${it.kana}</div></div></div>
      <input class="type" id="typeIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="e.g. ka" aria-label="Your answer">`;
  }
  if (opts.length) html += `<div class="opts">${opts.map((o) => `<button class="opt ${o.c}" data-v="${o.v}">${o.l}</button>`).join("")}</div>`;
  html += `<button class="peek" id="peekBtn">Need a hint?</button><div id="peekBox"></div>`;
  $("lbody").innerHTML = `<div class="step">${html}</div>`;
  setBar("", "", "Check", false);

  $("sayBtn").onclick = () => { pulseSay(); speak(it.kana); };
  $("peekBtn").onclick = () => {
    const tip = it.kind === "word" ? `It's read “${it.r}”.` : `${HINT[it.kana] || ""} Say it: ${sayHint(it.r)}.`;
    $("peekBox").innerHTML = `<div class="peekBox"></div>`;
    $("peekBox").firstChild.textContent = tip;
    $("peekBtn").hidden = true;
  };
  if (t === "type") {
    const inp = $("typeIn");
    inp.focus();
    inp.oninput = () => { picked = inp.value.trim().toLowerCase(); $("checkBtn").disabled = !picked; };
    inp.onkeydown = (e) => { if (e.key === "Enter" && !$("checkBtn").disabled) $("checkBtn").click(); };
  }
}
function pulseSay() {
  const b = $("sayBtn"); if (!b) return;
  b.classList.remove("playing"); void b.offsetWidth; b.classList.add("playing");
}

function isRight() {
  const it = cur.it, t = cur.t;
  if (t === "k2r") return picked === it.r;
  if (t === "r2k" || t === "m2k") return picked === it.kana;
  if (t === "k2m") return picked === it.m;
  return picked === it.r || (ALT[it.r] || []).includes(picked);
}
function srsMark(key, ok) {
  const s = S.srs[key] || { box: 0, due: dayStr() };
  s.box = ok ? Math.min(s.box + 1, BOX.length - 1) : 0;
  const d = new Date(); d.setDate(d.getDate() + BOX[s.box]);
  s.due = dayStr(d);
  S.srs[key] = s;
}

function check() {
  if (cur.teach) { next(); return; }
  if (!answered) {
    answered = true;
    const ok = isRight();
    S.tot++; if (ok) S.ok++;
    srsMark(cur.it.key, ok);
    const ans = cur.t === "k2m" ? cur.it.m : cur.t === "r2k" || cur.t === "m2k" ? cur.it.kana : cur.it.r;
    document.querySelectorAll(".opt").forEach((b) => {
      b.disabled = true;
      if (b.dataset.v === ans) b.classList.add("right");
      else if (b.dataset.v === picked) b.classList.add("wrong");
    });
    if ($("typeIn")) { $("typeIn").disabled = true; if (!ok) $("typeIn").classList.add("wrong"); }
    if (ok) {
      sfx("right");
      faceBlob.mood("happy", 900);
      setBar("good", ["Great!", "Nice one!", "Correct!", "すごい！"][(Math.random() * 4) | 0], "Continue", true);
    } else {
      sfx("wrong"); haptic("wrong");
      faceBlob.mood("sad", 1200);
      mistakes++;
      Q.push({ it: cur.it, t: cur.t });
      const msg = cur.it.kind === "kana" ? `Answer: ${cur.it.kana} = ${cur.it.r}` : `Answer: ${ans}${cur.t !== "k2m" ? ` (${cur.it.m})` : ""}`;
      setBar("bad", msg, "Continue", true);
    }
    const said = cur.it.kana;
    if (S.auto) setTimeout(() => { if (lessonOpen()) { pulseSay(); speak(said); } }, ok ? 450 : 250);
    persist();
    return;
  }
  next();
}
function next() {
  qi++;
  if (qi < Q.length) show(); else finish();
}

function finish() {
  $("progBar").style.width = "100%";
  const perfect = mistakes === 0;
  const earned = (unitIdx >= 0 ? 15 : 10) + (perfect ? 5 : 0);
  S.xp += earned;
  if (S.today !== dayStr()) { S.today = dayStr(); S.todayXp = 0; }
  S.todayXp += earned;
  if (S.last !== dayStr()) {
    S.streak = S.last === yesterday() ? S.streak + 1 : 1;
    S.last = dayStr();
    S.best = Math.max(S.best, S.streak);
  }
  if (unitIdx >= 0) S.done[UNITS[unitIdx].id] = true;
  persist();
  sfx("done"); haptic("done");
  setTimeout(() => sfx("stamp"), 380);
  $("lbody").innerHTML = `<div class="step end">
    ${blobHTML("endkc")}
    <span class="xpfly">+${earned} XP</span>
    <span class="medal pop">${perfect ? "満点 · perfect!" : "合格 · passed!"}</span>
    <h2>${perfect ? "No mistakes!" : "Lesson complete!"}</h2>
    <p>+${earned} XP · ${S.streak}-day streak · ${Math.min(S.todayXp, GOAL)}/${GOAL} XP today</p></div>`;
  setBar("good", perfect ? "すばらしい！ Brilliant." : "Mistakes go into your reviews.", "Done", true);
  faceBlob.mood("happy", 0);
  const eb = new Blob($("lbody").querySelector(".endkc"), { idle: false });
  eb.mood("dance", 2800);
  setTimeout(() => petals(perfect ? 48 : 30), 150);
  $("checkBtn").onclick = close;
}

function close() {
  $("lesson").classList.remove("on");
  document.body.style.overflow = "";
  $("checkBtn").onclick = check;
  render();
}
const lessonOpen = () => $("lesson").classList.contains("on");

// ---------- events ----------
$("checkBtn").onclick = check;
$("lbody").addEventListener("click", (e) => {
  const b = e.target.closest(".opt");
  if (!b || answered) return;
  document.querySelectorAll(".opt").forEach((x) => x.classList.remove("sel"));
  b.classList.add("sel");
  sfx("tap"); haptic("tap");
  picked = b.dataset.v;
  $("checkBtn").disabled = false;
  if (cur.t === "r2k" || cur.t === "m2k") speak(b.dataset.v);
});
$("quit").onclick = close;
$("startBtn").onclick = () => startLesson(nextUnit());
$("reviewBtn").onclick = startReview;
$("path").addEventListener("click", (e) => {
  const b = e.target.closest(".unit");
  if (!b) return;
  const i = +b.dataset.i;
  if (unlocked(i)) startLesson(i);
  else { b.classList.remove("rise", "nope"); void b.offsetWidth; b.classList.add("nope"); haptic("wrong"); }
});
$("chartTabs").addEventListener("click", (e) => {
  const tb = e.target.closest("button"); if (!tb) return;
  chartSet = tb.dataset.chart;
  $("chartTabs").querySelectorAll("button").forEach((x) => { x.classList.toggle("on", x === tb); x.setAttribute("aria-selected", String(x === tb)); });
  renderChart();
});
$("chart").addEventListener("click", (e) => {
  const c = e.target.closest(".cell[data-k]");
  if (c) { haptic("tap"); speak(c.dataset.k); c.classList.remove("ping"); void c.offsetWidth; c.classList.add("ping"); }
});
$("themeBtn").onclick = () => {
  S.theme = isDark() ? "light" : "dark"; persist(); applyTheme();
  const ic = $("themeBtn").querySelector("svg"); ic.classList.remove("themeSpin"); void ic.getBoundingClientRect(); ic.classList.add("themeSpin");
};
$("themeSeg").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  S.theme = b.dataset.t; persist(); applyTheme();
});
$("soundSwitch").onclick = () => { S.mute = !S.mute; persist(); render(); if (!S.mute) sfx("right"); };
$("autoSwitch").onclick = () => { S.auto = !S.auto; persist(); render(); };
$("testVoice").onclick = () => speak("こんにちは。かなめへ ようこそ。");
$("installVoice").onclick = openVoiceInstall;
$("resetBtn").onclick = () => $("dlg").classList.add("on");
$("noReset").onclick = () => $("dlg").classList.remove("on");
$("yesReset").onclick = () => {
  const keep = { mute: S.mute, auto: S.auto, theme: S.theme };
  S = Object.assign(blank(), keep);
  persist();
  $("dlg").classList.remove("on");
  render();
};
document.addEventListener("keydown", (e) => {
  if (!lessonOpen()) return;
  if (e.key === "Escape") close();
  if (/^[1-4]$/.test(e.key) && !answered) { const b = document.querySelectorAll(".opt")[+e.key - 1]; if (b) b.click(); }
  if (e.key === "Enter" && !$("typeIn") && !$("checkBtn").disabled) $("checkBtn").click();
});

// Android hardware back: close the dialog or lesson first, then leave the app
if (Capacitor.isNativePlatform()) {
  App.addListener("backButton", () => {
    if ($("dlg").classList.contains("on")) $("dlg").classList.remove("on");
    else if (lessonOpen()) close();
    else App.exitApp();
  });
}

// ---------- Kana-chan ----------
$("heroBlob").outerHTML = blobHTML("herokc");
const heroBlob = new Blob(document.querySelector(".herokc"));
$("faceSlot").outerHTML = blobHTML("fkc");
const faceBlob = new Blob(document.querySelector(".fkc"), { idle: false });
const LINES = ["がんばって！", "よし！", "いっしょに！", "こんにちは！", "すごい！", "ファイト！"];
let taps = 0, bubbleT = 0;
document.querySelector(".herokc").addEventListener("click", () => {
  taps++;
  if (taps % 4 === 0) heroBlob.mood("dance", 1800); else heroBlob.mood("tap", 600);
  sfx("boing"); haptic("tap");
  const line = LINES[(Math.random() * LINES.length) | 0];
  const b = $("bubble");
  b.textContent = line; b.classList.add("on");
  clearTimeout(bubbleT); bubbleT = setTimeout(() => b.classList.remove("on"), 1500);
  speak(line);
});

// ---------- voice status ----------
onVoice((v) => {
  $("voiceName").textContent = v.label;
  $("installRow").hidden = !isNative || (v.ready && v.female);
  $("voiceHelp").hidden = !v.ready || v.available || isNative;
});
initSpeech();
render();
