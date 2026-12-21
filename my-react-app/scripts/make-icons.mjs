// Makes the app icons (public/icons/*.png) that phones and Chrome use when
// the site is installed as an app. Run once: node scripts/make-icons.mjs
// The logo itself lives in public/logo-mark.svg; favicon.svg is the same
// letter drawn larger, without the hill, so it stays clear at 16px.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

// Rounded icon, exactly the logo.
const any = readFileSync('public/logo-mark.svg', 'utf8');
// Square, full-bleed icon with the letter kept inside the centre "safe zone",
// for Android, which cuts icons into circles or other shapes.
const letter = any.match(/<path fill="#f4f0de"[^>]*\/>/)?.[0];
if (!letter) throw new Error('Letter not found in public/logo-mark.svg');
const maskable = any
  .replaceAll('rx="112"', '')
  .replace(letter, `<g transform="translate(256 236) scale(0.84) translate(-256 -226)">${letter}</g>`);

const out = [
  [any, 192, 'icon-192.png'],
  [any, 512, 'icon-512.png'],
  [maskable, 192, 'maskable-192.png'],
  [maskable, 512, 'maskable-512.png'],
  [maskable, 180, 'apple-touch-icon.png'], // iPhone adds its own rounded corners
];
for (const [svg, size, name] of out) {
  await sharp(Buffer.from(svg), { density: 72 * Math.max(1, size / 512) }).resize(size, size).png().toFile(`public/icons/${name}`);
  console.log('wrote public/icons/' + name);
}
