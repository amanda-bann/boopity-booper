// npm run placeholders
// Generates PLACEHOLDER assets so the game runs before the real ones exist:
//   - public/assets/dogs/placeholder-<n>.webp  cartoon dog faces with known nose positions
//   - public/assets/ui/logo.png                title logo (system font; swap for the final logo, task 9.4)
//   - public/assets/audio/boop.wav, sneeze.wav synthesized sounds, ONLY if missing: Amanda's
//     real recordings (npm run sounds) are never overwritten
import sharp from 'sharp';
import { mkdir, writeFile as fsWriteFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const pub = (...p) => path.join(ROOT, 'public/assets', ...p);

// Never replace real sounds made by `npm run sounds` with synthesized ones.
const writeFile = (file, data) => {
  if (file.includes(`${path.sep}audio${path.sep}`) && existsSync(file)) {
    console.log(`Kept ${path.relative(ROOT, file)} (real recording; not replaced)`);
    return Promise.resolve();
  }
  return fsWriteFile(file, data);
};

// ---------- dog faces ----------
const faces = [
  { fur: '#B07A4A', ear: '#7A4E2B', w: 600, h: 720, nose: { x: 0.5, y: 0.6 } },
  { fur: '#D9B38C', ear: '#A0703F', w: 720, h: 600, nose: { x: 0.45, y: 0.58 } },
  { fur: '#5B4636', ear: '#3B2A1E', w: 640, h: 640, nose: { x: 0.55, y: 0.62 } },
];
function faceSvg({ fur, ear, w, h, nose }) {
  const nx = nose.x * w, ny = nose.y * h, s = Math.min(w, h);
  const hr = s * 0.36;
  const hx = nx, hy = ny - s * 0.12;
  const nr = s * 0.06;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <rect width="100%" height="100%" fill="#FFF4D6"/>
  <ellipse cx="${hx - hr * 0.95}" cy="${hy - hr * 0.2}" rx="${hr * 0.35}" ry="${hr * 0.7}" fill="${ear}" transform="rotate(20 ${hx - hr * 0.95} ${hy})"/>
  <ellipse cx="${hx + hr * 0.95}" cy="${hy - hr * 0.2}" rx="${hr * 0.35}" ry="${hr * 0.7}" fill="${ear}" transform="rotate(-20 ${hx + hr * 0.95} ${hy})"/>
  <circle cx="${hx}" cy="${hy}" r="${hr}" fill="${fur}"/>
  <ellipse cx="${nx}" cy="${ny + nr * 0.6}" rx="${hr * 0.45}" ry="${hr * 0.33}" fill="#F3E3CC"/>
  <circle cx="${hx - hr * 0.38}" cy="${hy - hr * 0.2}" r="${s * 0.035}" fill="#1E1208"/>
  <circle cx="${hx + hr * 0.38}" cy="${hy - hr * 0.2}" r="${s * 0.035}" fill="#1E1208"/>
  <ellipse cx="${nx}" cy="${ny}" rx="${nr * 1.2}" ry="${nr}" fill="#1E1208"/>
  <ellipse cx="${nx - nr * 0.4}" cy="${ny - nr * 0.4}" rx="${nr * 0.3}" ry="${nr * 0.18}" fill="#ffffff" opacity="0.6"/>
  <text x="50%" y="${h - 24}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="#A08060">placeholder</text>
</svg>`;
}

await mkdir(pub('dogs'), { recursive: true });
const entries = [];
for (const [i, f] of faces.entries()) {
  const file = `placeholder-${i + 1}.webp`;
  await sharp(Buffer.from(faceSvg(f))).webp({ quality: 80 }).toFile(pub('dogs', file));
  const r = +((Math.min(f.w, f.h) * 0.075) / f.w).toFixed(3);
  entries.push({ key: `placeholder-${i + 1}`, src: `assets/dogs/${file}`, nose: { ...f.nose, r } });
}
console.log('Placeholder photo entries:\n' + JSON.stringify(entries, null, 2));

// ---------- logo ----------
await mkdir(pub('ui'), { recursive: true });
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFE38A"/><stop offset="1" stop-color="#F4B400"/>
    </linearGradient>
  </defs>
  <g font-family="Arial Rounded MT Bold, Arial Black, Helvetica, sans-serif" font-weight="900" text-anchor="middle">
    <text x="600" y="175" font-size="150" fill="#3A2266" stroke="#3A2266" stroke-width="34" stroke-linejoin="round">Boopity</text>
    <text x="600" y="175" font-size="150" fill="url(#g)" stroke="#FF7BB0" stroke-width="8" stroke-linejoin="round">Boopity</text>
    <text x="600" y="345" font-size="150" fill="#3A2266" stroke="#3A2266" stroke-width="34" stroke-linejoin="round">Booper</text>
    <text x="600" y="345" font-size="150" fill="url(#g)" stroke="#FF7BB0" stroke-width="8" stroke-linejoin="round">Booper</text>
  </g>
</svg>`;
await sharp(Buffer.from(logoSvg)).png({ compressionLevel: 9, palette: true }).toFile(pub('ui', 'logo.png'));

// ---------- sounds ----------
function wav(samples, rate = 22050) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32000), 44 + i * 2));
  return buf;
}
const R = 22050;
// boop: quick upward sine chirp with a soft attack and fast decay
{
  const n = Math.round(R * 0.14); const out = []; let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n; const f = 520 + 520 * t * (2 - t);
    ph += (2 * Math.PI * f) / R;
    const env = Math.min(1, i / (R * 0.006)) * Math.pow(1 - t, 2.2);
    out.push(0.7 * env * (Math.sin(ph) + 0.25 * Math.sin(2 * ph)));
  }
  await mkdir(pub('audio'), { recursive: true });
  await writeFile(pub('audio', 'boop.wav'), wav(out, R));
}
// sneeze: "ah" (rising tone) then "choo" (filtered noise burst)
{
  const out = []; let ph = 0; let lp = 0;
  const a = Math.round(R * 0.18), c = Math.round(R * 0.22);
  for (let i = 0; i < a; i++) {
    const t = i / a; ph += (2 * Math.PI * (300 + 250 * t)) / R;
    out.push(0.35 * Math.sin(Math.PI * t) * (Math.sin(ph) + 0.4 * Math.sin(3 * ph)));
  }
  for (let i = 0; i < c; i++) {
    const t = i / c; lp += 0.35 * (Math.random() * 2 - 1 - lp);
    out.push(0.9 * Math.min(1, i / (R * 0.01)) * Math.pow(1 - t, 1.6) * lp * 2.2);
  }
  await writeFile(pub('audio', 'sneeze.wav'), wav(out, R));
}
console.log('Placeholders written.');
