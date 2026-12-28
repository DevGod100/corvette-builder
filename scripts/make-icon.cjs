// Builds build/icon.png and a multi-size build/icon.ico from the logo artwork.
const sharp = require('sharp'), fs = require('fs');
(async () => {
  const src = process.argv[2] || 'build/logo.png';
  const base = await sharp(src).extract({ left: 72, top: 72, width: 880, height: 880 }).png().toBuffer();
  const mask = s => Buffer.from(`<svg width="${s}" height="${s}"><rect width="${s}" height="${s}" rx="${s * 0.2}" fill="#fff"/></svg>`);
  const make = async s => sharp(await sharp(base).resize(s, s).modulate({ brightness: s < 64 ? 1.35 : 1.1 }).png().toBuffer())
    .composite([{ input: mask(s), blend: 'dest-in' }]).png().toBuffer();
  const sizes = [16, 24, 32, 48, 64, 128, 256], imgs = await Promise.all(sizes.map(make));
  const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let off = head.length;
  imgs.forEach((b, i) => { const o = 6 + i * 16, s = sizes[i] % 256; head[o] = s; head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(off, o + 12); off += b.length; });
  fs.writeFileSync('build/icon.ico', Buffer.concat([head, ...imgs]));
  fs.writeFileSync('build/icon.png', await make(512)); fs.copyFileSync('build/icon.png', 'public/logo.png');
})();
