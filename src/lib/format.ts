/** Convert nanoseconds since Unix epoch to a Date (ms-precision). */
export function nsToDate(ns: number | null | undefined): Date | null {
  if (ns === null || ns === undefined || ns === 0) return null;
  return new Date(Math.floor(ns / 1_000_000));
}

/** Human-readable absolute timestamp, UTC. */
export function nsToISO(ns: number | null | undefined): string {
  const d = nsToDate(ns);
  return d ? d.toISOString() : "—";
}

/** Compact relative time, e.g. "3m ago", "2d ago". */
export function nsToRelative(ns: number | null | undefined): string {
  const d = nsToDate(ns);
  if (!d) return "—";
  const diffMs = Date.now() - d.getTime();
  const sec = Math.round(diffMs / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 48) return `${hr}h ago`;
  const days = Math.round(hr / 24);
  return `${days}d ago`;
}

export function shortHash(hash: string, len = 8): string {
  if (!hash) return "—";
  if (hash === "genesis") return "genesis";
  return hash.slice(0, len) + "…";
}
