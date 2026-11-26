# dsh-history-window

Makes clicking an old session in the DSH Web GUI paint the transcript sooner.

## What it does

Opening a session asks the host for one history page and renders every turn in it. Stock asks for
`maxMessages: 500` with a turn window of at least 50 messages / 2 turns. On a long session that is a
151-turn first page and ~11 k DOM nodes — measured at ~3.3 s of blocked main thread on a 23 k-event
session before the transcript appears.

This plugin wraps `SessionEventStream.prototype.open` and asks for **80 messages / min 20 / 1 turn**
instead. Everything else is untouched:

- `prepend` — the "Load earlier" path — keeps the stock 500-message page, so scrolling back stays one
  click per large chunk;
- the turn-jump loader (`turnWindow.minMessages: 200`) does not match the guard, so jumping to a turn
  behaves exactly as before;
- if a future DSH release changes the stock constant, the guard stops matching and the plugin is a
  no-op rather than mis-tuning the request.

## Install

```sh
dsh plugin --profile web add dsh-history-window
pm2 restart dsh     # the module table is read at boot
```

Then reload the page. From GitHub instead of npm:
`dsh plugin --profile web add github:ku4nc4/dsh-history-window`. To develop against a local
checkout: `dsh plugin --profile web add link:/path/to/dsh-history-window`.

Requirements: dsh `>=0.2.2-rc.1 <0.3.0-0`. The bundle declares `dsh.bundle`, so it is installable
with `dsh plugin add` like any other plugin.

## Enable / disable

The bundle is a normal profile bundle. Disable and re-enable it from the plugin manager, or:

```sh
dsh plugin --profile web remove dsh-history-window     # off
dsh plugin --profile web add dsh-history-window        # on
```

Disabling restores the stock page size at the next boot (the prototype patch is removed when the
plugin is disposed).

## Measured

Same idle instance, same 23 k-event session, desktop viewport:

| | Stock | With plugin |
|---|---|---|
| Turns rendered on open | 151 | 48 |
| DOM nodes after open | 11,291 | 7,397 |
| Long tasks during open | 3,266 ms | 1,771 ms |
| Click → rendered | 4,304 ms | 2,995 ms |

This shortens the *first paint*, it does not remove the ~1.5 s cold read of a large log (see
`docs/DETAIL.md` for what would).

## Limits

- A smaller first page means "Load earlier" is needed sooner on very long sessions.
- The plugin patches a prototype inside another client package at runtime. That is a documented
  import (`dsh.client.external`), not a file edit, but it is still a monkey patch: it fails soft with
  a console warning if the target method disappears.
