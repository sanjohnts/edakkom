import '@fontsource/yellowtail/latin-400.css';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useLang, type L } from '../lib/i18n';
import { useSeo } from '../lib/seo';
import { apiFetch, AUTH_EVENT, isBackendConnected, MAX_UPLOAD_MB, publicVideoUrl, setToken, sizedPhoto, type AuthUser } from '../lib/api';
import { CONTACT } from '../data/site';
import { CONTEST, CONTEST_CATEGORIES, PRIZES, categoryLabel, type ContestCategory } from '../data/contest';
import {
  DEFAULT_SETTINGS, castVote, checkFiles, loadMyVotes, loadMyWaiting, loadPublicEntries, loadSettings, loadVoter, peoplesChoice, removeVote,
  signOutVoter, submitEntry,
  type ContestSettings, type MyVotes, type PublicEntry, type Voter,
} from '../lib/contest';
import { SignInDialog } from '../components/Account';
import { Container, Pill } from '../components/ui';
import { ContestArt, GiftBox } from '../components/ContestArt';

const RED = '#b3141e';
const GOLD = '#e2a93a';

/** "13 days 4 hrs" until a moment, or null once it has passed. */
function timeLeft(until: string, now: number, t: (x: L) => string) {
  const ms = new Date(until).getTime() - now;
  if (ms <= 0) return null;
  const days = Math.floor(ms / 864e5);
  const hrs = Math.floor((ms % 864e5) / 36e5);
  return days > 0
    ? t({ en: `${days} days ${hrs} hrs`, ml: `${days} ദിവസം ${hrs} മണിക്കൂർ` })
    : t({ en: `${hrs} hrs ${Math.floor((ms % 36e5) / 6e4)} min`, ml: `${hrs} മണിക്കൂർ ${Math.floor((ms % 36e5) / 6e4)} മിനിറ്റ്` });
}

function GiftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3.5" y="9" width="17" height="11.5" rx="1.5" />
      <path d="M2.5 9h19M12 9v11.5M12 9C10 5 6.5 5 7 7.5 7.4 9 12 9 12 9zM12 9c2-4 5.5-4 5-1.5C16.6 9 12 9 12 9z" />
    </svg>
  );
}

export default function ChristmasContest() {
  useSeo('/christmas-contest');
  const { t } = useLang();
  const { hash } = useLocation();
  const [settings, setSettings] = useState<ContestSettings>(DEFAULT_SETTINGS);
  const [entries, setEntries] = useState<PublicEntry[]>([]);
  const [waiting, setWaiting] = useState<PublicEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [myVotes, setMyVotes] = useState<MyVotes>({});
  const [voter, setVoter] = useState<Voter | null>(null);
  const [now, setNow] = useState<number | null>(null); // set in the browser only, so the prerendered HTML never holds a stale countdown

  const refresh = useCallback(async () => {
    try {
      const [s, e, v, who, mine] = await Promise.all([loadSettings(), loadPublicEntries(), loadMyVotes(), loadVoter(), loadMyWaiting()]);
      setSettings(s);
      setEntries(e);
      setWaiting(mine.filter((m) => !e.some((x) => x.id === m.id)));
      setMyVotes(v);
      setVoter(who);
    } catch {
      /* keep what we have */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    void refresh();
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    // Signing in or out from the header updates the votes shown here.
    const onAuth = () => void refresh();
    window.addEventListener(AUTH_EVENT, onAuth);
    return () => {
      clearInterval(id);
      window.removeEventListener(AUTH_EVENT, onAuth);
    };
  }, [refresh]);

  // Links such as /christmas-contest#enter land on that section.
  useEffect(() => {
    if (!hash || hash.includes('access_token')) return;
    const el = document.getElementById(hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }, [hash]);

  const entriesOpen = now === null || new Date(settings.entries_close).getTime() > now;
  const votingOpen = now === null || new Date(settings.votes_close).getTime() > now;
  const left = now === null ? null : timeLeft(settings.entries_close, now, t);

  return (
    <>
      {/* ——— Hero ——— */}
      <section className="p-3 sm:p-4">
        <div className="xmas-red relative overflow-hidden rounded-[var(--radius-card)] text-white">
          <Container className="grid items-center gap-10 pt-32 pb-14 lg:grid-cols-[1.05fr_1fr] lg:pb-20">
            <div>
              <p aria-hidden className="xmas-script text-[clamp(3.4rem,8vw,5.6rem)] leading-none" style={{ color: GOLD }}>Christmas</p>
              <h1 className="headline mt-2 max-w-xl text-[clamp(2.2rem,5vw,3.8rem)] text-white">
                {t({ en: 'Best Christmas tree and best pulkoodu', ml: 'മികച്ച ക്രിസ്മസ് ട്രീയും മികച്ച പുൽക്കൂടും' })}
              </h1>
              <p className="mt-5 max-w-lg text-[1.05rem] leading-relaxed text-white/90">
                {t({
                  en: 'Decorate your tree or build your crib, send us the photos and win a gift. Open to every home, shop, church and club in Edakkom.',
                  ml: 'ക്രിസ്മസ് ട്രീ ഒരുക്കൂ, പുൽക്കൂട് ഒരുക്കൂ, ചിത്രങ്ങൾ അയക്കൂ, സമ്മാനം നേടൂ. എടക്കോമിലെ എല്ലാ വീടുകൾക്കും കടകൾക്കും പള്ളികൾക്കും ക്ലബ്ബുകൾക്കും പങ്കെടുക്കാം.',
                })}
              </p>
              <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/80">
                <div>
                  <dt>{t({ en: 'Entries close', ml: 'എൻട്രികൾ അവസാനിക്കുന്നത്' })}</dt>
                  <dd className="headline mt-1 text-2xl text-white">{t(CONTEST.closeLabel)}</dd>
                </div>
                <div>
                  <dt>{t({ en: 'Results', ml: 'ഫലം' })}</dt>
                  <dd className="headline mt-1 text-2xl text-white">{t(CONTEST.resultsDay)}</dd>
                </div>
                {now !== null && (
                  <div>
                    <dt>{t({ en: 'Time left', ml: 'ബാക്കി സമയം' })}</dt>
                    <dd className="headline mt-1 text-2xl text-white">{left ?? t({ en: 'Entries closed', ml: 'എൻട്രികൾ അവസാനിച്ചു' })}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {entriesOpen && (
                  <a href="#enter" className="relative inline-flex items-center gap-2.5 rounded-full bg-white px-5 py-3 text-[0.95rem] font-medium shadow-[0_12px_30px_-12px_rgb(60_0_0/0.7)] transition-colors hover:bg-[#fff3cf]" style={{ color: RED }}>
                    {t({ en: 'Share Christmas photos', ml: 'ക്രിസ്മസ് ചിത്രങ്ങൾ അയക്കൂ' })}
                    <GiftIcon />
                    <span aria-hidden className="absolute right-7 -bottom-1.5 size-4 rotate-45 rounded-[3px] bg-inherit" />
                  </a>
                )}
                <a href="#entries" className="inline-flex items-center rounded-full border border-white/45 px-5 py-3 text-[0.95rem] font-medium text-white transition-colors hover:bg-white/10">
                  {t({ en: 'See entries and vote', ml: 'എൻട്രികൾ കാണൂ, വോട്ട് ചെയ്യൂ' })}
                </a>
              </div>
            </div>
            <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-4 pb-6 lg:max-w-none">
              {(['tree', 'crib'] as const).map((k, i) => (
                <figure key={k} className={`rounded-md bg-[#fffdf4] p-2.5 pb-3 text-[#3a2a1a] shadow-[0_14px_30px_-14px_rgb(40_0_0/0.8)] ${i ? 'translate-y-5 rotate-3' : '-rotate-3'}`}>
                  <ContestArt kind={k} seed={k === 'tree' ? 3 : 1} className="aspect-[4/5] overflow-hidden rounded-sm" />
                  <figcaption className="headline mt-2 text-center text-lg">{t(categoryLabel(k))}</figcaption>
                </figure>
              ))}
            </div>
          </Container>
        </div>
      </section>

      {settings.results_published && <Winners entries={entries} />}

      {/* ——— Prizes ——— */}
      <section className="py-14 sm:py-20">
        <Container className="grid gap-5 md:grid-cols-2">
          {CONTEST_CATEGORIES.map((c) => (
            <div key={c.id} className="rounded-[var(--radius-card)] bg-paper p-6 sm:p-8">
              <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                  <h2 className="headline text-3xl">{t(c.label)}</h2>
                  <p className="mt-1 text-ink-soft">{t({ en: 'A surprise gift for every winner', ml: 'ഓരോ വിജയിക്കും ഒരു സർപ്രൈസ് സമ്മാനം' })}</p>
                </div>
                <div className="flex shrink-0 items-end" aria-hidden>
                  <GiftBox colour="green" className="-mr-3 size-14" />
                  <GiftBox colour="red" className="relative size-20" />
                  <GiftBox colour="blue" className="-ml-3 size-12" />
                </div>
              </div>
              <ul className="mt-5">
                {PRIZES[c.id].map((p) => (
                  <li key={p.title.en} className="flex items-center gap-4 border-t border-ink/10 py-3">
                    <GiftBox colour={p.colour} className="size-11 shrink-0" />
                    <span className="flex-1">{t(p.title)}</span>
                    {p.gift && <span className="font-medium whitespace-nowrap" style={{ color: RED }}>{t(p.gift)}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Container>
      </section>

      <Entries entries={entries} waiting={waiting} loaded={loaded} myVotes={myVotes} voter={voter} votingOpen={votingOpen} onChange={refresh} />

      <EnterForm open={entriesOpen} loaded={loaded} voter={voter} onSent={refresh} />

      {/* ——— How to enter and rules ——— */}
      <section className="pb-24">
        <Container className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="headline text-3xl">{t({ en: 'How to enter', ml: 'എങ്ങനെ പങ്കെടുക്കാം' })}</h2>
            <ol className="mt-5 list-decimal space-y-2 pl-5 leading-relaxed text-ink-soft">
              {[
                { en: 'Sign in, or create an account.', ml: 'സൈൻ ഇൻ ചെയ്യൂ, അല്ലെങ്കിൽ പുതിയ അക്കൗണ്ട് തുടങ്ങൂ.' },
                { en: 'Choose a category: Christmas tree or pulkoodu.', ml: 'വിഭാഗം തിരഞ്ഞെടുക്കൂ: ക്രിസ്മസ് ട്രീ അല്ലെങ്കിൽ പുൽക്കൂട്.' },
                { en: 'Take up to 3 clear photos, in daylight and at night with the lights on. Add a short video if you like.', ml: 'പകലും രാത്രി വിളക്കുകൾ തെളിച്ചും 3 വരെ വ്യക്തമായ ഫോട്ടോകൾ എടുക്കൂ. വേണമെങ്കിൽ ഒരു ചെറിയ വീഡിയോയും.' },
                { en: 'Send them with your name, phone number and place before 24 December, 11:59 pm.', ml: 'ഡിസംബർ 24 രാത്രി 11:59-നു മുമ്പ് പേര്, ഫോൺ നമ്പർ, സ്ഥലം എന്നിവ സഹിതം അയക്കൂ.' },
                { en: 'Your entry appears on this page after a quick check, and people can start voting.', ml: 'പരിശോധനയ്ക്കു ശേഷം നിങ്ങളുടെ എൻട്രി ഈ പേജിൽ വരും; ആളുകൾക്ക് വോട്ട് ചെയ്യാം.' },
              ].map((x) => <li key={x.en}>{t(x)}</li>)}
            </ol>
          </div>
          <div>
            <h2 className="headline text-3xl">{t({ en: 'Rules', ml: 'നിബന്ധനകൾ' })}</h2>
            <ul className="mt-5 list-disc space-y-2 pl-5 leading-relaxed text-ink-soft">
              {[
                { en: 'One entry per home, shop or group in each category.', ml: 'ഓരോ വിഭാഗത്തിലും ഒരു വീടിനോ കടയ്ക്കോ സംഘത്തിനോ ഒരു എൻട്രി.' },
                { en: 'The tree or crib must be in the Edakkom area and made this year.', ml: 'ട്രീ / പുൽക്കൂട് എടക്കോം പ്രദേശത്ത് ഈ വർഷം ഒരുക്കിയതാകണം.' },
                { en: 'Only photos you took yourself.', ml: 'നിങ്ങൾ തന്നെ എടുത്ത ഫോട്ടോകൾ മാത്രം.' },
                { en: "Judges pick first and second prize; the entry with the most votes wins People's choice.", ml: 'ഒന്നും രണ്ടും സമ്മാനം വിധികർത്താക്കൾ തീരുമാനിക്കും; ഏറ്റവും കൂടുതൽ വോട്ട് കിട്ടുന്ന എൻട്രിക്ക് ജനപ്രിയ സമ്മാനം.' },
                { en: 'One vote per person in each category. Votes that look fake are removed.', ml: 'ഓരോ വിഭാഗത്തിലും ഒരാൾക്ക് ഒരു വോട്ട്. വ്യാജമെന്ന് തോന്നുന്ന വോട്ടുകൾ ഒഴിവാക്കും.' },
                { en: 'Your phone number is used only to contact winners and is never shown.', ml: 'ഫോൺ നമ്പർ വിജയികളെ ബന്ധപ്പെടാൻ മാത്രം; ഒരിക്കലും പ്രസിദ്ധീകരിക്കില്ല.' },
                { en: "The judges' decision is final.", ml: 'വിധികർത്താക്കളുടെ തീരുമാനം അന്തിമമാണ്.' },
              ].map((x) => <li key={x.en}>{t(x)}</li>)}
            </ul>
          </div>
        </Container>
      </section>
    </>
  );
}

/* ——— Winners (once results are published) ——— */
function Winners({ entries }: { entries: PublicEntry[] }) {
  const { t } = useLang();
  const cards = CONTEST_CATEGORIES.flatMap((c) =>
    ([
      [{ en: 'First prize', ml: 'ഒന്നാം സമ്മാനം' }, entries.find((e) => e.category === c.id && e.prize === 1)],
      [{ en: 'Second prize', ml: 'രണ്ടാം സമ്മാനം' }, entries.find((e) => e.category === c.id && e.prize === 2)],
      [{ en: "People's choice", ml: 'ജനപ്രിയ സമ്മാനം' }, peoplesChoice(entries, c.id)],
    ] as [L, PublicEntry | undefined][]).flatMap(([label, e]) => (e ? [{ cat: c.label, label, e }] : [])),
  );
  if (!cards.length) return null;
  return (
    <section className="px-3 pt-1 sm:px-4">
      <div className="rounded-[var(--radius-card)] bg-coal py-12 text-ivory">
        <Container>
          <h2 className="headline text-[clamp(2rem,4vw,3rem)]">{t({ en: 'The winners', ml: 'വിജയികൾ' })}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ cat, label, e }) => (
              <a key={`${e.id}${label.en}`} href={`#entry-${e.id}`} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-4 rounded-2xl bg-ivory/8 p-3 hover:bg-ivory/12">
                <img src={sizedPhoto(e.photo_paths[0], 800)} alt="" className="aspect-square w-full rounded-xl object-cover" />
                <span>
                  <span className="block text-sm font-medium" style={{ color: GOLD }}>{t(cat)} · {t(label)}</span>
                  <span className="block font-medium">{e.title}</span>
                  <span className="block text-sm text-ivory/70">{e.name} · {e.place}</span>
                </span>
              </a>
            ))}
          </div>
        </Container>
      </div>
    </section>
  );
}

/* ——— Entries and voting ——— */
function Entries({ entries, waiting, loaded, myVotes, voter, votingOpen, onChange }: { entries: PublicEntry[]; waiting: PublicEntry[]; loaded: boolean; myVotes: MyVotes; voter: Voter | null; votingOpen: boolean; onChange: () => Promise<void> }) {
  const { t } = useLang();
  const [picked, setCat] = useState<ContestCategory | null>(null);
  // Until the visitor picks a category, show the first one that has entries.
  const cat: ContestCategory = picked ?? CONTEST_CATEGORIES.find((c) => [...waiting, ...entries].some((e) => e.category === c.id))?.id ?? 'tree';
  const [open, setOpen] = useState<PublicEntry | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');
  const [pendingEntryId, setPendingEntryId] = useState<string | null>(null);
  const isWaiting = (e: PublicEntry) => waiting.some((w) => w.id === e.id);
  const list = [...waiting, ...entries].filter((e) => e.category === cat);

  function closeAuth() {
    setAuthOpen(false);
    setAuthErr('');
    setPendingEntryId(null); // a later sign-in must not cast this vote by surprise
  }

  function voteFailed(x: unknown) {
    const m = x instanceof Error ? x.message : '';
    setMsg(/closed/i.test(m) ? t({ en: 'Voting has closed.', ml: 'വോട്ടെടുപ്പ് അവസാനിച്ചു.' }) : m || t({ en: 'Your vote did not go through. Please try again.', ml: 'വോട്ട് രേഖപ്പെടുത്താനായില്ല. വീണ്ടും ശ്രമിക്കൂ.' }));
  }

  async function submitAuth(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setAuthBusy(true);
    setAuthErr('');
    try {
      const d = new FormData(ev.currentTarget);
      const email = String(d.get('email') ?? '').trim();
      const password = String(d.get('password') ?? '');
      const name = String(d.get('name') ?? '').trim();
      const res = await apiFetch<{ token: string; user: AuthUser }>(
        authMode === 'login' ? '/api/auth/login' : '/api/auth/signup',
        { method: 'POST', body: JSON.stringify(authMode === 'login' ? { email, password } : { name, email, password }) },
      );
      setToken(res.token);
      const entryId = pendingEntryId;
      closeAuth();
      // Signed in by now: a failed vote is shown on the page, not in the closed sign-in box.
      if (entryId) await castVote(entryId).catch(voteFailed);
      await onChange();
    } catch (x) {
      setAuthErr(x instanceof Error ? x.message : String(x));
    } finally {
      setAuthBusy(false);
    }
  }

  async function vote(e: PublicEntry) {
    setBusy(e.id);
    setMsg('');
    try {
      if (!voter) {
        setPendingEntryId(e.id);
        setAuthOpen(true);
        setBusy(null);
        return;
      }
      if (myVotes[e.category] === e.id) await removeVote(e.category);
      else await castVote(e.id);
      await onChange();
    } catch (x) {
      voteFailed(x);
    }
    setBusy(null);
  }

  const voteButton = (e: PublicEntry) => {
    if (isWaiting(e)) return <span className="rounded-full bg-[#e2a93a]/25 px-3 py-1.5 text-xs font-medium text-[#5c3d00]">{t({ en: 'Waiting for approval', ml: 'അനുമതി കാത്തിരിക്കുന്നു' })}</span>;
    const mine = myVotes[e.category] === e.id;
    if (!votingOpen && !mine) return null;
    return (
      <button
        type="button"
        disabled={!votingOpen || busy !== null}
        onClick={() => vote(e)}
        aria-pressed={mine}
        className={`rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${mine ? 'text-[#2a1800]' : 'border border-ink/20 hover:border-ink'}`}
        style={mine ? { background: GOLD } : undefined}
      >
        {busy === e.id ? '…' : mine ? t({ en: '★ Your vote', ml: '★ നിങ്ങളുടെ വോട്ട്' }) : t({ en: 'Vote', ml: 'വോട്ട്' })}
      </button>
    );
  };

  return (
    <section id="entries" className="scroll-mt-24 pb-16">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="headline text-[clamp(2rem,4vw,3rem)]">{t({ en: 'Entries', ml: 'എൻട്രികൾ' })}</h2>
            <p className="mt-2 text-ink-soft">
              {votingOpen
                ? t({ en: 'Sign in to vote: one vote in each category. Tap your vote again to take it back.', ml: 'വോട്ട് ചെയ്യാൻ സൈൻ ഇൻ ചെയ്യൂ: ഓരോ വിഭാഗത്തിലും ഒരു വോട്ട്. പിൻവലിക്കാൻ വീണ്ടും തൊടൂ.' })
                : t({ en: 'Voting has closed.', ml: 'വോട്ടെടുപ്പ് അവസാനിച്ചു.' })}
            </p>
            {isBackendConnected && votingOpen && (
              voter ? (
                <p className="mt-2 text-sm text-ink-soft">
                  {t({ en: 'Voting as', ml: 'വോട്ട് ചെയ്യുന്നത്' })} <span className="font-medium text-ink">{voter.name}</span>{' '}
                  <button type="button" onClick={async () => { await signOutVoter(); await onChange(); }} className="underline underline-offset-2 hover:text-ink">
                    {t({ en: 'Sign out', ml: 'സൈൻ ഔട്ട്' })}
                  </button>
                </p>
              ) : (
                <button type="button" onClick={() => setAuthOpen(true)} className="mt-3 inline-flex items-center gap-2 rounded-full border border-ink/20 bg-white px-4 py-2 text-sm font-medium hover:border-ink">
                  {t({ en: 'Sign in to vote', ml: 'വോട്ട് ചെയ്യാൻ സൈൻ ഇൻ ചെയ്യൂ' })}
                </button>
              )
            )}
            {authOpen && (
              <div role="dialog" aria-modal="true" className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4">
                <div className="w-full max-w-md rounded-3xl bg-paper p-6 text-ink shadow-2xl">
                  <div className="flex items-center justify-between">
                    <h3 className="headline text-2xl">{authMode === 'login' ? t({ en: 'Sign in to vote', ml: 'സൈൻ ഇൻ ചെയ്യൂ' }) : t({ en: 'Create account', ml: 'അക്കൗണ്ട് തുടങ്ങൂ' })}</h3>
                    <button type="button" onClick={closeAuth} aria-label={t({ en: 'Close', ml: 'അടയ്ക്കൂ' })} className="text-sm text-ink-soft hover:text-ink">✕</button>
                  </div>
                  <form onSubmit={submitAuth} className="mt-4 space-y-3">
                    {authMode === 'signup' && (
                      <input name="name" required placeholder={t({ en: 'Your name', ml: 'പേര്' })} className="w-full rounded-2xl border border-ink/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ink" />
                    )}
                    <input name="email" type="email" required placeholder="Email" className="w-full rounded-2xl border border-ink/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ink" />
                    <input name="password" type="password" minLength={6} required placeholder="Password" className="w-full rounded-2xl border border-ink/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ink" />
                    {authErr && <p className="text-sm text-laterite">{authErr}</p>}
                    <div className="flex items-center justify-between pt-2">
                      <button type="submit" disabled={authBusy} className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-bone disabled:opacity-50">
                        {authBusy ? '…' : authMode === 'login' ? t({ en: 'Sign in', ml: 'സൈൻ ഇൻ' }) : t({ en: 'Sign up', ml: 'സൈൻ അപ്പ്' })}
                      </button>
                      <button type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthErr(''); }} className="text-xs underline text-ink-soft">
                        {authMode === 'login' ? t({ en: 'New? Create account', ml: 'പുതിയ അക്കൗണ്ട്?' }) : t({ en: 'Already have an account?', ml: 'അക്കൗണ്ട് ഉണ്ടോ?' })}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2" role="group" aria-label={t({ en: 'Category', ml: 'വിഭാഗം' })}>
            {CONTEST_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                aria-pressed={cat === c.id}
                className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${cat === c.id ? 'border-ink bg-ink text-bone' : 'border-ink/20 hover:border-ink'}`}
              >
                {t(c.label)} <span className="opacity-60">{[...waiting, ...entries].filter((e) => e.category === c.id).length}</span>
              </button>
            ))}
          </div>
        </div>
        {/* Fixed, above the open entry, so it is seen wherever the vote was cast. */}
        {msg && (
          <div role="alert" className="fixed inset-x-4 bottom-6 z-[95] mx-auto flex max-w-md items-center justify-between gap-4 rounded-2xl bg-laterite p-4 text-sm text-white shadow-2xl">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} aria-label={t({ en: 'Close', ml: 'അടയ്ക്കൂ' })}>✕</button>
          </div>
        )}

        {list.length ? (
          <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4">
            {list.map((e) => (
              <article key={e.id} id={`entry-${e.id}`} className="scroll-mt-28 overflow-hidden rounded-2xl bg-paper">
                <button type="button" onClick={() => setOpen(e)} className="relative block aspect-[4/5] w-full overflow-hidden" aria-label={t({ en: `See all photos of ${e.title}`, ml: `${e.title} — എല്ലാ ഫോട്ടോകളും കാണൂ` })}>
                  <img src={sizedPhoto(e.photo_paths[0], 800)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 hover:scale-[1.03]" />
                  {(e.photo_paths.length > 1 || e.video_path) && (
                    <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2.5 py-0.5 text-xs text-white">
                      {e.photo_paths.length} {t({ en: e.photo_paths.length > 1 ? 'photos' : 'photo', ml: 'ഫോട്ടോ' })}{e.video_path ? ` · ${t({ en: 'video', ml: 'വീഡിയോ' })}` : ''}
                    </span>
                  )}
                </button>
                <div className="p-4">
                  <p className="font-medium leading-snug">{e.title}</p>
                  <p className="mt-0.5 text-sm text-ink-soft">{e.name} · {e.place}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm whitespace-nowrap text-ink-soft">{e.votes} {t({ en: e.votes === 1 ? 'vote' : 'votes', ml: 'വോട്ട്' })}</span>
                    {voteButton(e)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid items-center gap-6 rounded-[var(--radius-card)] bg-paper p-6 sm:grid-cols-[10rem_minmax(0,1fr)] sm:p-8">
            <ContestArt kind={cat} seed={cat === 'tree' ? 2 : 3} className="aspect-[4/5] w-full max-w-40 overflow-hidden rounded-xl" />
            <div>
              <p className="headline text-2xl">
                {!isBackendConnected || !loaded
                  ? t({ en: 'Entries will appear here.', ml: 'എൻട്രികൾ ഇവിടെ കാണാം.' })
                  : t({ en: 'No entries yet. Be the first.', ml: 'ഇതുവരെ എൻട്രികളില്ല. ആദ്യം നിങ്ങളാകൂ.' })}
              </p>
              <p className="mt-2 text-ink-soft">{t({ en: 'Every entry is checked before it is shown here.', ml: 'ഓരോ എൻട്രിയും പരിശോധിച്ച ശേഷമാണ് ഇവിടെ കാണിക്കുക.' })}</p>
            </div>
          </div>
        )}
      </Container>
      {open && <EntryViewer entry={open} onClose={() => setOpen(null)} vote={voteButton(entries.find((x) => x.id === open.id) ?? open)} />}
    </section>
  );
}

function EntryViewer({ entry: e, onClose, vote }: { entry: PublicEntry; onClose: () => void; vote: ReactNode }) {
  const { t } = useLang();
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => ev.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={e.title} className="fixed inset-0 z-[80] overflow-y-auto bg-coal/90 p-3 sm:p-8" onClick={onClose}>
      <div className="mx-auto max-w-3xl rounded-[var(--radius-card)] bg-bone p-4 sm:p-6" onClick={(ev) => ev.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-ink-soft">{t(categoryLabel(e.category))}</p>
            <h3 className="headline text-3xl">{e.title}</h3>
            <p className="mt-1 text-ink-soft">{e.name} · {e.place}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-ink/20 px-4 py-2 text-sm hover:border-ink">{t({ en: 'Close', ml: 'അടയ്ക്കൂ' })}</button>
        </div>
        {e.description && <p className="mt-4 leading-relaxed whitespace-pre-wrap">{e.description}</p>}
        <div className="mt-5 grid gap-3">
          {e.video_path && <video src={publicVideoUrl(e.video_path)} controls playsInline preload="metadata" className="max-h-[70vh] w-full rounded-2xl bg-black" />}
          {e.photo_paths.map((p) => <img key={p} src={sizedPhoto(p, 1600)} alt="" className="w-full rounded-2xl" />)}
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-ink-soft">{e.votes} {t({ en: e.votes === 1 ? 'vote' : 'votes', ml: 'വോട്ട്' })}</span>
          {vote}
        </div>
      </div>
    </div>
  );
}

/* ——— Entry form ——— */
function EnterForm({ open, loaded, voter, onSent }: { open: boolean; loaded: boolean; voter: Voter | null; onSent: () => Promise<void> }) {
  const { t, lang } = useLang();
  const [signIn, setSignIn] = useState<'login' | 'signup' | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [fileError, setFileError] = useState('');
  const field = 'mt-2 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-base outline-none transition-colors focus:border-ink';

  useEffect(() => {
    const urls = photos.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [photos]);

  const problems: Record<string, L> = {
    'no-photo': { en: 'Please add at least one photo.', ml: 'കുറഞ്ഞത് ഒരു ഫോട്ടോ ചേർക്കൂ.' },
    'too-many': { en: `Please choose up to ${CONTEST.maxPhotos} photos.`, ml: `${CONTEST.maxPhotos} ഫോട്ടോ വരെ തിരഞ്ഞെടുക്കൂ.` },
    'photo-size': { en: `Each photo must be a JPG or PNG under ${MAX_UPLOAD_MB.image} MB.`, ml: `ഓരോ ഫോട്ടോയും ${MAX_UPLOAD_MB.image} MB-യിൽ താഴെയുള്ള JPG / PNG ആകണം.` },
    'video-size': { en: `The video must be under ${MAX_UPLOAD_MB.video} MB. Please send a shorter clip.`, ml: `വീഡിയോ ${MAX_UPLOAD_MB.video} MB-യിൽ താഴെയാകണം. ചെറിയ ക്ലിപ്പ് അയക്കൂ.` },
  };

  async function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const d = new FormData(form);
    if (d.get('website')) return; // spam honeypot
    const problem = checkFiles(photos, video);
    if (problem) {
      setError(t(problems[problem]));
      setState('error');
      return;
    }
    setState('sending');
    setError('');
    try {
      await submitEntry(
        {
          category: d.get('category') as ContestCategory,
          title: String(d.get('title') || '').trim(),
          description: String(d.get('description') || '').trim(),
          name: String(d.get('name') || '').trim(),
          phone: String(d.get('phone') || '').trim(),
          place: String(d.get('place') || '').trim(),
          language: lang,
          photos,
          video,
        },
        (done, total) => setProgress(`${done} / ${total}`),
      );
      form.reset();
      setPhotos([]);
      setVideo(null);
      setState('done');
      void onSent();
    } catch (x) {
      const m = x instanceof Error ? x.message : String(x);
      setError(/row-level security|policy/i.test(m) ? t({ en: 'Entries have closed.', ml: 'എൻട്രികൾ അവസാനിച്ചു.' }) : m);
      setState('error');
    }
    setProgress('');
  }

  return (
    <section id="enter" className="scroll-mt-24 bg-paper py-16 sm:py-20">
      <Container className="max-w-3xl">
        <h2 className="headline text-[clamp(2rem,4vw,3rem)]">{t({ en: 'Share Christmas photos', ml: 'ക്രിസ്മസ് ചിത്രങ്ങൾ അയക്കൂ' })}</h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          {t({
            en: 'Upload photos and a video of your Christmas tree or pulkoodu to enter the contest.',
            ml: 'മത്സരത്തിൽ പങ്കെടുക്കാൻ നിങ്ങളുടെ ക്രിസ്മസ് ട്രീയുടെയോ പുൽക്കൂടിന്റെയോ ഫോട്ടോകളും വീഡിയോയും അയക്കൂ.',
          })}
        </p>

        {!open ? (
          <p className="mt-8 rounded-2xl bg-bone p-6 text-lg">{t({ en: 'Entries have closed. Thank you to everyone who took part!', ml: 'എൻട്രികൾ അവസാനിച്ചു. പങ്കെടുത്ത എല്ലാവർക്കും നന്ദി!' })}</p>
        ) : state === 'done' ? (
          <div className="mt-8 rounded-2xl bg-lime p-10 text-center">
            <p className="headline text-4xl">{t({ en: 'Thank you!', ml: 'നന്ദി!' })}</p>
            <p className="mx-auto mt-3 max-w-md">{t({ en: 'Your entry has reached us. You can see it above; everyone else will see it after a quick check.', ml: 'നിങ്ങളുടെ എൻട്രി ലഭിച്ചു. നിങ്ങൾക്ക് അത് മുകളിൽ കാണാം; പരിശോധനയ്ക്കു ശേഷം എല്ലാവർക്കും കാണാം.' })}</p>
            <Pill onClick={() => setState('idle')} tone="dark" className="mt-6">{t({ en: 'Send another entry', ml: 'മറ്റൊരു എൻട്രി അയക്കൂ' })}</Pill>
          </div>
        ) : isBackendConnected && !voter ? (
          /* Signing in comes first; the form follows once we know who is entering. */
          <div className="mt-8 rounded-2xl bg-bone p-6 sm:p-8">
            {!loaded ? (
              <p className="text-ink-soft" role="status">{t({ en: 'Loading…', ml: 'ലോഡ് ചെയ്യുന്നു…' })}</p>
            ) : (
              <>
                <h3 className="headline text-2xl">{t({ en: 'First, sign in', ml: 'ആദ്യം സൈൻ ഇൻ ചെയ്യൂ' })}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">
                  {t({ en: 'Once you are signed in, the form to send your photos opens here.', ml: 'സൈൻ ഇൻ ചെയ്താൽ ഫോട്ടോകൾ അയക്കാനുള്ള ഫോം ഇവിടെ തുറക്കും.' })}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={() => setSignIn('login')} className="rounded-full px-6 py-3 font-medium text-white transition-opacity hover:opacity-90" style={{ background: RED }}>
                    {t({ en: 'Sign in', ml: 'സൈൻ ഇൻ' })}
                  </button>
                  <button type="button" onClick={() => setSignIn('signup')} className="rounded-full border border-ink/20 px-6 py-3 font-medium transition-colors hover:border-ink">
                    {t({ en: 'New? Create account', ml: 'പുതിയ അക്കൗണ്ട് തുടങ്ങൂ' })}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            {voter && (
              <p className="mt-6 text-sm text-ink-soft">
                {t({ en: 'Signed in as', ml: 'സൈൻ ഇൻ ചെയ്തത്' })} <span className="font-medium text-ink">{voter.name}</span>{' '}
                <button type="button" disabled={state === 'sending'} onClick={() => void signOutVoter()} className="underline underline-offset-2 hover:text-ink disabled:opacity-50">
                  {t({ en: 'Sign out', ml: 'സൈൻ ഔട്ട്' })}
                </button>
              </p>
            )}
            {!isBackendConnected && (
              <div className="mt-8 rounded-2xl border border-laterite/30 bg-laterite/5 p-5 text-sm leading-relaxed">
                <p className="font-medium text-laterite">{t({ en: 'Online entry is being set up.', ml: 'ഓൺലൈൻ എൻട്രി തയ്യാറായിക്കൊണ്ടിരിക്കുന്നു.' })}</p>
                <p className="mt-1 text-ink-soft">
                  {CONTACT.whatsapp || CONTACT.email
                    ? t({ en: 'Until then, please send your photos directly:', ml: 'അതുവരെ ഫോട്ടോകൾ നേരിട്ട് അയക്കൂ:' })
                    : t({ en: 'Please check back soon.', ml: 'ഉടൻ വീണ്ടും സന്ദർശിക്കൂ.' })}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {CONTACT.whatsapp && <Pill href={`https://wa.me/${CONTACT.whatsapp}`} tone="dark">WhatsApp</Pill>}
                  {CONTACT.email && <Pill href={`mailto:${CONTACT.email}`} tone="dark">{CONTACT.email}</Pill>}
                </div>
              </div>
            )}
            <form onSubmit={onSubmit} className="mt-8 space-y-6">
              <fieldset>
                <legend className="label text-ink-faint">{t({ en: 'Category', ml: 'വിഭാഗം' })} *</legend>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {CONTEST_CATEGORIES.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-ink/10 bg-bone p-4 has-[:checked]:border-[#b3141e]">
                      <input type="radio" name="category" value={c.id} required className="size-5 accent-[#b3141e]" />
                      <span className="font-medium">{t(c.label)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className="label text-ink-faint">{t({ en: `Photos, up to ${CONTEST.maxPhotos} (JPG/PNG, ${MAX_UPLOAD_MB.image} MB each)`, ml: `ഫോട്ടോകൾ, ${CONTEST.maxPhotos} വരെ (JPG/PNG, ഓരോന്നും ${MAX_UPLOAD_MB.image} MB വരെ)` })} *</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(ev) => {
                    const picked = [...(ev.target.files ?? [])];
                    setFileError('');
                    setError('');
                    if (picked.length > CONTEST.maxPhotos) {
                      ev.target.value = '';
                      setPhotos([]);
                      setFileError(t(problems['too-many']));
                      return;
                    }
                    const bad = picked.length > 0 ? checkFiles(picked, null) : null;
                    if (bad) {
                      ev.target.value = '';
                      setPhotos([]);
                      setFileError(t(problems[bad]));
                      return;
                    }
                    setPhotos(picked);
                  }}
                  className={`${field} file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-bone`}
                />
              </label>
              {fileError && <p className="rounded-2xl bg-laterite/10 px-4 py-2.5 text-sm text-laterite">{fileError}</p>}
              {previews.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-ink-soft">{previews.length} / {CONTEST.maxPhotos} {t({ en: 'photos selected', ml: 'ഫോട്ടോകൾ തിരഞ്ഞെടുത്തു' })}</p>
                  <div className="flex flex-wrap gap-3">
                    {previews.map((u) => <img key={u} src={u} alt="" className="size-24 rounded-xl object-cover" />)}
                  </div>
                </div>
              )}

              <label className="block">
                <span className="label text-ink-faint">{t({ en: `A short video, optional (MP4/MOV, up to ${MAX_UPLOAD_MB.video} MB)`, ml: `ചെറിയ വീഡിയോ, നിർബന്ധമില്ല (MP4/MOV, ${MAX_UPLOAD_MB.video} MB വരെ)` })}</span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(ev) => {
                    const f = ev.target.files?.[0] ?? null;
                    setFileError('');
                    setError('');
                    if (f && (!f.type.startsWith('video/') || f.size > MAX_UPLOAD_MB.video * 1024 * 1024)) {
                      ev.target.value = '';
                      setVideo(null);
                      setFileError(t(problems['video-size']));
                      return;
                    }
                    setVideo(f);
                  }}
                  className={`${field} file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-bone`}
                />
              </label>

              <label className="block">
                <span className="label text-ink-faint">{t({ en: 'Name for your entry', ml: 'എൻട്രിയുടെ പേര്' })} *</span>
                <input name="title" required maxLength={120} className={field} placeholder={t({ en: 'e.g. Star of Bethlehem crib', ml: 'ഉദാ: ബേത്ലഹേം നക്ഷത്രം പുൽക്കൂട്' })} />
              </label>
              <label className="block">
                <span className="label text-ink-faint">{t({ en: 'About your tree or crib', ml: 'നിങ്ങളുടെ ട്രീ / പുൽക്കൂടിനെക്കുറിച്ച്' })}</span>
                <textarea name="description" rows={4} maxLength={2000} className={field} placeholder={t({ en: 'What you used, how long it took, who helped.', ml: 'എന്തൊക്കെ ഉപയോഗിച്ചു, എത്ര സമയമെടുത്തു, ആരൊക്കെ സഹായിച്ചു.' })} />
              </label>
              <div className="grid gap-6 sm:grid-cols-2">
                <label className="block">
                  <span className="label text-ink-faint">{t({ en: 'Your name or group', ml: 'നിങ്ങളുടെ / സംഘത്തിന്റെ പേര്' })} *</span>
                  <input name="name" required maxLength={120} autoComplete="name" defaultValue={voter?.name} className={field} />
                </label>
                <label className="block">
                  <span className="label text-ink-faint">{t({ en: 'Phone (private)', ml: 'ഫോൺ (സ്വകാര്യം)' })} *</span>
                  <input name="phone" type="tel" required minLength={6} maxLength={40} autoComplete="tel" className={field} />
                </label>
              </div>
              <label className="block">
                <span className="label text-ink-faint">{t({ en: 'Place in Edakkom', ml: 'എടക്കോമിലെ സ്ഥലം' })} *</span>
                <input name="place" required maxLength={120} className={field} placeholder={t({ en: 'e.g. Kanaramvayal', ml: 'ഉദാ: കണാരംവയൽ' })} />
              </label>

              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

              <div className="space-y-3 rounded-2xl bg-bone p-5 text-sm">
                <label className="flex gap-3">
                  <input type="checkbox" required className="mt-1 size-4 shrink-0 accent-ink" />
                  <span>{t({ en: 'I made this tree or crib (or my family or group did), and I took these photos. *', ml: 'ഈ ട്രീ / പുൽക്കൂട് ഞാനോ എന്റെ കുടുംബമോ സംഘമോ ഒരുക്കിയതാണ്; ഫോട്ടോകൾ ഞാൻ എടുത്തതാണ്. *' })}</span>
                </label>
                <label className="flex gap-3">
                  <input type="checkbox" required className="mt-1 size-4 shrink-0 accent-ink" />
                  <span>{t({ en: 'I agree that my photos, video and name can be shown on edakkom.com. *', ml: 'എന്റെ ഫോട്ടോകളും വീഡിയോയും പേരും edakkom.com-ൽ കാണിക്കാൻ ഞാൻ സമ്മതിക്കുന്നു. *' })}</span>
                </label>
              </div>

              {state === 'error' && <p className="rounded-2xl bg-laterite/10 p-4 text-sm text-laterite" role="alert">{error || t({ en: 'Something went wrong. Please try again.', ml: 'എന്തോ പിശക് സംഭവിച്ചു. വീണ്ടും ശ്രമിക്കൂ.' })}</p>}

              <button
                type="submit"
                disabled={!isBackendConnected || state === 'sending'}
                className="flex w-full items-center justify-between rounded-full px-6 py-4 font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                style={{ background: RED }}
              >
                {state === 'sending'
                  ? t({ en: `Uploading ${progress}… please keep this page open`, ml: `അപ്‌ലോഡ് ചെയ്യുന്നു ${progress}… ഈ പേജ് അടയ്ക്കരുത്` })
                  : t({ en: 'Send my entry', ml: 'എൻട്രി അയക്കൂ' })}
                <GiftIcon />
              </button>
            </form>
          </>
        )}
        {signIn && (
          <SignInDialog
            initialMode={signIn}
            note={{ en: 'Sign in to send your photos to the Christmas contest.', ml: 'ക്രിസ്മസ് മത്സരത്തിന് ഫോട്ടോകൾ അയക്കാൻ സൈൻ ഇൻ ചെയ്യൂ.' }}
            onClose={() => setSignIn(null)}
          />
        )}
      </Container>
    </section>
  );
}
