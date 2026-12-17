import type { L } from '../lib/i18n';

/**
 * Edakkom's parish and the Catholic parishes near it, from the Archdiocese of
 * Tellicherry's own parish list (archdioceseoftellicherry.org/parishes), read
 * in December 2026. Vicars are transferred every few years: check that list
 * before changing or relying on a name.
 */
export type Parish = {
  id: string;
  place: L;
  patron: L;
  forane: L;
  est: number;
  families: number;
  members: number;
  address: string;
  phone: string;
  vicar: string;
  lat: number;
  lng: number;
  /** The main church of its forane (a group of parishes). */
  main?: boolean;
};

const MARYGIRI: L = { en: 'Marygiri', ml: 'മേരിഗിരി' };
const TALIPARAMBA: L = { en: 'Taliparamba', ml: 'തളിപ്പറമ്പ്' };
const VAYATTUPARAMBA: L = { en: 'Vayattuparamba', ml: 'വായാട്ടുപറമ്പ്' };
const ST_MARY: L = { en: 'St. Mary’s Church', ml: 'സെന്റ് മേരീസ് പള്ളി' };
const ST_JOSEPH: L = { en: 'St. Joseph’s Church', ml: 'സെന്റ് ജോസഫ്സ് പള്ളി' };
const LITTLE_FLOWER: L = { en: 'Little Flower Church', ml: 'ലിറ്റിൽ ഫ്ലവർ പള്ളി' };

export const EDAKKOM_PARISH: Parish = {
  id: 'edakkom', place: { en: 'Edakkom (Christ Nagar)', ml: 'എടക്കോം (ക്രൈസ്റ്റ് നഗർ)' }, patron: { en: 'Infant Jesus Church', ml: 'ഉണ്ണീശോ പള്ളി' }, forane: MARYGIRI,
  est: 1962, families: 389, members: 2080, address: 'Edakkom P.O., Kannur 670581', phone: '0460 2270253', vicar: 'Fr. Thomas Chittilappally', lat: 12.1454935, lng: 75.4025421,
};

/** Every parish of the archdiocese within 8 km of Edakkom church. */
const NEARBY: Parish[] = [
  { id: 'vimalassery', place: { en: 'Vimalassery', ml: 'വിമലശ്ശേരി' }, patron: ST_MARY, forane: MARYGIRI, est: 1962, families: 206, members: 992, address: 'Eruvatty P.O. 670581', phone: '0460 2238618', vicar: 'Fr. Mathew Paravarakath', lat: 12.16340459, lng: 75.42212579 },
  { id: 'perumpadavu', place: { en: 'Perumpadavu', ml: 'പെരുമ്പടവ്' }, patron: ST_JOSEPH, forane: MARYGIRI, est: 1955, families: 600, members: 2857, address: 'Karippal P.O. 670581', phone: '0460 2280133', vicar: 'Fr. George Thykunnumpuram', lat: 12.16960531, lng: 75.39127434 },
  { id: 'ammamkulam', place: { en: 'Ammamkulam', ml: 'അമ്മംകുളം' }, patron: { en: 'St. Antony’s Church', ml: 'സെന്റ് ആന്റണീസ് പള്ളി' }, forane: TALIPARAMBA, est: 1996, families: 115, members: 452, address: 'Padapengad P.O., Chapparappadava 670581', phone: '0460 2270005', vicar: 'Fr. Mathew Anakuthiyil', lat: 12.13087734, lng: 75.43190937 },
  { id: 'thadikkadavu', place: { en: 'Thadikkadavu', ml: 'തടിക്കടവ്' }, patron: { en: 'St. George’s Church', ml: 'സെന്റ് ജോർജ് പള്ളി' }, forane: VAYATTUPARAMBA, est: 1960, families: 268, members: 1070, address: 'Thadikkadavu P.O. 670581', phone: '0460 2238177', vicar: 'Fr. Johnson Puliyurumbil', lat: 12.16918413, lng: 75.42495105 },
  { id: 'karunapuram', place: { en: 'Karunapuram', ml: 'കരുണാപുരം' }, patron: { en: 'St. Jude’s Church', ml: 'സെന്റ് ജൂഡ്സ് പള്ളി' }, forane: VAYATTUPARAMBA, est: 1981, families: 365, members: 1712, address: 'Thadikkadavu P.O. 670581', phone: '0460 2270355', vicar: 'Fr. Sebastian Puthuppallil', lat: 12.14646524, lng: 75.44352561 },
  { id: 'pachani', place: { en: 'Pachani', ml: 'പാച്ചാണി' }, patron: ST_MARY, forane: MARYGIRI, est: 2004, families: 173, members: 692, address: 'Thimiri P.O. 670581', phone: '0460 2280222', vicar: 'Fr. Mathew Kochuparambil CM', lat: 12.18414128, lng: 75.38107409 },
  { id: 'balesugiri', place: { en: 'Balesugiri', ml: 'ബാലേശുഗിരി' }, patron: { en: 'Infant Jesus Church', ml: 'ഉണ്ണീശോ പള്ളി' }, forane: TALIPARAMBA, est: 1970, families: 171, members: 700, address: 'Padapengad P.O. 670581', phone: '9400062723', vicar: 'Fr. Thomas Attengattil', lat: 12.10506542, lng: 75.4262495 },
  { id: 'marygiri', main: true, place: MARYGIRI, patron: LITTLE_FLOWER, forane: MARYGIRI, est: 1958, families: 850, members: 3500, address: 'Therthally P.O. 670571', phone: '0460 2285263', vicar: 'Fr. Mathew Valavanal', lat: 12.20066756, lng: 75.40904323 },
  { id: 'vilakkannur', place: { en: 'Vilakkannur', ml: 'വിളക്കന്നൂർ' }, patron: { en: 'Christ the King Church', ml: 'ക്രിസ്തുരാജ പള്ളി' }, forane: { en: 'Chempanthotty', ml: 'ചെമ്പന്തൊട്ടി' }, est: 1960, families: 600, members: 3000, address: 'Naduvil P.O. 670582', phone: '9400062892', vicar: 'Fr. Thomas Keezharathil', lat: 12.12695239, lng: 75.45796595 },
  { id: 'kariapally', place: { en: 'Kariapally', ml: 'കരിയാപ്പള്ളി' }, patron: ST_MARY, forane: MARYGIRI, est: 1981, families: 170, members: 680, address: 'Vellora P.O. 670306', phone: '9400062764', vicar: 'Fr. Sebastian Ambattu', lat: 12.18700879, lng: 75.35752119 },
  { id: 'vayattuparamba', main: true, place: VAYATTUPARAMBA, patron: ST_JOSEPH, forane: VAYATTUPARAMBA, est: 1928, families: 779, members: 3116, address: 'Vayattuparamba P.O. 670582', phone: '0460 2245274', vicar: 'Fr. Thomas Thengumpallil', lat: 12.15342037, lng: 75.46467505 },
  { id: 'karuvanchal', place: { en: 'Karuvanchal', ml: 'കരുവഞ്ചാൽ' }, patron: LITTLE_FLOWER, forane: VAYATTUPARAMBA, est: 1981, families: 578, members: 2972, address: 'Karuvanchal P.O. 670571', phone: '0460 2245192', vicar: 'Fr. Joseph Enacheril', lat: 12.16799479, lng: 75.46298476 },
  { id: 'nellippara', place: { en: 'Nellippara', ml: 'നെല്ലിപ്പാറ' }, patron: { en: 'Holy Family Church', ml: 'തിരുക്കുടുംബ പള്ളി' }, forane: { en: 'Alakode', ml: 'ആലക്കോട്' }, est: 1976, families: 440, members: 2100, address: 'Nellippara P.O. 670571', phone: '0460 2255182', vicar: 'Fr. Sebastian Muttathupara', lat: 12.19282814, lng: 75.44731955 },
  { id: 'rayarome', place: { en: 'Rayarome', ml: 'രയറോം' }, patron: { en: 'St. Sebastian’s Church', ml: 'സെന്റ് സെബാസ്റ്റ്യൻസ് പള്ളി' }, forane: MARYGIRI, est: 1969, families: 460, members: 1920, address: 'Rayarome P.O. 670571', phone: '0460 2285157', vicar: 'Fr. Antony Thekkemuriyil', lat: 12.20871073, lng: 75.43539588 },
];

/** Straight-line distance from Edakkom church in km (the road is longer). */
function kmFromEdakkom(p: Parish) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((p.lat - EDAKKOM_PARISH.lat) * rad) / 2) ** 2 +
    Math.cos(p.lat * rad) * Math.cos(EDAKKOM_PARISH.lat * rad) * Math.sin(((p.lng - EDAKKOM_PARISH.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

export const NEARBY_PARISHES = NEARBY.map((p) => ({ ...p, km: kmFromEdakkom(p) })).sort((a, b) => a.km - b.km);

export const parishMap = (p: Parish) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
export const PARISH_LIST_URL = 'https://archdioceseoftellicherry.org/parishes';
