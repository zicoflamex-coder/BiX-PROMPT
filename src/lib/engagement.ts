/** Returns a copy of `set` with `id` added if missing, removed if present. */
export function toggled(set: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** Counter shown to the user: the loaded count plus the not-yet-refreshed local changes, never below zero. */
export function displayCount(base: number | undefined, delta: number | undefined): number {
  return Math.max(0, (base ?? 0) + (delta ?? 0));
}
