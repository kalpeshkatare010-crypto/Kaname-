// Pronunciation in a female Japanese voice.
// Android app: the phone's native text-to-speech engine (via Capacitor plugin).
// Website: the browser's speechSynthesis voices.
import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

const native = Capacitor.isNativePlatform();
const FEM = /kyoko|haruka|ayumi|nanami|sayaka|o-ren|mizuki|shiori|female|女性|google 日本語|x-htm|x-jab/i;
const MALE = /otoya|ichiro|keita|hattori|daichi|naoki|(^|[^e])male|男性|x-jac|x-jad/i;

const state = { ready: false, voice: null, index: -1, female: false, available: false, label: "Finding a Japanese voice…" };
let listeners = [];
const emit = () => listeners.forEach((f) => f(state));
export const onVoice = (f) => { listeners.push(f); f(state); };
export const isNative = native;

function choose(voices) {
  const ja = voices.map((v, i) => ({ v, i })).filter(({ v }) => /^ja/i.test(v.lang || ""));
  const fem = ja.find(({ v }) => FEM.test(v.name || "") && !/(^|[^e])male/i.test(v.name || ""));
  const pick = fem || ja.find(({ v }) => !MALE.test(v.name || "")) || ja[0] || null;
  return { pick, female: !!fem };
}

async function initNative() {
  try {
    const { voices } = await TextToSpeech.getSupportedVoices();
    const { pick, female } = choose(voices || []);
    let supported = !!pick;
    if (!supported) {
      try { supported = (await TextToSpeech.isLanguageSupported({ lang: "ja-JP" })).supported; } catch { /* ignore */ }
    }
    Object.assign(state, {
      ready: true, available: supported, female,
      index: pick ? pick.i : -1, voice: pick ? pick.v : null,
      label: pick ? `${pick.v.name}${female ? "" : " (pitched up)"}` : supported ? "Japanese (phone default voice)" : "No Japanese voice installed"
    });
  } catch {
    Object.assign(state, { ready: true, available: false, label: "Speech isn't available on this phone" });
  }
  emit();
}

function initWeb() {
  if (!("speechSynthesis" in window)) {
    Object.assign(state, { ready: true, available: false, label: "This browser can't speak — try Chrome" });
    emit(); return;
  }
  const load = () => {
    let voices = [];
    try { voices = speechSynthesis.getVoices(); } catch { /* ignore */ }
    const { pick, female } = choose(voices);
    Object.assign(state, {
      ready: true, available: !!pick, female,
      voice: pick ? pick.v : null,
      label: pick ? `${pick.v.name}${female ? "" : " (pitched up)"}` : "No Japanese voice found in this browser"
    });
    emit();
  };
  load();
  try { speechSynthesis.addEventListener("voiceschanged", load); } catch { /* ignore */ }
}

export function initSpeech() { native ? initNative() : initWeb(); }

// Calm, complete pronunciation:
// - a trailing "。" makes the voice finish with a natural falling tone instead of stopping dead
// - a slower rate and natural pitch keep it relaxed
// - repeated taps on the same text don't restart it mid-word
let lastText = "", lastAt = 0;
const RATE = { native: 0.72, web: 0.78 };
const shape = (t) => (/[。！？!?.]$/.test(t) ? t : `${t}。`);

export async function speak(text) {
  const now = Date.now();
  if (text === lastText && now - lastAt < 700) return;
  lastText = text; lastAt = now;
  const pitch = state.female ? 1 : 1.18;
  const line = shape(text);
  if (native) {
    try {
      await TextToSpeech.stop();
      const opts = { text: line, lang: "ja-JP", rate: RATE.native, pitch, volume: 1, category: "playback" };
      if (state.index >= 0) opts.voice = state.index;
      await TextToSpeech.speak(opts);
    } catch { /* ignore */ }
    return;
  }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(line);
    if (state.voice) { u.voice = state.voice; u.lang = state.voice.lang; } else u.lang = "ja-JP";
    u.rate = RATE.web; u.pitch = pitch; u.volume = 1;
    // Chrome can drop an utterance queued in the same tick as cancel(); give it a beat
    setTimeout(() => { try { speechSynthesis.speak(u); } catch { /* ignore */ } }, 60);
  } catch { /* ignore */ }
}

// Android only: opens the system screen to download voice data.
export async function openVoiceInstall() {
  if (!native) return;
  try { await TextToSpeech.openInstall(); } catch { /* ignore */ }
}

export const voiceState = state;
