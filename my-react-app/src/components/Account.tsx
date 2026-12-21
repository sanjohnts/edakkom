import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GoogleLogin as GoogleBtn } from '@react-oauth/google';
import { useLang, type L } from '../lib/i18n';
import { apiFetch, AUTH_EVENT, clearToken, getToken, GOOGLE_CLIENT_ID, isBackendConnected, signInWithGoogleCredential, type AuthUser } from '../lib/api';

/** Header account button: "Sign in" for visitors, and the visitor's initial with a sign-out menu once signed in. */
export function Account({ light }: { light?: boolean }) {
  const { t } = useLang();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Know who is signed in, and follow sign-ins and sign-outs made anywhere on the page.
  useEffect(() => {
    if (!isBackendConnected) return;
    const check = () => {
      if (!getToken()) return setUser(null);
      apiFetch<{ user: AuthUser }>('/api/auth/me')
        .then((r) => setUser(r.user))
        .catch(() => setUser(null));
    };
    check();
    window.addEventListener(AUTH_EVENT, check);
    return () => window.removeEventListener(AUTH_EVENT, check);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [menu]);

  if (!isBackendConnected) return null;

  const ring = light ? 'glass text-ivory' : 'border border-ink/15 bg-white text-ink';

  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={() => setDialog(true)}
          aria-label={t({ en: 'Sign in', ml: 'സൈൻ ഇൻ' })}
          className={`focus-ring flex h-10 w-10 items-center justify-center gap-2 rounded-full text-sm font-medium sm:w-auto sm:px-4 ${ring}`}
        >
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
          <span className="hidden sm:inline">{t({ en: 'Sign in', ml: 'സൈൻ ഇൻ' })}</span>
        </button>
        {dialog && <SignInDialog onClose={() => setDialog(false)} />}
      </>
    );
  }

  const initial = (user.name || user.email || '?')[0].toUpperCase();
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setMenu((o) => !o)}
        aria-expanded={menu}
        aria-label={user.name}
        className={`focus-ring flex size-10 items-center justify-center overflow-hidden rounded-full ${ring}`}
      >
        <span className="text-xs font-semibold">{initial}</span>
      </button>
      {menu && (
        <div className="absolute top-full right-0 mt-2 w-60 rounded-2xl border border-ink/15 bg-paper p-4 text-sm text-ink shadow-xl">
          <p className="truncate font-medium">{user.name}</p>
          <p className="truncate text-xs text-ink-soft">{user.email}</p>
          <button
            type="button"
            onClick={() => {
              setMenu(false);
              clearToken();
            }}
            className="mt-3 w-full rounded-full border border-ink/20 px-3 py-1.5 text-xs font-medium transition-colors hover:border-ink"
          >
            {t({ en: 'Sign out', ml: 'സൈൻ ഔട്ട്' })}
          </button>
        </div>
      )}
    </div>
  );
}

/** The Google sign-in box. `note` says why an account is needed here; `onSignedIn` runs once the visitor is in. */
export function SignInDialog({ onClose, onSignedIn, note }: { onClose: () => void; onSignedIn?: () => void; note?: L }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  async function signIn(credential?: string) {
    if (!credential) return;
    setBusy(true);
    setErr('');
    try {
      await signInWithGoogleCredential(credential);
      onClose();
      onSignedIn?.();
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    } finally {
      setBusy(false);
    }
  }

  const title = t({ en: 'Sign in', ml: 'സൈൻ ഇൻ' });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-paper p-6 text-ink shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="headline text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t({ en: 'Close', ml: 'അടയ്ക്കൂ' })} className="text-sm text-ink-soft hover:text-ink">✕</button>
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          {t(note ?? { en: 'Sign in with Google to enter the Christmas contest and vote.', ml: 'ക്രിസ്മസ് മത്സരത്തിൽ പങ്കെടുക്കാനും വോട്ട് ചെയ്യാനും Google ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്യൂ.' })}
        </p>
        <div className="mt-6 mb-2 flex min-h-11 justify-center">
          {GOOGLE_CLIENT_ID ? (
            <GoogleBtn
              onSuccess={(res) => void signIn(res.credential)}
              onError={() => setErr(t({ en: 'Google sign-in failed.', ml: 'Google സൈൻ ഇൻ പരാജയപ്പെട്ടു.' }))}
              shape="pill"
              size="large"
              width="280"
            />
          ) : (
            <p className="text-sm text-laterite">{t({ en: 'Sign-in is not available right now. Please try again later.', ml: 'സൈൻ ഇൻ ഇപ്പോൾ ലഭ്യമല്ല. പിന്നീട് വീണ്ടും ശ്രമിക്കൂ.' })}</p>
          )}
        </div>
        {busy && <p className="text-center text-sm text-ink-soft" role="status">{t({ en: 'Signing in…', ml: 'സൈൻ ഇൻ ചെയ്യുന്നു…' })}</p>}
        {err && <p className="text-center text-sm text-laterite" role="alert">{err}</p>}
      </div>
    </div>,
    document.body,
  );
}
