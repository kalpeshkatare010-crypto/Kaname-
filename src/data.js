// Lesson content. Each kana entry is "<kana><romaji>"; words are [kana, romaji, meaning].
const H = "あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をwo んn";
const K = "アa イi ウu エe オo カka キki クku ケke コko サsa シshi スsu セse ソso タta チchi ツtsu テte トto ナna ニni ヌnu ネne ノno ハha ヒhi フfu ヘhe ホho マma ミmi ムmu メme モmo ヤya ユyu ヨyo ラra リri ルru レre ロro ワwa ヲwo ンn";

const parse = (s) => s.split(" ").map((t) => ({ k: t[0], r: t.slice(1) }));
export const HIRA = parse(H);
export const KATA = parse(K);

const W1 = [
  ["こんにちは", "konnichiwa", "hello"], ["ありがとう", "arigatou", "thank you"],
  ["すみません", "sumimasen", "excuse me"], ["はい", "hai", "yes"], ["いいえ", "iie", "no"],
  ["おはよう", "ohayou", "good morning"], ["さようなら", "sayounara", "goodbye"], ["わたし", "watashi", "I, me"]
];
const W2 = [
  ["だいがく", "daigaku", "university"], ["せんせい", "sensei", "teacher, professor"],
  ["がくせい", "gakusei", "student"], ["けんきゅう", "kenkyuu", "research"],
  ["じっけん", "jikken", "experiment"], ["かがく", "kagaku", "chemistry"],
  ["こうぶんし", "koubunshi", "polymer"], ["にほん", "nihon", "Japan"]
];
const W3 = [
  ["コーヒー", "koohii", "coffee"], ["テレビ", "terebi", "TV"], ["カメラ", "kamera", "camera"],
  ["パン", "pan", "bread"], ["ノート", "nooto", "notebook"], ["ラーメン", "raamen", "ramen"],
  ["プラスチック", "purasuchikku", "plastic"], ["インド", "indo", "India"]
];

export const UNITS = [
  { id: "h1", t: "Hiragana 1", s: "あ か rows", items: HIRA.slice(0, 10) },
  { id: "h2", t: "Hiragana 2", s: "さ た rows", items: HIRA.slice(10, 20) },
  { id: "h3", t: "Hiragana 3", s: "な は rows", items: HIRA.slice(20, 30) },
  { id: "h4", t: "Hiragana 4", s: "ま や rows", items: HIRA.slice(30, 38) },
  { id: "h5", t: "Hiragana 5", s: "ら わ ん", items: HIRA.slice(38) },
  { id: "w1", t: "First words", s: "Hello, thanks, yes, no", words: W1 },
  { id: "k1", t: "Katakana 1", s: "ア カ rows", items: KATA.slice(0, 10) },
  { id: "k2", t: "Katakana 2", s: "サ タ rows", items: KATA.slice(10, 20) },
  { id: "k3", t: "Katakana 3", s: "ナ ハ rows", items: KATA.slice(20, 30) },
  { id: "k4", t: "Katakana 4", s: "マ ヤ rows", items: KATA.slice(30, 38) },
  { id: "k5", t: "Katakana 5", s: "ラ ワ ン", items: KATA.slice(38) },
  { id: "w2", t: "In the lab", s: "University, research, polymer", words: W2 },
  { id: "w3", t: "Katakana words", s: "Coffee, ramen, plastic", words: W3 }
];

UNITS.forEach((u) => {
  u.pool = u.items
    ? u.items.map((i) => ({ key: i.k, kana: i.k, r: i.r, kind: "kana" }))
    : u.words.map((w) => ({ key: w[0], kana: w[0], r: w[1], m: w[2], kind: "word" }));
});

export const ALL = {};
UNITS.forEach((u) => u.pool.forEach((p) => (ALL[p.key] = p)));

// Spaced-review intervals in days for boxes 0..5
export const BOX = [0, 1, 3, 7, 14, 30];
export const GOAL = 30;

// Accepted alternative romanizations when typing
export const ALT = { shi: ["si"], chi: ["ti"], tsu: ["tu"], fu: ["hu"], wo: ["o"], n: ["nn"] };
