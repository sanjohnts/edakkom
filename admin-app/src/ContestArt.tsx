/**
 * Drawn pictures of a decorated Christmas tree and a lit pulkoodu, used on the
 * contest page before (and beside) real entries. Pure SVG built from a seed,
 * so each seed gives the same picture on the server and in the browser.
 */
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function treeSvg(seed: number) {
  const r = rng(seed * 7919 + 11);
  const pals = [['#c8372d', '#e2a93a', '#fff3cf'], ['#2f6fd6', '#e8e8f0', '#e2a93a'], ['#e8604a', '#ffb85c', '#fbf6e6'], ['#b3141e', '#f6d68a', '#7fd0c8']];
  const p = pals[seed % pals.length];
  const wall = ['#4a2a1c', '#2c3a4a', '#3d2f45', '#33402c'][seed % 4];
  const layers: [number, number, number][] = [[60, 130, 58], [100, 185, 82], [140, 245, 108]];
  let s = `<svg viewBox="0 0 300 375" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="ct${seed}" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="${wall}" stop-opacity=".75"/><stop offset="1" stop-color="#120a06"/></radialGradient></defs><rect width="300" height="375" fill="url(#ct${seed})"/><rect y="300" width="300" height="75" fill="#2a1a10"/><ellipse cx="150" cy="305" rx="120" ry="12" fill="#000" opacity=".35"/><rect x="138" y="245" width="24" height="45" fill="#5b3a22"/>`;
  for (const [a, b, w] of layers)
    s += `<polygon points="150,${a} ${150 - w},${b} ${150 + w},${b}" fill="#1f5a32"/><polygon points="150,${a} 150,${b} ${150 + w},${b}" fill="#163f24"/><polyline points="150,${a} ${150 - w},${b}" stroke="#3f8a55" stroke-width="3" fill="none"/>`;
  for (let i = 0; i < 26; i++) {
    const [a, b, w] = layers[Math.floor(r() * 3)];
    const y = a + 18 + r() * (b - a - 22);
    const x = 150 + (r() * 2 - 1) * (w * (y - a) / (b - a) - 6);
    s += i % 3
      ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${p[2]}" opacity=".95"/>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5 + r() * 3).toFixed(1)}" fill="${p[i % 2]}"/><circle cx="${(x - 2).toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="1.6" fill="#fff" opacity=".7"/>`;
  }
  s += `<polygon points="150,34 156,50 173,50 159,60 164,76 150,66 136,76 141,60 127,50 144,50" fill="#f6d68a" stroke="#e2a93a"/>`;
  for (const [x, y, w, h, c] of [[86, 272, 40, 30, p[0]], [176, 278, 46, 24, p[1]], [128, 284, 34, 22, '#7fd0c8']] as [number, number, number, number, string][])
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x + w / 2 - 3}" y="${y}" width="6" height="${h}" fill="#fff3cf"/>`;
  return s + '</svg>';
}

export function cribSvg(seed: number) {
  const r = rng(seed * 4231 + 7);
  const sx = 60 + r() * 180;
  const lights = ['#ff5a5a', '#ffd166', '#7fd0c8', '#9b8cff'];
  let s = `<svg viewBox="0 0 300 375" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="cc${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1633"/><stop offset="1" stop-color="#2a3466"/></linearGradient></defs><rect width="300" height="375" fill="url(#cc${seed})"/>`;
  for (let i = 0; i < 30; i++) s += `<circle cx="${(r() * 300).toFixed(0)}" cy="${(r() * 140).toFixed(0)}" r="${(r() * 1.4 + 0.4).toFixed(1)}" fill="#fff" opacity=".8"/>`;
  s += `<polygon points="${sx},20 ${sx + 5},38 ${sx + 24},40 ${sx + 9},52 ${sx + 14},70 ${sx},58 ${sx - 14},70 ${sx - 9},52 ${sx - 24},40 ${sx - 5},38" fill="#ffe9a8"/><circle cx="${sx}" cy="46" r="34" fill="#ffe9a8" opacity=".15"/>`;
  s += `<rect y="290" width="300" height="85" fill="#b88a3c"/><path d="M0 290 Q75 282 150 290 T300 290 V300 H0Z" fill="#d2a557"/>`;
  s += `<rect x="62" y="170" width="176" height="122" fill="#3b2412"/><rect x="62" y="170" width="10" height="122" fill="#6b4423"/><rect x="228" y="170" width="10" height="122" fill="#6b4423"/>`;
  s += `<polygon points="150,96 44,176 256,176" fill="#c9a25a"/><polygon points="150,96 150,176 256,176" fill="#a7823f"/>`;
  for (let i = 0; i < 9; i++) s += `<line x1="150" y1="98" x2="${54 + i * 24}" y2="174" stroke="#8a6a2e" stroke-width="1.4" opacity=".7"/>`;
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    s += `<circle cx="${(44 + t * 106).toFixed(1)}" cy="${(176 - t * 80).toFixed(1)}" r="3.2" fill="${lights[(i + seed) % 4]}"/><circle cx="${(256 - t * 106).toFixed(1)}" cy="${(176 - t * 80).toFixed(1)}" r="3.2" fill="${lights[(i + seed + 2) % 4]}"/>`;
  }
  s += `<path d="M120 270 h60 l-8 20 h-44z" fill="#7a4e26"/><ellipse cx="150" cy="268" rx="20" ry="8" fill="#fff3cf"/><circle cx="138" cy="264" r="6" fill="#f2c9a0"/>`;
  s += `<path d="M96 290 L104 232 L120 232 L126 290Z" fill="#2f6fd6"/><circle cx="112" cy="222" r="10" fill="#e0b48a"/><path d="M101 222 a11 11 0 0 1 22 0 v8 h-22z" fill="#9ec3ff"/>`;
  s += `<path d="M176 290 L182 226 L200 226 L206 290Z" fill="#7a5230"/><circle cx="191" cy="215" r="10" fill="#d9a47a"/><line x1="214" y1="200" x2="214" y2="290" stroke="#5b3a22" stroke-width="4"/>`;
  s += `<ellipse cx="248" cy="300" rx="20" ry="13" fill="#f4f0de"/><circle cx="266" cy="294" r="7" fill="#3b3b3b"/><ellipse cx="44" cy="304" rx="18" ry="12" fill="#e8e4d0"/><circle cx="28" cy="298" r="6" fill="#3b3b3b"/>`;
  return s + '</svg>';
}

/** Wrapped gift box with a bow, lit from the left. One colour set per prize. */
export const GIFT_COLOURS = {
  red: { box: '#c8372d', shade: '#9e2219', lid: '#d9483c', ribbon: '#e2a93a', ribbonShade: '#b9842a' },
  green: { box: '#2f7a46', shade: '#1f5a32', lid: '#3a8d54', ribbon: '#f6d68a', ribbonShade: '#cfae5e' },
  blue: { box: '#2f6fd6', shade: '#1f4fa3', lid: '#4a84e0', ribbon: '#f4f0de', ribbonShade: '#c9c4ad' },
} as const;

export function GiftBox({ colour = 'red', className = '' }: { colour?: keyof typeof GIFT_COLOURS; className?: string }) {
  const c = GIFT_COLOURS[colour];
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <ellipse cx="60" cy="112" rx="44" ry="5" fill="#000" opacity=".15" />
      <rect x="18" y="54" width="84" height="56" rx="2" fill={c.box} />
      <rect x="60" y="54" width="42" height="56" fill={c.shade} />
      <rect x="18" y="74" width="84" height="11" fill={c.ribbon} />
      <rect x="60" y="74" width="42" height="11" fill={c.ribbonShade} />
      <rect x="53" y="54" width="14" height="56" fill={c.ribbon} />
      <rect x="60" y="54" width="7" height="56" fill={c.ribbonShade} />
      <rect x="12" y="40" width="96" height="18" rx="3" fill={c.lid} />
      <rect x="60" y="40" width="48" height="18" rx="3" fill={c.box} />
      <rect x="52" y="40" width="16" height="18" fill={c.ribbon} />
      <rect x="60" y="40" width="8" height="18" fill={c.ribbonShade} />
      <path d="M14 42 H58" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
      <path d="M60 38 C46 18 26 20 30 32 C33 41 50 40 60 38Z" fill={c.ribbon} />
      <path d="M60 38 C74 18 94 20 90 32 C87 41 70 40 60 38Z" fill={c.ribbonShade} />
      <path d="M60 38 C50 28 38 27 38 32 C39 36 50 37 60 38Z" fill="#000" opacity=".12" />
      <path d="M56 40 L48 54 M64 40 L72 54" stroke={c.ribbonShade} strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="38" r="6" fill={c.ribbon} />
      <circle cx="58" cy="36" r="2" fill="#fff" opacity=".6" />
      <path d="M100 14 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#f6d68a" />
      <path d="M16 20 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" fill="#f6d68a" opacity=".8" />
    </svg>
  );
}

export function ContestArt({ kind, seed = 1, className = '' }: { kind: 'tree' | 'crib'; seed?: number; className?: string }) {
  return <div className={`[&>svg]:block [&>svg]:size-full ${className}`} dangerouslySetInnerHTML={{ __html: kind === 'tree' ? treeSvg(seed) : cribSvg(seed) }} />;
}
