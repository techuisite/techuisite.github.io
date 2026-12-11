const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { Resvg } = require('@resvg/resvg-js');
const out = process.argv[2];
const A = fs.readFileSync(path.join(__dirname, 'a.path'), 'utf8').trim();
const s = 68 / 2048, x0 = 43 - (1114 * s) / 2;           // same placement as the concept
// Artwork in a 100x100 box: Charter Bold "a" + slate cursor
const art = `<path transform="translate(${x0.toFixed(3)} 71) scale(${s.toFixed(6)} -${s.toFixed(6)})" fill="#1c1d1f" d="${A}"/>
<rect x="68" y="22" width="7" height="58" rx="2" fill="#4c6580"/>`;
const svg = (w, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}">${body}</svg>`;

// Favicon: rounded white tile with hairline border (reads on light and dark tabs)
const favicon = svg(100, `<rect x="0.75" y="0.75" width="98.5" height="98.5" rx="22" fill="#fff" stroke="#dce2e9" stroke-width="1.5"/>${art}`);
// iOS / iPadOS / apple-touch: full-bleed opaque square, system applies the mask
const ios = svg(100, `<rect width="100" height="100" fill="#fff"/>${art}`);
// macOS: 824pt rounded rect inside a 1024 canvas, with soft drop shadow
const mac = svg(1024, `<defs><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity="0.28"/></filter></defs>
<rect x="100" y="100" width="824" height="824" rx="185" fill="#fff" filter="url(#sh)"/>
<rect x="100.5" y="100.5" width="823" height="823" rx="184.5" fill="none" stroke="#000" stroke-opacity="0.08"/>
<g transform="translate(100 100) scale(8.24)">${art}</g>`);

const png = (src, size, file) => fs.writeFileSync(file, new Resvg(src, { fitTo: { mode: 'width', value: size } }).render().asPng());
const mk = d => (fs.mkdirSync(d, { recursive: true }), d);

const site = mk(path.join(out, 'site')), src = mk(path.join(out, 'source'));
fs.writeFileSync(path.join(site, 'favicon.svg'), favicon);
fs.writeFileSync(path.join(src, 'icon-favicon.svg'), favicon);
fs.writeFileSync(path.join(src, 'icon-ios.svg'), ios);
fs.writeFileSync(path.join(src, 'icon-macos.svg'), mac);
png(ios, 180, path.join(site, 'apple-touch-icon.png'));

// favicon.ico with 16/32/48 PNG entries
const icoSizes = [16, 32, 48], bufs = icoSizes.map(n => new Resvg(favicon, { fitTo: { mode: 'width', value: n } }).render().asPng());
const head = Buffer.alloc(6 + 16 * bufs.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(bufs.length, 4);
let off = head.length;
bufs.forEach((b, i) => { const e = 6 + 16 * i, n = icoSizes[i];
  head[e] = n; head[e + 1] = n; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(b.length, e + 8); head.writeUInt32LE(off, e + 12); off += b.length; });
fs.writeFileSync(path.join(site, 'favicon.ico'), Buffer.concat([head, ...bufs]));

// Xcode asset catalog: single-size iOS + full macOS set
const set = mk(path.join(out, 'AppIcon.appiconset'));
png(ios, 1024, path.join(set, 'ios-1024.png'));
const images = [{ filename: 'ios-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }];
for (const pt of [16, 32, 128, 256, 512]) for (const sc of [1, 2]) {
  const f = `mac-${pt}@${sc}x.png`; png(mac, pt * sc, path.join(set, f));
  images.push({ filename: f, idiom: 'mac', scale: `${sc}x`, size: `${pt}x${pt}` });
}
fs.writeFileSync(path.join(set, 'Contents.json'), JSON.stringify({ images, info: { author: 'xcode', version: 1 } }, null, 2));

// .icns for a Mac app without an asset catalog
const iconset = mk(path.join(out, 'Alvalog.iconset'));
for (const pt of [16, 32, 128, 256, 512]) for (const sc of [1, 2])
  fs.copyFileSync(path.join(set, `mac-${pt}@${sc}x.png`), path.join(iconset, sc === 1 ? `icon_${pt}x${pt}.png` : `icon_${pt}x${pt}@2x.png`));
execFileSync('iconutil', ['-c', 'icns', iconset, '-o', path.join(out, 'Alvalog.icns')]);
fs.rmSync(iconset, { recursive: true });
png(mac, 1024, path.join(out, 'preview-mac.png'));
png(ios, 1024, path.join(out, 'preview-ios.png'));
