import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';
import { apiFetch, clearToken, getToken, isBackendConnected, type AuthUser } from '../lib/api';

/**
 * Header account button: shown only when a visitor is signed in (e.g. for contest voting),
 * allowing them to view their name/email or sign out.
 */
export function GoogleLogin({ light }: { light?: boolean }) {
  const { t } = useLang();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isBackendConnected || !getToken()) return;
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (!user) return null;

  const ring = light ? 'glass text-ivory' : 'border border-ink/15 bg-white text-ink';
  const initial = (user.name || user.email || '?')[0].toUpperCase();

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={user.name}
        className={`focus-ring flex size-10 items-center justify-center overflow-hidden rounded-full ${ring}`}
      >
        <span className="text-xs font-semibold">{initial}</span>
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-2 w-60 rounded-2xl border border-ink/15 bg-paper p-4 text-sm text-ink shadow-xl">
          <p className="truncate font-medium">{user.name}</p>
          <p className="truncate text-xs text-ink-soft">{user.email}</p>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              clearToken();
              setUser(null);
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
