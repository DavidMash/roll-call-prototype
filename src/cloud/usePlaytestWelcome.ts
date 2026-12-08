import { useEffect, useMemo, useState } from 'react';

const keyFor = (id: string) => 'roll-call:pending-welcome:' + id;
function hasPending(id: string) {
  try { return localStorage.getItem(keyFor(id)) === '1'; } catch { return false; }
}

export function usePlaytestWelcome(id: string | null, serverDismissed: boolean) {
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const cachedPending = useMemo(() => !!id && hasPending(id), [id]);
  const pending = !!id && (dismissedId === id || cachedPending);
  useEffect(() => {
    if (!id || !pending) return;
    const key = keyFor(id);
    const clear = () => { try { localStorage.removeItem(key); } catch { /* In-memory dismissal still applies. */ } };
    if (serverDismissed) { clear(); return; }
    const controller = new AbortController();
    let running = false;
    let retry: number | undefined;
    const flush = async () => {
      if (running) return;
      running = true;
      window.clearTimeout(retry);
      try {
        const response = await fetch('/api/account/welcome/dismiss', { method: 'POST', signal: controller.signal,
          headers: { 'X-Roll-Call-Account-Id': id } });
        if (!response.ok) throw new Error('welcome_not_saved');
        if (!controller.signal.aborted) {
          setDismissedId(id);
          clear();
          window.removeEventListener('online', flush);
        }
      } catch {
        if (!controller.signal.aborted) retry = window.setTimeout(flush, 30_000);
      } finally { running = false; }
    };
    void flush();
    window.addEventListener('online', flush);
    return () => {
      controller.abort();
      window.clearTimeout(retry);
      window.removeEventListener('online', flush);
    };
  }, [id, pending, serverDismissed]);
  return { needed: !!id && !serverDismissed && !pending, dismiss: () => {
    if (!id) return;
    try { localStorage.setItem(keyFor(id), '1'); } catch { /* Keep the pending write in memory. */ }
    setDismissedId(id);
  } };
}
