export const MAX_TIP_SEEN_KEYS = 256;
export const TIP_SEEN_KEY_PATTERN = /^[a-z0-9-]+(?:\/[a-z0-9-]+)?@[1-9][0-9]*$/;

export interface AccountTipProgress {
  seen: string[];
  enabled: boolean | null;
}

export interface TipProgressStore {
  read(userId: string): AccountTipProgress | Promise<AccountTipProgress>;
  mergeSeen(userId: string, seen: readonly string[]): AccountTipProgress | Promise<AccountTipProgress>;
  setEnabled(userId: string, enabled: boolean): AccountTipProgress | Promise<AccountTipProgress>;
}

export function parseTipSeen(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > MAX_TIP_SEEN_KEYS) throw new Error('invalid_request');
  const seen = [...new Set(value)];
  if (seen.some(key => typeof key !== 'string' || key.length > 100 || !TIP_SEEN_KEY_PATTERN.test(key)))
    throw new Error('invalid_request');
  return seen.sort() as string[];
}
