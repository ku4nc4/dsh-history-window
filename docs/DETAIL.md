# Where session-open time goes

Measured 2026-11-26, DSH 0.2.2-rc.5, on `plan me a game like` (7.4 MB zstd / 26 MB JSONL, 23,048
events, 770 assistant messages).

| Stage | Cost | How it was measured |
|---|---|---|
| Decompress + parse the whole log (host, cold read) | ~1.5 s | `zstd -dc` 1,113 ms + split 126 ms + `JSON.parse` 266 ms |
| Observation cache | 5 sessions by default | `preparedSessionCacheSize` in `dsh-session-query`; older sessions pay the cold read |
| First page transfer | KB-scale | request timeline from the click |
| Client render of the first page | 2.3–4.4 s | long tasks, DOM node count |

The open is render-bound, not network-bound. That is why this plugin shortens the page instead of
prefetching data.

## What would remove the remaining cost

1. **Tail index** — store byte offsets for the last N messages per session so a cold open reads a
   slice instead of the whole log. The real fix; host-side work in `dsh-session-persistence` /
   `dsh-api-session-controller`.
2. **Observations cache sized to usage** — config-only (`preparedSessionCacheSize`), but each entry
   pins a parsed log in memory (~100 MB for the session above), so it needs a byte budget.
3. **Prefetch on intent** — start the read on pointerdown; overlaps ~1.5 s with the tap, leaves the
   render cost alone.
