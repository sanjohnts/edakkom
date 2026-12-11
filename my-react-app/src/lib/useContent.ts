import { useEffect, useState } from 'react';
import { apiFetch, isBackendConnected } from './api';

/**
 * Returns the built-in items immediately, then prepends published rows from the
 * backend API (if connected). `map` turns a DB row into the same shape as built-in items.
 */
export function useContent<T, R = Record<string, unknown>>(
  table: string,
  builtIn: T[],
  map: (row: R) => T,
  opts: { orderBy?: string; ascending?: boolean } = {},
) {
  const [items, setItems] = useState<T[]>(builtIn);

  useEffect(() => {
    if (!isBackendConnected) return;
    let cancelled = false;
    const orderBy = opts.orderBy ?? 'created_at';
    const ascending = opts.ascending ?? false;
    apiFetch<R[]>(`/api/content/${table}?orderBy=${encodeURIComponent(orderBy)}&ascending=${ascending}`)
      .then((data) => {
        if (cancelled || !data) return;
        setItems([...data.map(map), ...builtIn]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table]);

  return items;
}
