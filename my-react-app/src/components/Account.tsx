import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { GoogleLogin as GoogleBtn } from '@react-oauth/google';
import { useLang } from '../lib/i18n';
import { apiFetch, AUTH_EVENT, clearToken, getToken, GOOGLE_CLIENT_ID, isBackendConnected, setToken, signInWithGoogleCredential, type AuthUser } from '../lib/api';

const field = 'w-full rounded-2xl border border-ink/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ink';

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

function SignInDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const d = new FormData(ev.currentTarget);
      const email = String(d.get('email') ?? '').trim();
      const password = String(d.get('password') ?? '');
      const name = String(d.get('name') ?? '').trim();
      const res = await apiFetch<{ token: string; user: AuthUser }>(mode === 'login' ? '/api/auth/login' : '/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(mode === 'login' ? { email, password } : { name, email, password }),
      });
      setToken(res.token);
      onClose();
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'login' ? t({ en: 'Sign in', ml: 'സൈൻ ഇൻ' }) : t({ en: 'Create account', ml: 'അക്കൗണ്ട് തുടങ്ങൂ' });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-paper p-6 text-ink shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="headline text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t({ en: 'Close', ml: 'അടയ്ക്കൂ' })} className="text-sm text-ink-soft hover:text-ink">✕</button>
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          {t({ en: 'An account lets you vote in the Christmas contest.', ml: 'ക്രിസ്മസ് മത്സരത്തിൽ വോട്ട് ചെയ്യാൻ ഒരു അക്കൗണ്ട് വേണം.' })}
        </p>
        {GOOGLE_CLIENT_ID && (
          <div className="mt-4">
            <div className="flex justify-center">
              <GoogleBtn
                onSuccess={async (res) => {
                  if (!res.credential) return;
                  setBusy(true);
                  setErr('');
                  try {
                    await signInWithGoogleCredential(res.credential);
                    onClose();
                  } catch (x) {
                    setErr(x instanceof Error ? x.message : String(x));
                  } finally {
                    setBusy(false);
                  }
                }}
                onError={() => setErr(t({ en: 'Google sign-in failed.', ml: 'Google സൈൻ ഇൻ പരാജയപ്പെട്ടു.' }))}
                shape="pill"
                size="large"
                width="360"
              />
            </div>
            <div className="my-4 flex items-center gap-3 text-xs text-ink-faint">
              <span className="h-px flex-1 bg-ink/15" />
              <span>{t({ en: 'or', ml: 'അല്ലെങ്കിൽ' })}</span>
              <span className="h-px flex-1 bg-ink/15" />
            </div>
          </div>
        )}
        <form onSubmit={submit} className="mt-4 space-y-3">
          {mode === 'signup' && <input name="name" required autoComplete="name" placeholder={t({ en: 'Your name', ml: 'പേര്' })} className={field} />}
          <input name="email" type="email" required autoComplete="email" autoFocus placeholder="Email" className={field} />
          <input
            name="password"
            type="password"
            minLength={6}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder={t({ en: 'Password', ml: 'പാസ്‌വേഡ്' })}
            className={field}
          />
          {err && <p className="text-sm text-laterite">{err}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button type="submit" disabled={busy} className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-bone disabled:opacity-50">
              {busy ? '…' : mode === 'login' ? t({ en: 'Sign in', ml: 'സൈൻ ഇൻ' }) : t({ en: 'Sign up', ml: 'സൈൻ അപ്പ്' })}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setErr('');
              }}
              className="text-xs text-ink-soft underline"
            >
              {mode === 'login' ? t({ en: 'New? Create account', ml: 'പുതിയ അക്കൗണ്ട്?' }) : t({ en: 'Already have an account?', ml: 'അക്കൗണ്ട് ഉണ്ടോ?' })}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
