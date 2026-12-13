import { useState } from 'react';
import { useLang } from '../lib/i18n';
import { useInstall } from '../lib/install';

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 shrink-0">
      <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
    </svg>
  );
}

/**
 * "Install the app" button. Shows only when this browser can install the site
 * (Chrome, Edge, Android) or on iPhone/iPad, where it explains Add to Home Screen.
 */
export function InstallApp({ className = '' }: { className?: string }) {
  const { t } = useLang();
  const { mode, install } = useInstall();
  const [iosHelp, setIosHelp] = useState(false);
  if (!mode) return null;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => (mode === 'prompt' ? install() : setIosHelp((v) => !v))}
        aria-expanded={mode === 'ios' ? iosHelp : undefined}
        className="inline-flex items-center gap-2.5 rounded-full border border-ink/25 px-5 py-2.5 text-[0.92rem] font-medium text-ink transition-colors hover:bg-ink/5"
      >
        <DownloadIcon />
        {t({ en: 'Install the Edakkom app', ml: 'എടക്കോം ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യൂ' })}
      </button>
      {mode === 'ios' && iosHelp && (
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-soft">
          {t({
            en: 'In Safari, tap the Share button (□↑), then “Add to Home Screen”.',
            ml: 'Safari-യിൽ Share ബട്ടൺ (□↑) അമർത്തി “Add to Home Screen” തിരഞ്ഞെടുക്കൂ.',
          })}
        </p>
      )}
    </div>
  );
}
