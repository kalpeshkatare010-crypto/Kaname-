// Kana-chan: the blob mascot. Breathes, blinks, looks around, follows your finger,
// and reacts: happy jump, sad droop, dance, and a squish when you tap it.
const BODY = "M100 8c44 0 88 22 92 70 4 50-34 96-96 94C38 170 4 138 8 88 12 36 52 8 100 8z";

export function blobHTML(cls = "") {
  return `<div class="kc ${cls}" data-mood="idle">
    <div class="kc-shadow"></div>
    <div class="kc-in">
      <svg class="kc-body" viewBox="0 0 200 180" aria-hidden="true"><path d="${BODY}"/></svg>
      <div class="kc-face"><i class="kc-eye"></i><i class="kc-eye"></i><i class="kc-mouth"></i><i class="kc-cheek l"></i><i class="kc-cheek r"></i></div>
    </div>
  </div>`;
}

const live = new Set();
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export class Blob {
  constructor(el, { idle = true } = {}) {
    this.el = el;
    this.t = 0;
    this.idle = idle;
    live.add(this);
    if (idle && !reduced) this.loop();
  }
  mood(m, ms = 1100) {
    const el = this.el;
    clearTimeout(this.t);
    el.dataset.mood = "idle";
    void el.offsetWidth;               // restart the animation even if the mood repeats
    el.dataset.mood = m;
    if (ms) this.t = setTimeout(() => (el.dataset.mood = "idle"), ms);
  }
  look(dx, dy) {
    this.el.style.setProperty("--lx", `${dx}%`);
    this.el.style.setProperty("--ly", `${dy}%`);
  }
  loop() {
    const next = () => {
      if (!this.el.isConnected) { live.delete(this); return; }
      if (this.el.dataset.mood === "idle" && !document.hidden) {
        const r = Math.random();
        if (r < 0.35) { this.look((Math.random() * 2 - 1) * 6, (Math.random() * 2 - 1) * 3); setTimeout(() => this.look(0, 0), 1400); }
        else if (r < 0.55) this.mood("hop", 700);
        else if (r < 0.7) this.mood("wiggle", 900);
        else if (r < 0.85) this.mood("wink", 600);
      }
      setTimeout(next, 2600 + Math.random() * 3200);
    };
    setTimeout(next, 1800);
  }
}

// Eyes follow your finger / cursor
let raf = 0;
function track(x, y) {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    live.forEach((b) => {
      if (!b.el.isConnected) { live.delete(b); return; }
      const r = b.el.getBoundingClientRect();
      if (!r.width) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = Math.max(-1, Math.min(1, (x - cx) / 240)), dy = Math.max(-1, Math.min(1, (y - cy) / 240));
      b.look(dx * 7, dy * 5);
    });
  });
}
if (!reduced) {
  window.addEventListener("pointermove", (e) => track(e.clientX, e.clientY), { passive: true });
  window.addEventListener("pointerdown", (e) => track(e.clientX, e.clientY), { passive: true });
}

// Falling sakura petals + confetti for celebrations
export function petals(n = 36) {
  if (reduced) return;
  const box = document.createElement("div");
  box.className = "petals";
  const colors = ["#ffc2cc", "#ffe59a", "#b7e1d1", "#a9d3ff", "#ffb3c1"];
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--d", `${Math.random() * 0.8}s`);
    p.style.setProperty("--t", `${2.2 + Math.random() * 1.6}s`);
    p.style.setProperty("--x", `${(Math.random() * 2 - 1) * 60}px`);
    p.style.setProperty("--r", `${(Math.random() * 2 - 1) * 540}deg`);
    p.style.setProperty("--s", `${0.6 + Math.random() * 0.8}`);
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4800);
}
