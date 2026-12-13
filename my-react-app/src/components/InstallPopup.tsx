import { useEffect, useState } from 'react';
import { useLang } from '../lib/i18n';
import { useInstall } from '../lib/install';

/*
 * One-time "Get the app" popup for phones.
 *
 * Slides up from the bottom a few seconds after the page opens, only on
 * phones, only when the app can be installed (Android Chrome) or added to the
 * home screen (iPhone), and never when it is already installed. Shown once
 * per browser: closing it, or installing, stops it for good. It waits while
 * another popup (New Year welcome, login) is open.
 * ?install=1 shows it every time (for previewing).
 */

const KEY = 'edakkom-install-popup';
const DELAY = 6000;

function alreadyShown() {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
function remember() {
  try {
    window.localStorage.setItem(KEY, '1');
  } catch {
    /* private mode: it may show again, which is fine */
  }
}

export function InstallPopup() {
  const { t } = useLang();
  const { mode, install } = useInstall();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [shown, setShown] = useState(false); // at most once per page visit

  useEffect(() => {
    if (!mode || shown) return;
    const preview = new URLSearchParams(window.location.search).get('install') === '1';
    if (!preview && (alreadyShown() || !matchMedia('(max-width: 767px), (pointer: coarse) and (max-width: 1024px)').matches)) return;

    let timer = 0;
    const tryOpen = () => {
      // Another popup is up: try again a little later.
      if (document.querySelector('[aria-modal="true"]')) {
        timer = window.setTimeout(tryOpen, 3000);
        return;
      }
      setOpen(true);
      setShown(true);
      if (!preview) remember();
    };
    timer = window.setTimeout(tryOpen, preview ? 800 : DELAY);
    return () => window.clearTimeout(timer);
  }, [mode, shown]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  function close() {
    setClosing(true);
    window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 300);
  }

  if (!open || !mode) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="install-title">
      <div onClick={close} className={`absolute inset-0 bg-coal/50 transition-opacity duration-300 ${closing ? 'opacity-0' : 'opacity-100'}`} />
      <div
        className={`relative m-3 w-full max-w-md rounded-[var(--radius-card)] bg-bone p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${
          closing ? 'translate-y-[120%]' : 'install-sheet-in'
        }`}
      >
        <div className="flex items-center gap-4">
          <img src="/icons/icon-192.png" alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl" />
          <div>
            <h2 id="install-title" className="headline text-xl leading-tight">
              {t({ en: 'Get the Edakkom app', ml: 'എടക്കോം ആപ്പ് നേടൂ' })}
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              {t({ en: 'Free · opens in one tap from your home screen', ml: 'സൗജന്യം · ഹോം സ്ക്രീനിൽ നിന്ന് ഒറ്റ ടാപ്പിൽ' })}
            </p>
          </div>
        </div>

        {mode === 'ios' ? (
          <ol className="mt-5 space-y-2 text-sm leading-relaxed text-ink-soft">
            <li>1. {t({ en: 'Tap the Share button (□↑) at the bottom of Safari.', ml: 'Safari-യുടെ താഴെയുള്ള Share ബട്ടൺ (□↑) അമർത്തൂ.' })}</li>
            <li>2. {t({ en: 'Choose “Add to Home Screen”.', ml: '“Add to Home Screen” തിരഞ്ഞെടുക്കൂ.' })}</li>
          </ol>
        ) : (
          <p className="mt-5 text-sm leading-relaxed text-ink-soft">
            {t({
              en: 'History, old photos and the town directory — faster, full screen, and even offline.',
              ml: 'ചരിത്രം, പഴയ ഫോട്ടോകൾ, ഡയറക്ടറി — വേഗത്തിൽ, ഫുൾ സ്ക്രീനിൽ, ഓഫ്‌ലൈനിലും.',
            })}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button type="button" onClick={close} className="flex-1 rounded-full border border-ink/20 px-4 py-3 text-sm font-medium hover:bg-ink/5">
            {mode === 'ios' ? t({ en: 'Got it', ml: 'ശരി' }) : t({ en: 'Not now', ml: 'പിന്നീട്' })}
          </button>
          {mode === 'prompt' && (
            <button
              type="button"
              onClick={async () => {
                await install();
                close();
              }}
              className="flex-1 rounded-full bg-coal px-4 py-3 text-sm font-medium text-ivory hover:bg-coal-3"
            >
              {t({ en: 'Install', ml: 'ഇൻസ്റ്റാൾ' })}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
