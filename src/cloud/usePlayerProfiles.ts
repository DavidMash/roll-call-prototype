import { useCallback, useEffect, useRef, useState } from 'react';
import type { OwnerPlayerProfile, PlayerAvatarSource, PlayerAvatarThemeKey,
  PublicPlayerProfile } from '../../server/playerProfileStore';
import { getOwnerPlayerProfile, getPublicPlayerProfile, markBadgeNotificationSeen,
  updatePlayerAvatar, updatePlayerDisplayName, ACCOUNT_WRITE_EVENT } from './cloudApi';

export function usePlayerProfiles(accountId: string | null) {
  const [profile, setProfile] = useState<OwnerPlayerProfile | PublicPlayerProfile | null>(null);
  const [ownerProfile, setOwnerProfile] = useState<OwnerPlayerProfile | null>(null);
  const [opened, setOpened] = useState(false);
  const [ownerMode, setOwnerMode] = useState(false);
  const [tab, setTab] = useState<string | null>('badges');
  const [focusBadgeKey, setFocusBadgeKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Keep a displayed recap out of the notification slot while its receipt is in flight.
  const [reading, setReading] = useState<string[]>([]);
  const generation = useRef(0);
  const refreshController = useRef<AbortController | null>(null);
  const publicController = useRef<AbortController | null>(null);
  const ownerModeRef = useRef(ownerMode);
  ownerModeRef.current = ownerMode;
  const refresh = useCallback(async () => {
    if (!accountId) return;
    refreshController.current?.abort();
    const controller = new AbortController();
    refreshController.current = controller;
    const token = generation.current;
    const next = await getOwnerPlayerProfile(accountId, controller.signal);
    if (token !== generation.current) return;
    setOwnerProfile(next);
    setProfile(current => ownerModeRef.current ? next : current);
  }, [accountId]);
  useEffect(() => {
    setReading([]); generation.current += 1; refreshController.current?.abort(); publicController.current?.abort();
    setProfile(null); setOwnerProfile(null); setOpened(false); setFocusBadgeKey(null);
    if (!accountId) return;
    void refresh().catch(() => undefined);
  }, [accountId, refresh]);
  useEffect(() => { const focused = () => void refresh().catch(() => undefined);
    window.addEventListener('focus', focused); return () => window.removeEventListener('focus', focused); }, [refresh]);
  useEffect(() => {
    const written = (event: Event) => {
      if ((event as CustomEvent<string>).detail === accountId) void refresh().catch(() => undefined);
    };
    window.addEventListener(ACCOUNT_WRITE_EVENT, written);
    return () => window.removeEventListener(ACCOUNT_WRITE_EVENT, written);
  }, [accountId, refresh]);
  const openOwner = useCallback(async (nextTab = 'badges', badgeKey?: string) => {
    if (!accountId) return;
    const token = generation.current;
    setOwnerMode(true); setTab(nextTab); setFocusBadgeKey(badgeKey ?? null); setOpened(true); setLoading(true);
    try { const next = await getOwnerPlayerProfile(accountId);
      if (token === generation.current) { setOwnerProfile(next); setProfile(next); } }
    finally { if (token === generation.current) setLoading(false); }
  }, [accountId]);
  const openPublic = useCallback(async (playerId: string) => {
    publicController.current?.abort();
    const controller = new AbortController();
    publicController.current = controller;
    setOwnerMode(false); setOpened(true); setLoading(true); setProfile(null); setTab('badges');
    try { const next = await getPublicPlayerProfile(playerId, controller.signal);
      if (!controller.signal.aborted) setProfile(next); }
    finally { if (publicController.current === controller) setLoading(false); }
  }, []);
  const acknowledge = useCallback(async (badgeKey: string, openAchievement: boolean) => {
    if (!accountId) return;
    const token = generation.current;
    setReading(keys => [...keys,badgeKey]);
    try { await markBadgeNotificationSeen(accountId, badgeKey); }
    finally { if(token===generation.current)setReading(keys=>keys.filter(key=>key!==badgeKey)); }
    if(token!==generation.current)return;
    setOwnerProfile(current => current ? { ...current,
      pendingNotifications: current.pendingNotifications.filter(item => item.badgeKey !== badgeKey) } : current);
    if (openAchievement) await openOwner('achievements', badgeKey);
  }, [accountId, openOwner]);
  const updateName = useCallback(async (value: string) => {
    if (!accountId) throw new Error('Not signed in.');
    const token = generation.current;
    const next = await updatePlayerDisplayName(accountId, value);
    if (token === generation.current) { setOwnerProfile(next); setProfile(next); }
  }, [accountId]);
  const updateAvatar = useCallback(async (source: PlayerAvatarSource, themeKey?: PlayerAvatarThemeKey) => {
    if (!accountId) throw new Error('Not signed in.');
    const token = generation.current;
    const next = await updatePlayerAvatar(accountId, source, themeKey);
    if (token === generation.current) { setOwnerProfile(next); setProfile(next); }
    window.dispatchEvent(new CustomEvent(ACCOUNT_WRITE_EVENT, { detail: accountId }));
  }, [accountId]);
  const visible = ownerProfile && reading.length ? { ...ownerProfile,
    pendingNotifications: ownerProfile.pendingNotifications.filter(item=>!reading.includes(item.badgeKey)) } : ownerProfile;
  return { profile, ownerProfile: visible, opened, ownerMode, tab, focusBadgeKey, loading,
    accountId, setTab, setOpened, openOwner, openPublic, acknowledge, updateName, updateAvatar, refresh };
}
export type PlayerProfilesController = ReturnType<typeof usePlayerProfiles>;
