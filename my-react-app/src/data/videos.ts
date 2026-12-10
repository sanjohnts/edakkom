import type { L } from '../lib/i18n';

/**
 * Instagram reels shown on the homepage. Files live in public/videos/:
 * 720×1280 H.264 MP4 (~2 Mbps, AAC audio) and a 540×960 WebP poster.
 * To add a reel, re-encode it to that size, drop both files there and add
 * an entry here.
 */
export type Reel = { id: string; src: string; poster?: string; title: L; caption: L };

/** A published row of the video_items table (videos approved in /admin). */
export type VideoRow = {
  id: string;
  storage_path: string;
  poster_path: string | null;
  title_en: string;
  title_ml: string | null;
  caption_en: string | null;
  caption_ml: string | null;
  credit: string | null;
};

export const REELS: Reel[] = [
  {
    id: 'edakkom-reel',
    src: '/videos/edakkom-reel.mp4',
    poster: '/videos/edakkom-reel-poster.webp',
    title: { en: 'Our town, our story', ml: 'നമ്മുടെ നാട്, നമ്മുടെ കഥ' },
    caption: { en: 'Edakkom from above · 15 sec', ml: 'ആകാശത്തു നിന്ന് എടക്കോം · 15 സെ.' },
  },
  {
    id: 'kannur-trip-reel',
    src: '/videos/kannur-trip-reel.mp4',
    poster: '/videos/kannur-trip-reel-poster.webp',
    title: { en: 'A day trip from Edakkom', ml: 'എടക്കോമിൽ നിന്ന് ഒരു ദിവസത്തെ യാത്ര' },
    caption: { en: '9 places in Kannur · 26 sec', ml: 'കണ്ണൂരിലെ 9 സ്ഥലങ്ങൾ · 26 സെ.' },
  },
];
