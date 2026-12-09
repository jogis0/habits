// Generates assets/sounds/complete.wav: a short, soft two-note chime (E6 → B6).
// Run once with `node scripts/gen-chime.js`; the output is committed.
const fs = require('fs');
const path = require('path');

const rate = 44100;
const duration = 0.42;
const n = Math.floor(rate * duration);
const samples = new Int16Array(n);

const notes = [
  { freq: 1318.5, start: 0.0, gain: 0.32 },
  { freq: 1975.5, start: 0.075, gain: 0.26 },
];

for (let i = 0; i < n; i++) {
  const t = i / rate;
  let v = 0;
  for (const note of notes) {
    const nt = t - note.start;
    if (nt < 0) continue;
    const attack = Math.min(1, nt / 0.004); // tiny attack to avoid clicks
    const decay = Math.exp(-nt * 11);
    // Fundamental plus a quiet octave partial for a bell-like tone.
    const tone = Math.sin(2 * Math.PI * note.freq * nt) + 0.18 * Math.sin(2 * Math.PI * note.freq * 2 * nt);
    v += note.gain * attack * decay * tone;
  }
  const fadeOut = Math.min(1, (duration - t) / 0.03);
  samples[i] = Math.max(-1, Math.min(1, v * fadeOut)) * 32767;
}

const dataSize = samples.length * 2;
const buf = Buffer.alloc(44 + dataSize);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataSize, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); // PCM
buf.writeUInt16LE(1, 22); // mono
buf.writeUInt32LE(rate, 24);
buf.writeUInt32LE(rate * 2, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataSize, 40);
Buffer.from(samples.buffer).copy(buf, 44);

const out = path.join(__dirname, '..', 'assets', 'sounds', 'complete.wav');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, buf);
console.log('Wrote', out, buf.length, 'bytes');
