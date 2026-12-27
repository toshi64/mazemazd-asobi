/* 音はぜんぶその場で合成する（音声ファイルなし）。声は端末の読み上げ */
let ac = null, master = null, soundOn = true, running = false;
const synth = window.speechSynthesis;
let voiceOk = false, tried = 0, triedAt = 0, pending = null;

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    /* 音が重なっても割れないように、最後にまとめて抑える */
    master = ac.createGain();
    master.gain.value = 1.5;
    const limit = ac.createDynamicsCompressor();
    master.connect(limit); limit.connect(ac.destination);
  }
  return ac;
}
/* 指を離すまで音を出せないブラウザがあるので、離した時に改めて起こす。
   声はもっと厳しく、iOSでは touchend か click の中で1度しゃべるまで、ずっと無視される。
   本当に声が出た（onstart）と分かるまで、触るたびに言いそびれた言葉で試す */
export function unlock(e) {
  const c = ctx();
  if (c && c.state !== "running") c.resume().catch(() => {});
  if (voiceOk || !synth || !soundOn || document.hidden || e.type === "pointerup" || Date.now() - triedAt < 500) return;
  triedAt = Date.now(); tried++;
  try {
    if (synth.speaking || synth.pending) synth.cancel();
    const p = pending || { parts: " ", opt: {} };
    token++; utter(p.parts, p.opt);
    /* 合図をくれない端末で、ずっと言い直しつづけないように */
    if (tried >= 4) { voiceOk = true; pending = null; }
  } catch { /* 声はおまけ */ }
}
export function isSoundOn() { return soundOn; }
export function setSound(on) {
  soundOn = on;
  if (!on) stopSpeaking();
}

/* 電話などで音が止められている間は、ためこまない（戻った時に一度に鳴ってしまう） */
function canPlay() {
  if (!soundOn || document.hidden || !ctx()) return false;
  if (ac.state === "running") running = true;
  return !running || ac.state === "running";
}
/* 音はおまけ。鳴らせなくても遊びは止めない */
const safe = fn => (...a) => { try { fn(...a); } catch (err) { console.warn(err); } };
export const tone = safe((freq, dur, type = "sine", vol = .18, delay = 0, slideTo = 0) => {
  if (!canPlay()) return;
  const t = ac.currentTime + delay, osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + .02);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + .05);
});
export const noise = safe((dur, vol = .3, from = 3200, to = 220, delay = 0) => {
  if (!canPlay()) return;
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.6);
  const t = ac.currentTime + delay, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; f.type = "lowpass"; g.gain.value = vol;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
});
const seq = (notes, step, dur, type, vol) => notes.forEach((n, i) => n && tone(n, dur, type, vol, i * step));

export const sfx = {
  pop: () => tone(520, .16, "sine", .22, 0, 940),
  unpop: () => tone(700, .16, "sine", .16, 0, 380),
  bubble() { const f = 160 + Math.random() * 260; tone(f, .22, "sine", .12, 0, f * 1.9); },
  clink: () => tone(2100 + Math.random() * 600, .09, "triangle", .05),
  plop() { tone(430, .2, "sine", .24, 0, 140); sfx.bubble(); },
  nope() { tone(392, .16, "triangle", .2, 0, 370); tone(330, .24, "triangle", .2, .15, 294); },
  giggle(hard) {
    const b = 600 + Math.random() * 160;
    [1, 1.33, 1.5, ...(hard ? [1.78, 2] : [])].forEach((m, i) => tone(b * m, .13, "sine", .13, i * .11, b * m * 1.3));
  },
  fanfare() { seq([523, 659, 784, 1047], .13, .38, "triangle", .22); tone(1318, .55, "triangle", .18, .55); tone(1568, .7, "sine", .12, .68); },
  bigFanfare() { seq([523, 523, 523, 659, 784, 659, 784, 1047, 1318, 1568], .11, .34, "triangle", .22); },
  weird() { tone(740, .28, "triangle", .2, 0, 392); tone(392, .3, "triangle", .18, .24, 587); tone(587, .42, "sine", .16, .5, 330); },
  munch() { [0, .17, .34].forEach(d => { noise(.09, .3, 1800, 500, d); tone(300, .1, "sine", .16, d, 150); }); },
  gulp() { [0, .2, .4].forEach((d, i) => tone(240 + i * 50, .16, "sine", .26, d, 110)); },
  boom() { tone(170, .8, "sine", .5, 0, 38); tone(90, .9, "triangle", .35, .02, 30); noise(.55, .5); },
  poof() { noise(.4, .35, 1600, 200); tone(300, .3, "sine", .2, 0, 900); },
  boing() { tone(180, .35, "sine", .28, 0, 520); tone(520, .3, "sine", .18, .18, 260); },
  whoosh: () => noise(.6, .3, 400, 4000),
  splash() { noise(.45, .3, 5000, 700); [0, .1, .2].forEach(d => tone(700 + Math.random() * 500, .12, "sine", .12, d, 1500)); },
  roar() { tone(130, .9, "sawtooth", .3, 0, 60); tone(97, .9, "sawtooth", .22, .03, 48); noise(.8, .25, 700, 120); },
  zap() { for (let i = 0; i < 7; i++) tone(i % 2 ? 1400 : 320, .07, "square", .09, i * .06, i % 2 ? 300 : 1500); },
  crack() { noise(.18, .5, 7000, 1500); [2600, 3100, 2300].forEach((f, i) => tone(f, .16, "triangle", .1, i * .05)); },
  sparkle: () => seq([1568, 1976, 2349, 3136], .07, .25, "sine", .1),
  up: () => seq([392, 523, 659, 784, 1047], .07, .16, "square", .07),
  down: () => seq([1047, 784, 659, 523, 392], .07, .16, "square", .07),
  fall: () => tone(1100, .7, "sine", .18, 0, 160),
  tune() { seq([523, 523, 784, 784, 880, 880, 784], .2, .19, "triangle", .2); },
  /* おなら。毎回ちがう長さと高さ */
  fart() {
    const n = 5 + Math.floor(Math.random() * 9), base = 75 + Math.random() * 60;
    for (let i = 0; i < n; i++) tone(base + Math.random() * 28 + i * 3, .075, "sawtooth", .26, i * .048, base * .8);
  },
  stir(p) { const f = 220 + p * 420; tone(f, .12, "sine", .1, 0, f * 1.4); }
};

/* みんなで踊る時の曲（きらきら星）。止める関数を返す */
export function playParty() {
  const C = 523, D = 587, E = 659, F = 698, G = 784, A = 880;
  const song = [C,C,G,G,A,A,G,0, F,F,E,E,D,D,C,0, G,G,F,F,E,E,D,0, G,G,F,F,E,E,D,0, C,C,G,G,A,A,G,0, F,F,E,E,D,D,C,0];
  let i = 0;
  const timer = setInterval(() => {
    const n = song[i % song.length];
    if (n) tone(n, .24, "triangle", .17);
    tone(i % 2 ? 196 : 131, .13, "sine", .16);
    if (i % 2) noise(.04, .1, 9000, 6000);
    if (++i >= song.length * 3) clearInterval(timer);   /* 置きっぱなしでも鳴りつづけない */
  }, 270);
  return () => clearInterval(timer);
}

/* ---------- 読み上げ ---------- */
let token = 0, voice = null, throttleAt = 0;
function pickVoice() {
  if (synth && !voice) voice = synth.getVoices().find(v => v.lang && v.lang.replace("_", "-").startsWith("ja")) || null;
}
if (synth && synth.addEventListener) synth.addEventListener("voiceschanged", pickVoice);

function utter(parts, opt) {
  pickVoice();
  [].concat(parts).filter(Boolean).forEach(text => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP"; u.rate = opt.rate || 1; u.pitch = opt.pitch || 1.15;
    if (voice) u.voice = voice;
    u.onstart = () => { voiceOk = true; pending = null; };
    synth.speak(u);
  });
}
/* cancel() の直後に speak() すると、iOSでは捨てられたり詰まったりする。
   割り込む時だけ、少し待ってから話す */
let cancelAt = 0;
export function speak(parts, opt = {}) {
  if (!soundOn || !synth || document.hidden) return;
  if (!voiceOk) { pending = { parts, opt }; if (!tried) return; }
  const my = ++token;
  try {
    if (synth.speaking || synth.pending) { synth.cancel(); cancelAt = Date.now(); }
    const rest = cancelAt + 140 - Date.now();
    const start = () => { if (my === token && soundOn && !document.hidden) utter(parts, opt); };
    if (rest > 0) setTimeout(start, rest); else start();
  } catch { /* 声はおまけ。出なくても遊べる */ }
}
/* 連打のたびに割り込ませると声が途切れるので、声は1秒ちょっとに1回まで */
export function speakThrottled(line, opt) {
  if (Date.now() - throttleAt < 1150) return;
  throttleAt = Date.now();
  speak(line, opt);
}
export function holdThrottle() { throttleAt = Date.now(); }
function stopSpeaking() {
  token++; cancelAt = Date.now();
  if (voiceOk || !soundOn) pending = null;
  if (synth) synth.cancel();
}

/* 裏に回ったら黙る。戻ってきたら、また鳴る */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { stopSpeaking(); if (ac) ac.suspend().catch(() => {}); }
  else if (ac) ac.resume().catch(() => {});
});
