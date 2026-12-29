// Finds the beats in the site's song and writes js/beats.js, which the art moves to.
// Run it again after changing audio/Music.mp3 (needs ffmpeg):  node tools/beats.js
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const RATE = 11025, FPS = 40, LOUD_FPS = 4;
const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; // 0 to 63

const files = ['/audio/Music.mp3'];

const level = (file, filter) => { // loudness per frame, in dB
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(ROOT, file), '-ac', '1', '-ar', RATE,
    ...(filter ? ['-af', filter] : []), '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  const pcm = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - (raw.length % 2)));
  const n = Math.floor((pcm.length / RATE) * FPS), out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor((i * RATE) / FPS), b = Math.min(pcm.length, a + Math.floor((RATE / FPS) * 1.5));
    let sum = 0;
    for (let j = a; j < b; j++) sum += pcm[j] * pcm[j];
    out[i] = 10 * Math.log10(sum / (b - a) + 100);
  }
  return out;
};
const rise = (e) => e.map((v, i) => Math.max(0, v - (e[i - 1] + e[i - 2] + e[i - 3]) / 3 || 0));
const pick = (list, q) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * q)];

let map = {};
for (const file of files) {
  const low = level(file, 'lowpass=f=130:p=2,lowpass=f=130:p=2,highpass=f=30'), all = level(file);
  const loudest = pick(all, 0.98), lowTop = pick(low, 0.95);
  const a = rise(low), b = rise(all);
  // a hit: bass jumps up, helped by the whole mix jumping with it, and it is really loud
  const jump = a.map((v, i) => (0.7 * v + 0.6 * b[i]) * Math.max(0, 1 - (lowTop - low[i]) / 24));
  const top = pick(jump.filter((v) => v > 0.5), 0.95);
  const hits = [];
  for (let i = 2; i < jump.length - 2; i++) {
    const v = Math.min(1, jump[i] / top);
    if (v < 0.22 || jump[i] < Math.max(jump[i - 1], jump[i - 2], jump[i + 1], jump[i + 2])) continue;
    const last = hits[hits.length - 1];
    if (last && i - last.i < FPS * 0.13) { if (v > last.v) { last.i = i; last.v = v; } continue; }
    hits.push({ i, v });
  }
  // no clear beat: keep only the strongest, or it just jitters
  const most = Math.round((all.length / FPS) * 2);
  if (hits.length > most) {
    const floor = pick(hits.map((h) => h.v), 1 - most / hits.length);
    hits.splice(0, hits.length, ...hits.filter((h) => h.v >= floor));
  }
  // biggest moments: a strong hit where the song also gets louder
  const mean = (from, to) => { let s = 0, n = 0; for (let k = Math.max(0, from); k < Math.min(all.length, to); k++) { s += all[k]; n++; } return n ? s / n : 0; };
  const big = [];
  for (const h of hits.map((h) => ({ ...h, score: h.v + Math.max(0, mean(h.i, h.i + FPS * 2) - mean(h.i - FPS * 2, h.i)) / 6 })).sort((x, y) => y.score - x.score)) {
    if (big.length >= Math.ceil(all.length / FPS / 10)) break;
    if (h.i > FPS && big.every((k) => Math.abs(k - h.i) > FPS * 5)) big.push(h.i);
  }
  const env = new Float64Array(all.length);
  let k = 0, e = 0;
  for (let i = 0; i < env.length; i++) {
    e *= Math.exp(-1 / (FPS * 0.15));
    if (hits[k] && hits[k].i === i) e = Math.max(e, 0.35 + 0.65 * hits[k++].v);
    env[i] = e;
  }
  const loud = Array.from({ length: Math.ceil(all.length / (FPS / LOUD_FPS)) }, (_, i) => {
    const step = FPS / LOUD_FPS;
    return Math.max(0, Math.min(1, 1 - (loudest - mean(i * step - step, i * step + step * 2)) / 18));
  });
  const code = (list) => Array.from(list, (v) => CODE[Math.round(v * 63)]).join('');
  map = { hit: code(env), loud: code(loud), big: big.sort((x, y) => x - y).map((i) => +(i / FPS).toFixed(2)) };

  // report: how evenly the hits land on a tempo grid
  let best = [0, 0];
  for (let bpm = 80; bpm <= 180; bpm += 0.25) {
    const step = 15 / bpm; let re = 0, im = 0, w = 0;
    for (const h of hits) { const p = (h.i / FPS / step) * 2 * Math.PI; re += h.v * Math.cos(p); im += h.v * Math.sin(p); w += h.v; }
    const s = Math.hypot(re, im) / w; if (s > best[1]) best = [bpm, s];
  }
  console.log(file.padEnd(26), `${(all.length / FPS).toFixed(1)}s  ${hits.length} hits (${(hits.length / all.length * FPS).toFixed(1)}/s)  grid ${best[0]} bpm fit ${best[1].toFixed(2)}  big ${map.big.join(' ')}`);
}
fs.writeFileSync(path.join(ROOT, 'js/beats.js'), `// made by tools/beats.js, do not edit\nwindow.BEATS = ${JSON.stringify({ fps: FPS, loudFps: LOUD_FPS, ...map })};\n`);
