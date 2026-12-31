// HAIKAL Edition — SFX ketikan Stage X (klik tombol keyboard + Enter, volume rendah).
// Deterministik: timing diambil dari event T1_EVENTS / T2_EVENTS; berhenti saat keyboard turun
// (tidak ada SFX selama log terminal / transisi ke Loading). Tanpa ambience/whoosh/musik.
import fs from 'node:fs';
import path from 'node:path';

const SR = 48000;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** Kumpulkan daftar klik dari event typing T1 + T2 + Enter (urut waktu). */
export function collectTypingClicks(events1, events2, tl) {
  const clicks = [];
  for (const ev of events1 || []) {
    clicks.push({ t: Number(ev.T), kind: ev.key === 'space' ? 'space' : 'key', ch: ev.ch });
  }
  clicks.push({ t: Number(tl.enter1), kind: 'enter', ch: 'Enter' });
  for (const ev of events2 || []) {
    clicks.push({ t: Number(ev.T), kind: ev.key === 'space' ? 'space' : 'key', ch: ev.ch });
  }
  clicks.push({ t: Number(tl.enter2), kind: 'enter', ch: 'Enter' });
  clicks.sort((a, b) => a.t - b.t);
  return clicks;
}

/** Sintesis klik keyboard pendek (deterministik) → WAV PCM 16-bit 48 kHz stereo. */
export function writeTypingSfx({ events1, events2, timeline, duration, outFile, jsonFile }) {
  const clicks = collectTypingClicks(events1, events2, timeline).filter((c) => c.t >= 0 && c.t < duration);
  const total = Math.round(Number(duration) * SR);
  const L = new Float64Array(total);
  const R = new Float64Array(total);
  const rnd = rng(20261231);
  let peak = 0;
  let energy = 0;

  for (const c of clicks) {
    const isEnter = c.kind === 'enter';
    const isSpace = c.kind === 'space';
    const clickDur = isEnter ? 0.085 : isSpace ? 0.065 : 0.038;
    const start = Math.max(0, Math.round(c.t * SR));
    const f0 = isEnter ? 430 + rnd() * 140 : isSpace ? 330 + rnd() * 90 : 1500 + rnd() * 1200;
    const amp = isEnter ? 0.22 : isSpace ? 0.165 : 0.11 + rnd() * 0.05;
    const tau = isEnter ? 0.020 : isSpace ? 0.016 : 0.0052 + rnd() * 0.0022;
    const noiseTau = 0.0035;
    const pan = 0.5 + (rnd() - 0.5) * 0.14;
    const gl = Math.cos(pan * Math.PI / 2) * 1.25;
    const gr = Math.sin(pan * Math.PI / 2) * 1.25;
    const n = Math.min(Math.round(clickDur * SR), total - start);
    let filt = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = (1 - Math.exp(-t / 0.00045)) * Math.exp(-t / tau);
      const phase = 2 * Math.PI * f0 * t;
      const tone = Math.sin(phase + 0.35 * Math.sin(phase * 2.31));
      const w = rnd() * 2 - 1;
      filt = filt * 0.55 + w * 0.45;
      const nEnv = Math.exp(-t / noiseTau);
      const s = amp * env * (0.62 * tone + 0.58 * filt * nEnv);
      L[start + i] += s * gl;
      R[start + i] += s * gr;
    }
  }

  const dataLen = total * 4;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataLen, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(dataLen, 40);
  for (let i = 0; i < total; i++) {
    const l = Math.max(-0.98, Math.min(0.98, L[i]));
    const r = Math.max(-0.98, Math.min(0.98, R[i]));
    if (Math.abs(l) > peak) peak = Math.abs(l);
    if (Math.abs(r) > peak) peak = Math.abs(r);
    energy += l * l + r * r;
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, buf);
  if (jsonFile) {
    fs.writeFileSync(jsonFile, JSON.stringify({
      duration, sampleRate: SR, clicks: clicks.length,
      events: clicks.map((c) => ({ t: +c.t.toFixed(4), kind: c.kind, ch: c.ch })),
      kbDown1: timeline.kbDown1, kbDown2: timeline.kbDown2,
    }, null, 2) + '\n');
  }
  const rms = Math.sqrt(energy / Math.max(1, total * 2));
  return { clicks: clicks.length, duration, peak, rms, outFile };
}
