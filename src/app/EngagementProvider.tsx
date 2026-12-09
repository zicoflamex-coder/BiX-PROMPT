import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Prompt } from '../data/types';
import { authErrorCode } from '../lib/authErrors';
import { displayCount, toggled } from '../lib/engagement';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthProvider';
import { useCatalog } from './CatalogProvider';

type Table = 'likes' | 'saves';

interface Ctx {
  liked: ReadonlySet<string>;
  saved: ReadonlySet<string>;
  /** Ids of the profiles this user follows. */
  following: ReadonlySet<string>;
  /** Public counter of a post including this user's not-yet-synced changes. */
  likeCount: (p: Prompt) => number;
  /** Each toggle resolves to null on success or an error code; the UI updates immediately and rolls back on failure. */
  toggleLike: (promptId: string) => Promise<string | null>;
  toggleSave: (promptId: string) => Promise<string | null>;
  toggleFollow: (profileId: string) => Promise<string | null>;
}

const EngagementContext = createContext<Ctx | null>(null);

/** `initial` is a test seam: it skips the network and starts from the given sets. */
export function EngagementProvider({ children, initial }: { children: ReactNode; initial?: { liked?: string[]; saved?: string[]; following?: string[] } }) {
  const { user } = useAuth();
  const { prompts } = useCatalog();
  const userId = user?.id ?? null;
  const [liked, setLiked] = useState<Set<string>>(() => new Set(initial?.liked));
  const [saved, setSaved] = useState<Set<string>>(() => new Set(initial?.saved));
  const [following, setFollowing] = useState<Set<string>>(() => new Set(initial?.following));
  const [delta, setDelta] = useState<Record<string, number>>({});
  const pending = useRef<Set<string>>(new Set());

  // A fresh catalog already contains the server's counters, so local adjustments start over.
  useEffect(() => {
    setDelta({});
  }, [prompts]);

  useEffect(() => {
    if (initial) return;
    if (!supabase || !userId) {
      setLiked(new Set());
      setSaved(new Set());
      setFollowing(new Set());
      return;
    }
    let active = true;
    const read = (table: Table) => supabase!.from(table).select('prompt_id').eq('user_id', userId);
    void Promise.all([
      read('likes'),
      read('saves'),
      supabase!.from('follows').select('followee_id').eq('follower_id', userId),
    ]).then(([l, s, f]) => {
      if (!active) return;
      setFollowing(new Set((f.data ?? []).map((r: { followee_id: string }) => r.followee_id)));
      setLiked(new Set((l.data ?? []).map((r: { prompt_id: string }) => r.prompt_id)));
      setSaved(new Set((s.data ?? []).map((r: { prompt_id: string }) => r.prompt_id)));
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const toggle = async (table: Table, promptId: string): Promise<string | null> => {
    if (!supabase || !userId) return 'disabled';
    const key = `${table}:${promptId}`;
    if (pending.current.has(key)) return null; // ignore double taps while a request is in flight
    pending.current.add(key);
    const setter = table === 'likes' ? setLiked : setSaved;
    const had = (table === 'likes' ? liked : saved).has(promptId);
    const bump = (by: number) => {
      if (table === 'likes') setDelta((d) => ({ ...d, [promptId]: (d[promptId] ?? 0) + by }));
    };
    setter((prev) => toggled(prev, promptId));
    bump(had ? -1 : 1);
    try {
      const { error } = had
        ? await supabase.from(table).delete().eq('prompt_id', promptId).eq('user_id', userId)
        : await supabase.from(table).insert({ prompt_id: promptId, user_id: userId });
      if (!error) return null;
      if (!had && error.code === '23505') {
        bump(-1); // already stored on the server: keep the state, undo only the counter bump
        return null;
      }
      setter((prev) => toggled(prev, promptId));
      bump(had ? 1 : -1);
      return authErrorCode(error);
    } finally {
      pending.current.delete(key);
    }
  };

  const toggleFollow = async (profileId: string): Promise<string | null> => {
    if (!supabase || !userId) return 'disabled';
    if (profileId === userId) return 'forbidden';
    const key = `follows:${profileId}`;
    if (pending.current.has(key)) return null;
    pending.current.add(key);
    const had = following.has(profileId);
    setFollowing((prev) => toggled(prev, profileId));
    try {
      const { error } = had
        ? await supabase.from('follows').delete().eq('follower_id', userId).eq('followee_id', profileId)
        : await supabase.from('follows').insert({ follower_id: userId, followee_id: profileId });
      if (!error || (!had && error.code === '23505')) return null;
      setFollowing((prev) => toggled(prev, profileId));
      return authErrorCode(error);
    } finally {
      pending.current.delete(key);
    }
  };

  const value: Ctx = {
    liked,
    saved,
    following,
    toggleFollow,
    likeCount: (p) => displayCount(p.likeCount, delta[p.id]),
    toggleLike: (id) => toggle('likes', id),
    toggleSave: (id) => toggle('saves', id),
  };
  return <EngagementContext.Provider value={value}>{children}</EngagementContext.Provider>;
}

export function useEngagement(): Ctx {
  const c = useContext(EngagementContext);
  if (!c) throw new Error('useEngagement must be used inside EngagementProvider');
  return c;
}
