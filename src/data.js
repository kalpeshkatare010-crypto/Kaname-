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

// ---------- teaching: how it sounds + a memory hint ----------
const VOWEL = { a: "ah", i: "ee", u: "oo", e: "eh", o: "oh" };
const VOWEL_EX = { a: "like the 'a' in father", i: "like the 'ee' in see", u: "like the 'oo' in food, but short", e: "like the 'e' in bed", o: "like the 'o' in go" };
const SPECIAL = {
  shi: "like 'she'", chi: "like 'chee' in cheese", tsu: "like the 'ts' in cats + 'oo'",
  fu: "a soft 'foo', blowing gently, lips barely touching", n: "a humming 'n', like the end of 'pen'",
  wo: "just 'oh' (it's written wo, said o)", ra: "between 'ra' and 'la', a quick tongue tap",
  ri: "between 'ree' and 'lee', a quick tongue tap", ru: "between 'roo' and 'loo', a quick tongue tap",
  re: "between 'reh' and 'leh', a quick tongue tap", ro: "between 'roh' and 'loh', a quick tongue tap"
};
export function sayHint(r) {
  if (SPECIAL[r]) return SPECIAL[r];
  if (VOWEL[r]) return VOWEL_EX[r];
  const c = r.slice(0, -1), v = r.slice(-1);
  return `${c} + ${VOWEL[v]} → "${c}${VOWEL[v]}"`;
}

export const HINT = {
  // hiragana
  "あ": "An apple with a stick pushed through it: 'a' for apple.",
  "い": "Two eels swimming side by side: 'ee'.",
  "う": "Someone bent over holding their stomach: 'oo', that hurts.",
  "え": "A ninja doing a high kick and shouting 'eh!'",
  "お": "Like あ but with a ball flying off: 'oh!' a ball.",
  "か": "A karate chop with an extra slash: 'ka'rate.",
  "き": "A key with two teeth: 'key'.",
  "く": "A cuckoo's open beak: 'ku'.",
  "け": "A keg standing next to a post: 'ke'g.",
  "こ": "Two worms coiled up: 'co'il.",
  "さ": "A samurai's sword crossing a curve: 'sa'murai.",
  "し": "A fishing hook: 'she' caught a fish.",
  "す": "A rope swing with a loop: 'su'ing on it.",
  "せ": "A mouth showing one tooth, about to 'say' something.",
  "そ": "A zigzag stitch: 'sew'.",
  "た": "Looks like the letters t and a: 'ta'.",
  "ち": "A backwards 5 doing a 'chee'rleader pose.",
  "つ": "A single big wave: 'tsu'nami.",
  "て": "An arm holding a 'te'lescope.",
  "と": "A 'toe' with a splinter stuck in it.",
  "な": "A cross with a knot tied below it: 'na' (knot).",
  "に": "A 'knee' next to two short lines.",
  "ぬ": "Twisted 'noo'dles on a fork.",
  "ね": "A cat curling its tail: 'ne'ko means cat.",
  "の": "A 'no entry' swirl: 'no'.",
  "は": "A laughing face: 'ha!'",
  "ひ": "A big grin: 'hee hee'.",
  "ふ": "Mount 'Fu'ji with a few drops around it.",
  "へ": "A little hill: 'hey', let's climb it.",
  "ほ": "Like は with an extra roof line: a 'ho'use.",
  "ま": "'Ma'ma carrying a tall stack of plates.",
  "み": "Looks like the number 21: 'me' at twenty-one.",
  "む": "A cow with a curly tail: 'moo'.",
  "め": "An eye with a lash: 'me' means eye in Japanese.",
  "も": "A fish hook with 'mo're bait.",
  "や": "A 'ya'k with horns.",
  "ゆ": "A 'u'nique fish swimming: 'you'.",
  "よ": "A 'yo'-yo hanging on a string.",
  "ら": "A 'ra'bbit with one ear up.",
  "り": "Two 'ree'ds by a river.",
  "る": "A 'roo'te with a loop at the end.",
  "れ": "Someone kneeling to 're'st.",
  "ろ": "Like る but the 'ro'ad has no loop.",
  "わ": "A 'wa'sp folding its wing.",
  "を": "Someone tripping over: 'whoa!'",
  "ん": "Looks like a handwritten 'n'.",
  // katakana
  "ア": "An 'a'xe.",
  "イ": "An 'ea'gle's beak and neck: 'ee'.",
  "ウ": "A hut with an antenna: 'oo', nice signal.",
  "エ": "An 'e'levator shaft (like a capital I).",
  "オ": "An 'o'pera singer with arms wide: 'oh!'",
  "カ": "Same shape as か, minus the extra cut: 'ka'.",
  "キ": "A 'key' with two teeth, all straight lines.",
  "ク": "A cook's chopping knife: 'ku'.",
  "ケ": "A 'ke'g on its side.",
  "コ": "A 'co'rner of a box.",
  "サ": "A 'sa'ddle on two posts.",
  "シ": "A smiling face: two eyes and a mouth going UP: 'she' smiles.",
  "ス": "A 'su'mo wrestler squatting.",
  "セ": "Looks like せ, just straighter: 'se'.",
  "ソ": "A needle 'sew'ing DOWNWARD: two short lines and a long one going down.",
  "タ": "Like ク with a bar inside: a 'ta'ble knife.",
  "チ": "A 'chee'rleader holding a pompom.",
  "ツ": "Two drops and a wave falling DOWN: 'tsu'nami.",
  "テ": "A 'te'lephone pole.",
  "ト": "A 'to'tem pole with one branch.",
  "ナ": "A cross leaning over like a 'na'p: 'na'.",
  "ニ": "Two lines, like two 'knee's.",
  "ヌ": "Chopsticks crossing in 'noo'dles.",
  "ネ": "A 'ne'cklace pendant hanging down.",
  "ノ": "A single slash: 'no'.",
  "ハ": "Two lines laughing: 'ha'.",
  "ヒ": "A 'hee'l of a shoe.",
  "フ": "A hook: 'foo'.",
  "ヘ": "Same as へ: a little hill, 'hey'.",
  "ホ": "A 'ho'ly cross with two side marks.",
  "マ": "'Ma'ma's handbag.",
  "ミ": "Three lines: 'me', 'me', 'me'.",
  "ム": "A cow's head saying 'moo'.",
  "メ": "A big X: 'meh', crossed out.",
  "モ": "Like テ with 'mo're on it.",
  "ヤ": "A 'ya'k horn.",
  "ユ": "A 'U'-turn: 'you'.",
  "ヨ": "A 'yo'-yo seen from the side (like a backwards E).",
  "ラ": "A 'ra'bbit with a flat ear on top.",
  "リ": "Same as り: two 'ree'ds.",
  "ル": "Two lines of a 'roo'te splitting.",
  "レ": "Like a capital L: 're'.",
  "ロ": "A box-shaped 'ro'ad sign.",
  "ワ": "A 'wa'ter glass seen from the side.",
  "ヲ": "Like フ with a bar: 'whoa'.",
  "ン": "Like ソ but the long stroke goes UP: 'n'."
};

// Spaced-review intervals in days for boxes 0..5
export const BOX = [0, 1, 3, 7, 14, 30];
export const GOAL = 30;

// Accepted alternative romanizations when typing
export const ALT = { shi: ["si"], chi: ["ti"], tsu: ["tu"], fu: ["hu"], wo: ["o"], n: ["nn"] };
