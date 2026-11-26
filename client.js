/**
 * Browser half of dsh-history-window.
 *
 * Opening a session asks the host for one history page and renders every turn in
 * it. The stock page is `maxMessages: 500` with a turn window of at least 50
 * messages / 2 turns; on a long session that is 151 turns and ~11 k DOM nodes
 * before the transcript can paint (~3.3 s of blocked main thread measured on a
 * 23 k-event session).
 *
 * This wraps `SessionEventStream.prototype.open` — the one call that opens a
 * session's event stream — and asks for a smaller first page. It deliberately
 * touches nothing else:
 *   - `prepend` (the "Load earlier" path) keeps the stock 500-message page, so
 *     scrolling back stays one click per large chunk;
 *   - the turn-jump loader uses `turnWindow.minMessages: 200`, which the guard
 *     below does not match, so jumping to a turn behaves exactly as before.
 *
 * The guard keys on the stock history constant rather than on a call site, so if
 * a future DSH release changes that constant this plugin quietly stops applying
 * instead of mis-tuning an unrelated request.
 */
window.__ModuleLoader__.load({
  id: 'dsh-history-window',
  factory(require) {
    /** The stock `HISTORY_PAGE_OPTIONS.turnWindow.minMessages` this plugin tunes. */
    const STOCK_HISTORY_MIN_MESSAGES = 50;
    /** First page: at most this many messages. */
    const HISTORY_MAX_MESSAGES = 80;
    /** First page: enough messages to fill a phone screen. */
    const HISTORY_MIN_MESSAGES = 20;
    /** First page: one complete turn is the floor. */
    const HISTORY_MIN_TURNS = 1;

    /** Rewrite only the ordinary history open; return every other request untouched. */
    function tune(request) {
      const turnWindow = request && request.turnWindow;
      if (!turnWindow || turnWindow.minMessages !== STOCK_HISTORY_MIN_MESSAGES) return request;
      return {
        ...request,
        maxMessages: Math.min(request.maxMessages ?? HISTORY_MAX_MESSAGES, HISTORY_MAX_MESSAGES),
        turnWindow: {
          ...turnWindow,
          minMessages: Math.min(turnWindow.minMessages, HISTORY_MIN_MESSAGES),
          minTurns: Math.min(turnWindow.minTurns ?? HISTORY_MIN_TURNS, HISTORY_MIN_TURNS),
        },
      };
    }

    return {
      inject: [],
      apply(ctx) {
        let controller;
        try {
          controller = require('@deepseek-ai/dsh-api-session-controller');
        } catch (error) {
          console.warn('[dsh-history-window] session controller unavailable; history window left stock', error);
          return;
        }

        const proto = controller && controller.SessionEventStream && controller.SessionEventStream.prototype;
        if (!proto || typeof proto.open !== 'function') {
          console.warn('[dsh-history-window] SessionEventStream.open not found; history window left stock');
          return;
        }

        const original = proto.open;
        const owned = Object.prototype.hasOwnProperty.call(proto, 'open');
        const patched = function open(request, ...rest) {
          return original.call(this, tune(request), ...rest);
        };

        proto.open = patched;
        ctx.effect(() => () => {
          if (proto.open !== patched) return;
          if (owned) proto.open = original;
          else delete proto.open;
        });
      },
    };
  },
});
