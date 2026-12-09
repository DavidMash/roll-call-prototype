import { useLayoutEffect, useRef } from 'react';
import { devicePreferences, isCompletePreferences, parsePreferencePatch, saveDevicePreferences, type GamePreferences } from '../uiSettings';
import { accountPreferences } from './cloudApi';

type Edits = Partial<GamePreferences>;

function cachedSettings(key: string) {
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? 'null');
    const settings = parsePreferencePatch(cached?.settings);
    const pending = parsePreferencePatch(cached?.pending);
    if (isCompletePreferences(settings) && pending) return { settings, pending };
  } catch { /* Browser storage is optional. */ }
  return { settings: devicePreferences(), pending: {} as Edits };
}

export function useGamePreferenceSync(accountId: string | null, publish: (settings: GamePreferences) => void) {
  const edit = useRef<(patch: Edits) => void>(() => {});
  useLayoutEffect(() => {
    if (!accountId) {
      let settings = devicePreferences();
      publish(settings);
      edit.current = patch => { saveDevicePreferences(patch); publish(settings = { ...settings, ...patch }); };
      return;
    }

    const key = 'roll-call:game-preferences:' + accountId;
    const controller = new AbortController();
    const { signal } = controller;
    let { settings, pending } = cachedSettings(key);
    publish(settings);
    const saveLocal = () => {
      try { localStorage.setItem(key, JSON.stringify({ settings, pending })); } catch { /* In-memory only. */ }
      publish(settings);
    };

    let needsRead = true;
    let running = false;
    let retry: number | undefined;
    let delay = 2000;
    const sync = async () => {
      if (running || signal.aborted) return;
      window.clearTimeout(retry);
      running = true;
      try {
        while (needsRead || Object.keys(pending).length) {
          let remote: GamePreferences | null;
          if (needsRead) {
            needsRead = false;
            remote = await accountPreferences(accountId, 'GET', signal);
            if (!remote) remote = await accountPreferences(accountId, 'PUT', signal, settings);
          } else {
            const sent = { ...pending };
            remote = await accountPreferences(accountId, 'PATCH', signal, sent);
            for (const field of Object.keys(sent) as (keyof GamePreferences)[])
              if (pending[field] === sent[field]) delete pending[field];
          }
          if (signal.aborted || !remote) return;
          settings = { ...remote, ...pending };
          saveLocal();
        }
        delay = 2000;
      } catch {
        if (!signal.aborted) {
          needsRead = true;
          retry = window.setTimeout(sync, delay);
          delay = Math.min(60000, delay * 2);
        }
      } finally { running = false; }
    };
    edit.current = patch => {
      pending = { ...pending, ...patch };
      settings = { ...settings, ...patch };
      saveLocal();
      void sync();
    };
    const refresh = () => { needsRead = true; void sync(); };
    void sync();
    window.addEventListener('online', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      window.clearTimeout(retry);
      window.removeEventListener('online', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [accountId, publish]);
  return (patch: Edits) => edit.current(patch);
}
