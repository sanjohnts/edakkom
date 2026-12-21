// Makes the app icons (public/icons/*.png) that phones and Chrome use when
// the site is installed as an app. Run once: node scripts/make-icons.mjs
import sharp from 'sharp';

// Rounded icon (same look as favicon.svg).
const any = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#121311"/><text x="31" y="46" text-anchor="middle" font-family="Georgia,serif" font-size="40" font-weight="700" fill="#efede5">E</text><rect x="44" y="14" width="8" height="8" rx="4" fill="#d6e36c"/></svg>`;
// Square, full-bleed icon with the mark kept inside the centre "safe zone",
// for Android, which cuts icons into circles or other shapes.
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#121311"/><g transform="translate(32 32) scale(0.72) translate(-32 -32)"><text x="31" y="46" text-anchor="middle" font-family="Georgia,serif" font-size="40" font-weight="700" fill="#efede5">E</text><rect x="44" y="14" width="8" height="8" rx="4" fill="#d6e36c"/></g></svg>`;

const out = [
  [any, 192, 'icon-192.png'],
  [any, 512, 'icon-512.png'],
  [maskable, 192, 'maskable-192.png'],
  [maskable, 512, 'maskable-512.png'],
  [maskable, 180, 'apple-touch-icon.png'], // iPhone adds its own rounded corners
];
for (const [svg, size, name] of out) {
  await sharp(Buffer.from(svg), { density: 72 * (size / 64) }).resize(size, size).png().toFile(`public/icons/${name}`);
  console.log('wrote public/icons/' + name);
}
