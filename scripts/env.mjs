// Turns Poly Haven downloads into small app assets: node scripts/env.mjs <folder with hdri/, bg/, tex/>
import sharp from 'sharp'; import fs from 'fs'; import path from 'path';
const src = process.argv[2]; sharp.concurrency(4);
for (const f of fs.readdirSync(path.join(src, 'bg'))) await sharp(path.join(src, 'bg', f), { limitInputPixels: false }).resize(8192, 4096).webp({ quality: 80, effort: 4 }).toFile(path.join('public/env', f.replace('.jpg', '.webp')));
for (const f of fs.readdirSync(path.join(src, 'tex'))) await sharp(path.join(src, 'tex', f)).webp({ quality: f.includes('_nor') ? 90 : 82 }).toFile(path.join('public/tex', f.replace('.jpg', '.webp')));
// Lighting HDRs: average 2x2 pixels down to 1k, written back as flat RGBE.
for (const f of fs.readdirSync(path.join(src, 'hdri'))) {
  const b = fs.readFileSync(path.join(src, 'hdri', f)); let p = 0; const line = () => { let e = b.indexOf(10, p), s = b.toString('latin1', p, e); p = e + 1; return s; };
  let l; while ((l = line()) !== ''); const [, h, , w] = line().split(' ').map(Number); const W = w, H = h, out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) { if (b[p] !== 2 || b[p + 1] !== 2) throw Error('not RLE ' + f); p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < W;) { let n = b[p++]; if (n > 128) { const v = b[p++]; for (n -= 128; n--;) out[(y * W + x++) * 4 + c] = v; } else for (; n--;) out[(y * W + x++) * 4 + c] = b[p++]; } }
  const w2 = W / 2, h2 = H / 2, o = Buffer.alloc(w2 * h2 * 4);
  for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const s = [0, 0, 0]; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = ((y * 2 + dy) * W + x * 2 + dx) * 4, e = out[i + 3] ? 2 ** (out[i + 3] - 136) : 0; for (let c = 0; c < 3; c++) s[c] += out[i + c] * e / 4; }
    const m = Math.max(...s), i = (y * w2 + x) * 4; if (m > 1e-32) { const e = Math.floor(Math.log2(m)) + 1, k = 256 / 2 ** e; for (let c = 0; c < 3; c++) o[i + c] = Math.min(255, s[c] * k); o[i + 3] = e + 128; } }
  fs.writeFileSync(path.join('public/env', f), Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h2} +X ${w2}\n`), o]));
}
