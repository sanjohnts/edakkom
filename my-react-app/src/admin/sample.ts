import type { SupabaseClient } from '@supabase/supabase-js';
import { cribSvg, treeSvg } from '../components/ContestArt';

/* ————————————————————————————————————————————————
   Sample data for the admin page (/admin?sample), so the dashboard can be
   tried before Supabase is set up. It answers the same calls as the real
   database client, in memory: changes last until the page is reloaded.
   ———————————————————————————————————————————————— */

type Row = Record<string, unknown>;

const ago = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString();
const svg = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
const id = () => crypto.randomUUID();

/** Files "uploaded" in sample mode: path → blob: URL. */
export const sampleFiles = new Map<string, string>();

const db: Record<string, Row[]> = {
  submissions: [
    { id: id(), created_at: ago(2), type: 'video', name: 'Anu Joseph', contact: 'anu.sample@example.com', title: 'Edakkom from above', description: 'Drone shot over the junction and the church on the hill, filmed on a clear morning after the rains.', year: '2025', location: 'Edakkom junction', credit_name: true, storage_path: '/videos/edakkom-reel.mp4', media_type: 'video', status: 'pending', admin_note: null },
    { id: id(), created_at: ago(5), type: 'photo', name: 'Rajan K.', contact: '+91 98 0000 0000', title: 'Our tiled house, 1970s', description: 'My grandfather built this house in 1968. The jackfruit tree on the left is still there.', year: '1975', location: 'Near the vayanasala', credit_name: true, storage_path: '/images/old-tiled-house.webp', media_type: 'image', status: 'pending', admin_note: null },
    { id: id(), created_at: ago(26), type: 'photo', name: 'Mini Thomas', contact: 'mini.sample@example.com', title: 'School assembly', description: 'Morning assembly at the old school building.', year: '1982', location: 'Edakkom school', credit_name: false, storage_path: '/images/old-school-assembly.webp', media_type: 'image', status: 'pending', admin_note: null },
    { id: id(), created_at: ago(30), type: 'story', name: 'Joseph P.', contact: '+91 94 0000 0000', title: 'The first bus to Taliparamba', description: 'In 1964 the first bus came up the hill road. Everyone walked to the junction to see it.', year: '1964', location: 'Edakkom', credit_name: true, storage_path: null, media_type: null, status: 'pending', admin_note: null },
    { id: id(), created_at: ago(50), type: 'video', name: 'Sanju M.', contact: 'sanju.sample@example.com', title: 'Trip to Kannur', description: 'A short reel from our trip.', year: '2024', location: 'Kannur', credit_name: true, storage_path: '/videos/kannur-trip-reel.mp4', media_type: 'video', status: 'approved', admin_note: null },
    { id: id(), created_at: ago(80), type: 'photo', name: 'Unknown', contact: 'x@example.com', title: 'Blurry photo', description: 'Too dark to see.', year: '', location: '', credit_name: false, storage_path: '/images/old-riverside.webp', media_type: 'image', status: 'rejected', admin_note: null },
  ],
  contest_entries: [
    ['tree', 'Coconut-leaf tree', 'Kanaramvayal Vanitha Library', 'Kanaramvayal', 'Made from dried coconut leaves and clay lamps.', 'approved', 8, 1, 48, 3],
    ['tree', 'Red and gold family tree', 'Mathew family', 'Edakkom', 'Every ornament was made by the children.', 'approved', 7, 2, 21, 7],
    ['tree', 'Blue winter tree', "St. Paul's youth group", 'Church hill', 'Blue lights and paper snowflakes.', 'approved', 6, null, 57, 12],
    ['crib', 'Star of Bethlehem crib', 'Joseph and Ammu', 'Edakkom', 'A big star made from bamboo and paper.', 'approved', 9, 1, 64, 4],
    ['crib', 'Hilltop pulkoodu', 'Infant Jesus Church Sunday school', 'Church hill', 'Built on the hill with real straw and stones.', 'approved', 8, 2, 39, 9],
    ['tree', 'Our first tree', 'Riya S.', 'Vayakkara', 'Small tree on the veranda, lit every evening.', 'pending', null, null, 0, 3],
    ['crib', 'Paddy-field crib', 'Thomas K.', 'Kuttur', 'The crib sits in a little paddy field with real rice plants.', 'pending', null, null, 0, 1],
  ].map(([category, title, name, place, description, status, score, prize, votes, hours], i) => ({
    id: id(),
    created_at: ago(hours as number),
    category,
    title,
    description,
    name,
    phone: `+91 90 0000 00${10 + i}`,
    place,
    photo_paths: [svg((category === 'tree' ? treeSvg : cribSvg)(i + 3)), svg((category === 'tree' ? treeSvg : cribSvg)(i + 11))],
    video_path: i === 0 ? '/videos/edakkom-reel.mp4' : null,
    language: 'ml',
    status,
    score,
    prize,
    admin_note: null,
    votes,
  })),
  contest_settings: [{ id: 1, entries_close: '2026-12-24T23:59:00+05:30', votes_close: '2026-12-24T23:59:00+05:30', results_published: false }],
  gallery_items: [
    { id: id(), created_at: ago(100), storage_path: '/images/old-school-building.webp', title_en: 'The old school building', category: 'education', era: 'old', year: '1960s', credit: 'Family archive', published: true },
    { id: id(), created_at: ago(200), storage_path: '/images/old-water-wheel.webp', title_en: 'Water wheel in the paddy', category: 'village', era: 'old', year: '1970s', credit: null, published: true },
  ],
  video_items: [
    { id: id(), created_at: ago(120), storage_path: '/videos/kannur-trip-reel.mp4', poster_path: '/videos/kannur-trip-reel-poster.webp', title_en: 'Trip to Kannur', published: true },
  ],
  news_posts: [
    { id: id(), created_at: ago(10), date: '2026-12-10', title_en: 'Christmas contest is open', tag_en: 'Christmas', body_en: 'Send photos of your tree or pulkoodu before 24 December.', published: true },
  ],
  timeline_events: [
    { id: id(), created_at: ago(300), sort_year: 1964, when_label: '1964', title_en: 'First bus to Taliparamba', body_en: 'The first bus service reached Edakkom.', published: true },
  ],
  people: [
    { id: id(), created_at: ago(400), name: 'Sample person', role_en: 'Teacher', consent_confirmed: true, published: false },
  ],
};

/** The public view: approved entries with their votes. */
const view = () => db.contest_entries.filter((r) => r.status === 'approved').map((r) => ({ id: r.id, votes: r.votes }));

class Query implements PromiseLike<{ data: unknown; error: null }> {
  private filters: [string, unknown][] = [];
  private sort?: [string, boolean];
  private one = false;
  private op: 'select' | 'update' | 'insert' | 'delete' = 'select';
  private body?: Row;
  constructor(private table: string) {}
  select() { return this; }
  update(b: Row) { this.op = 'update'; this.body = b; return this; }
  insert(b: Row) { this.op = 'insert'; this.body = b; return this; }
  delete() { this.op = 'delete'; return this; }
  eq(k: string, v: unknown) { this.filters.push([k, v]); return this; }
  order(k: string, o?: { ascending?: boolean }) { this.sort = [k, o?.ascending ?? true]; return this; }
  maybeSingle() { this.one = true; return this; }

  private run() {
    if (this.table === 'contest_entries_public') return view();
    const rows = (db[this.table] ??= []);
    const hit = (r: Row) => this.filters.every(([k, v]) => r[k] === v);
    if (this.op === 'insert') rows.unshift({ id: id(), created_at: new Date().toISOString(), ...this.body });
    if (this.op === 'update') rows.filter(hit).forEach((r) => Object.assign(r, this.body));
    if (this.op === 'delete') db[this.table] = rows.filter((r) => !hit(r));
    if (this.op !== 'select') return null;
    let out = rows.filter(hit).map((r) => ({ ...r }));
    if (this.sort) {
      const [k, asc] = this.sort;
      out = out.sort((a, b) => (String(a[k]) < String(b[k]) ? -1 : String(a[k]) > String(b[k]) ? 1 : 0) * (asc ? 1 : -1));
    }
    return this.one ? (out[0] ?? null) : out;
  }

  then<A = { data: unknown; error: null }, B = never>(
    ok?: ((v: { data: unknown; error: null }) => A | PromiseLike<A>) | null,
    fail?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve().then(() => ({ data: this.run(), error: null })).then(ok, fail);
  }
}

export const sampleClient = {
  from: (t: string) => new Query(t),
  storage: {
    from: () => ({
      upload: async (path: string, file: Blob) => {
        sampleFiles.set(path, URL.createObjectURL(file));
        return { data: { path }, error: null };
      },
    }),
  },
} as unknown as SupabaseClient;
