import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { UNITS, ALL, HIRA, KATA, BOX, GOAL, ALT } from "./data.js";
import { sfx, setMuteSource } from "./sound.js";
import { initSpeech, speak, onVoice, openVoiceInstall, isNative } from "./speech.js";

const $ = (id) => document.getElementById(id);
const STORE = "kaname.v1";
const dayStr = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const yesterday = () => { const y = new Date(); y.setDate(y.getDate() - 1); return dayStr(y); };
const blank = () => ({ xp: 0, streak: 0, best: 0, last: "", today: "", todayXp: 0, done: {}, srs: {}, ok: 0, tot: 0, mute: false, auto: true });

// ---------- state ----------
let S = blank();
try {
  const raw = localStorage.getItem(STORE) || localStorage.getItem("kanaDojo");
  if (raw) S = Object.assign(blank(), JSON.parse(raw));
} catch { /* fresh start */ }
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch { /* storage full or blocked */ } };
setMuteSource(() => S.mute);

const haptic = (kind) => {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === "tap") Haptics.impact({ style: ImpactStyle.Light });
    else if (kind === "wrong") Haptics.notification({ type: NotificationType.Error });
    else if (kind === "done") Haptics.notification({ type: NotificationType.Success });
  } catch { /* no vibrator */ }
};

// ---------- helpers ----------
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const unlocked = (i) => i === 0 || !!S.done[UNITS[i - 1].id];
const nextUnit = () => { const i = UNITS.findIndex((u) => !S.done[u.id]); return i < 0 ? UNITS.length - 1 : i; };
const due = () => Object.keys(S.srs).filter((k) => ALL[k] && S.srs[k].due <= dayStr());
const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';

// ---------- home ----------
let chartSet = "h";
function render() {
  if (S.today !== dayStr()) { S.today = dayStr(); S.todayXp = 0; }
  if (S.last !== dayStr() && S.last !== yesterday()) S.streak = 0;
  $("xp").textContent = S.xp;
  $("streak").textContent = S.streak;
  const g = Math.min(S.todayXp, GOAL);
  $("goalTxt").textContent = `${g}/${GOAL}`;
  $("ringArc").setAttribute("stroke-dashoffset", 302 - (302 * g) / GOAL);

  const ni = nextUnit(), u = UNITS[ni];
  const allDone = UNITS.every((x) => S.done[x.id]);
  const heroKana = u.pool[0].kana.length > 2 ? u.pool[0].kana.slice(0, 2) : u.pool[0].kana;
  $("hero").innerHTML = heroKana + (S.todayXp >= GOAL ? '<span class="stamp">済</span>' : "");
  $("nextTitle").textContent = allDone ? "Path complete" : u.t;
  $("nextSub").textContent = allDone ? "Reviews keep every kana fresh." : `${u.s} · about 3 minutes`;
  $("startBtn").textContent = allDone ? "Practise again" : S.done[u.id] ? "Practise" : "Start lesson";
  const dn = due().length;
  $("reviewBtn").textContent = `Review (${dn})`;
  $("reviewBtn").disabled = dn === 0;

  $("path").innerHTML = UNITS.map((x, i) => {
    const lock = !unlocked(i), done = S.done[x.id];
    const ic = x.pool[0].kana.slice(0, 1);
    return `<button class="unit ${done ? "done" : ""} ${lock ? "locked" : ""}" data-i="${i}" ${lock ? 'aria-disabled="true"' : ""}>
      <div class="ic brush">${ic}</div><div><b>${x.t}</b><span class="jp">${x.s}</span></div><em>${done ? "Done" : lock ? "Locked" : "Go"}</em></button>`;
  }).join("");

  renderChart();
  $("sLearned").textContent = Object.keys(S.srs).length;
  $("sAcc").textContent = S.tot ? `${Math.round((100 * S.ok) / S.tot)}%` : "–";
  $("sBest").textContent = S.best;
  $("soundSwitch").setAttribute("aria-checked", String(!S.mute));
  $("autoSwitch").setAttribute("aria-checked", String(S.auto));
}

function renderChart() {
  const set = chartSet === "h" ? HIRA : KATA;
  // Lay out the gojūon grid: や and わ rows have gaps
  const cells = [];
  set.forEach((c) => {
    if (c.r === "yu" || c.r === "yo") cells.push(null);
    if (c.r === "wo") cells.push(null, null, null);
    cells.push(c);
  });
  $("chart").innerHTML = cells.map((c) => c
    ? `<button class="cell ${S.srs[c.k] && S.srs[c.k].box > 0 ? "known" : ""}" data-k="${c.k}" aria-label="${c.k} ${c.r}"><b class="brush">${c.k}</b><span>${c.r}</span></button>`
    : '<div class="cell blank"></div>').join("");
}

// ---------- lesson engine ----------
let Q = [], qi = 0, cur = null, picked = null, answered = false, unitIdx = -1, mistakes = 0;

function makeQs(pool, n) {
  const out = [], base = shuffle(pool.slice());
  while (out.length < n) { for (const it of base) { if (out.length >= n) break; out.push(it); } shuffle(base); }
  return out.map((it, i) => {
    const types = it.kind === "word" ? ["k2m", "m2k", "k2m"] : ["k2r", "r2k", "type"];
    const t = i < pool.length && it.kind === "kana" ? (i % 2 ? "r2k" : "k2r") : types[(Math.random() * types.length) | 0];
    return { it, t };
  });
}
function distract(it, field, pool) {
  const src = (pool.length >= 4 ? pool : Object.values(ALL).filter((x) => x.kind === it.kind)).filter((x) => x[field] !== it[field]);
  return shuffle([it, ...shuffle(src.slice()).slice(0, 3)]);
}
function startLesson(i) {
  unitIdx = i;
  const u = UNITS[i];
  Q = makeQs(u.pool, u.words ? 10 : Math.max(12, u.pool.length + 4));
  begin();
}
function startReview() {
  const keys = shuffle(due()).slice(0, 12);
  if (!keys.length) return;
  unitIdx = -1;
  Q = keys.map((k) => {
    const it = ALL[k], ts = it.kind === "word" ? ["k2m", "m2k"] : ["k2r", "r2k", "type"];
    return { it, t: ts[(Math.random() * ts.length) | 0] };
  });
  begin();
}
function begin() {
  sfx("start");
  qi = 0; mistakes = 0;
  $("lesson").classList.add("on");
  document.body.style.overflow = "hidden";
  show();
}

function show() {
  cur = Q[qi]; picked = null; answered = false;
  $("progBar").style.width = `${(100 * qi) / Q.length}%`;
  const it = cur.it, t = cur.t;
  const pool = unitIdx >= 0 ? UNITS[unitIdx].pool : Object.values(ALL).filter((x) => x.kind === it.kind);
  // Every question card has a speaker that reads the kana/word aloud.
  const sayBtn = `<button class="say" id="sayBtn" aria-label="Hear pronunciation">${SPEAKER}</button>`;
  let html = "", opts = [];
  if (t === "k2r") {
    html = `<div class="ask">What sound is this?</div><div class="card">${sayBtn}<div class="sq"><div class="q brush">${it.kana}</div></div></div>`;
    opts = distract(it, "r", pool).map((o) => ({ v: o.r, l: o.r, c: "" }));
  } else if (t === "r2k") {
    html = `<div class="ask">Pick the kana for this sound</div><div class="card">${sayBtn}<div class="q latin">${it.r}</div></div>`;
    opts = distract(it, "kana", pool).map((o) => ({ v: o.kana, l: o.kana, c: "jp" }));
  } else if (t === "k2m") {
    html = `<div class="ask">What does this mean?</div><div class="card">${sayBtn}<div class="q word brush">${it.kana}</div><div class="sub">${it.r}</div></div>`;
    opts = distract(it, "m", pool).map((o) => ({ v: o.m, l: o.m, c: "" }));
  } else if (t === "m2k") {
    html = `<div class="ask">How do you write this?</div><div class="card">${sayBtn}<div class="q latin">${it.m}</div></div>`;
    opts = distract(it, "kana", pool).map((o) => ({ v: o.kana, l: o.kana, c: "jp" }));
  } else {
    html = `<div class="ask">Type the sound in English letters</div><div class="card">${sayBtn}<div class="sq"><div class="q brush">${it.kana}</div></div></div>
      <input class="type" id="typeIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="e.g. ka" aria-label="Your answer">`;
  }
  if (opts.length) html += `<div class="opts">${opts.map((o) => `<button class="opt ${o.c}" data-v="${o.v}">${o.l}</button>`).join("")}</div>`;
  $("lbody").innerHTML = html;
  $("checkBar").className = "check";
  $("msg").textContent = "";
  $("checkBtn").textContent = "Check";
  $("checkBtn").disabled = true;

  $("sayBtn").onclick = () => { pulseSay(); speak(it.kana); };
  if (t === "type") {
    const inp = $("typeIn");
    inp.focus();
    inp.oninput = () => { picked = inp.value.trim().toLowerCase(); $("checkBtn").disabled = !picked; };
    inp.onkeydown = (e) => { if (e.key === "Enter" && !$("checkBtn").disabled) $("checkBtn").click(); };
  }
}
function pulseSay() {
  const b = $("sayBtn"); if (!b) return;
  b.classList.add("playing"); setTimeout(() => b.classList.remove("playing"), 900);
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
    if ($("typeIn")) $("typeIn").disabled = true;
    if (ok) {
      sfx("right");
      $("checkBar").className = "check good";
      $("msg").textContent = ["Great!", "Nice one!", "Correct!", "すごい！"][(Math.random() * 4) | 0];
    } else {
      sfx("wrong"); haptic("wrong");
      mistakes++;
      Q.push({ it: cur.it, t: cur.t });
      $("checkBar").className = "check bad";
      $("msg").textContent = `Answer: ${ans}${cur.it.m && cur.t !== "k2m" ? ` (${cur.it.m})` : ""}`;
    }
    if (S.auto) setTimeout(() => { pulseSay(); speak(cur.it.kana); }, ok ? 450 : 250);
    $("checkBtn").textContent = "Continue";
    $("checkBtn").disabled = false;
    persist();
    return;
  }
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
  $("lbody").innerHTML = `<div class="end"><div class="hanko pop">${perfect ? "満点" : "合格"}</div>
    <h2>${perfect ? "Perfect lesson!" : "Lesson complete!"}</h2>
    <p>+${earned} XP · ${S.streak}-day streak · ${Math.min(S.todayXp, GOAL)}/${GOAL} today</p></div>`;
  $("checkBar").className = "check good";
  $("msg").textContent = perfect ? "No mistakes. 素晴らしい！" : "Mistakes go into your reviews.";
  $("checkBtn").textContent = "Done";
  $("checkBtn").disabled = false;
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
});
document.querySelectorAll(".tab").forEach((tb) => tb.addEventListener("click", () => {
  chartSet = tb.dataset.chart;
  document.querySelectorAll(".tab").forEach((x) => { x.classList.toggle("on", x === tb); x.setAttribute("aria-selected", String(x === tb)); });
  renderChart();
}));
$("chart").addEventListener("click", (e) => {
  const c = e.target.closest(".cell[data-k]");
  if (c) { haptic("tap"); speak(c.dataset.k); }
});
$("soundSwitch").onclick = () => { S.mute = !S.mute; persist(); render(); if (!S.mute) sfx("right"); };
$("autoSwitch").onclick = () => { S.auto = !S.auto; persist(); render(); };
$("testVoice").onclick = () => speak("こんにちは。かなめへ ようこそ。");
$("installVoice").onclick = openVoiceInstall;
$("resetBtn").onclick = () => $("dlg").classList.add("on");
$("noReset").onclick = () => $("dlg").classList.remove("on");
$("yesReset").onclick = () => {
  const keep = { mute: S.mute, auto: S.auto };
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

// Android hardware back: close the lesson or dialog first, then leave the app
if (Capacitor.isNativePlatform()) {
  App.addListener("backButton", () => {
    if ($("dlg").classList.contains("on")) $("dlg").classList.remove("on");
    else if (lessonOpen()) close();
    else App.exitApp();
  });
}

// ---------- voice status ----------
onVoice((v) => {
  $("voiceName").textContent = v.label;
  $("installRow").hidden = !isNative || (v.ready && v.female);
  $("voiceHelp").hidden = !v.ready || v.available || isNative;
});
initSpeech();
render();
