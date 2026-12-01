// Sound effects synthesised with the Web Audio API — no audio files to download.
let AC = null, master = null;
let muted = () => false;

export function setMuteSource(fn) { muted = fn; }

function ac() {
  if (muted()) return null;
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain();
      master.gain.value = 0.55;
      master.connect(AC.destination);
    }
    if (AC.state === "suspended") AC.resume();
    return AC;
  } catch { return null; }
}

// Koto-like pluck: bright attack, fast decay, soft octave shimmer
function pluck(f, t0 = 0, dur = 1.1, vol = 0.35) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + t0;
  [[f, "triangle", vol], [f * 2, "sine", vol * 0.25], [f * 1.003, "sawtooth", vol * 0.06]].forEach(([fr, ty, v]) => {
    const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
    o.type = ty; o.frequency.value = fr;
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(fr * 6, t);
    lp.frequency.exponentialRampToValueAtTime(fr * 1.5, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  });
}

function noise(t0, dur, freq, q, vol) {
  const a = ac(); if (!a) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = q; g.gain.value = vol;
  src.connect(bp); bp.connect(g); g.connect(master);
  src.start(a.currentTime + t0);
}

function tone(f1, f2, t0, dur, vol, type = "sine") {
  const a = ac(); if (!a) return;
  const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

// Japanese "in" scale on D: D Eb G A Bb (+ octave)
const IN = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99];

const SFX = {
  tap() { tone(1150, 900, 0, 0.06, 0.25); noise(0, 0.03, 2400, 6, 0.25); },          // wood block
  right() { pluck(IN[3], 0, 0.9); pluck(IN[5], 0.09, 1.2); },                          // two koto notes up
  wrong() { tone(150, 95, 0, 0.35, 0.35, "triangle"); noise(0, 0.12, 300, 1.5, 0.2); }, // soft low thud
  stamp() { tone(180, 60, 0, 0.18, 0.6); noise(0, 0.08, 900, 1, 0.5); },               // hanko press
  done() {                                                                              // taiko + koto phrase
    tone(110, 45, 0, 0.6, 0.9); noise(0, 0.15, 180, 1, 0.6);
    [0, 2, 3, 5, 7].forEach((n, i) => pluck(IN[n], 0.22 + i * 0.13, 1.4, 0.3));
    pluck(IN[5] / 2, 0.9, 2, 0.2);
  },
  boing() { tone(240, 560, 0, 0.16, 0.32); tone(560, 420, 0.13, 0.14, 0.18); },
  start() { [4, 3, 2].forEach((n, i) => pluck(IN[n], i * 0.07, 0.8, 0.2)); }
};

export function sfx(name) { try { SFX[name](); } catch { /* audio unavailable */ } }
