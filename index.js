/**
 * Host half of dsh-history-window.
 *
 * The optimisation is entirely client-side: the browser half wraps
 * `SessionEventStream.prototype.open` and asks for a smaller first history page.
 * The host keeps the existing page contract untouched, which is why this half is
 * empty — the row exists so the bundle has something to mount and so the plugin
 * can be enabled or disabled from the profile like any other bundle.
 *
 * @module dsh-history-window
 */

/** Stable Cordis plugin name. */
export const name = 'dsh-history-window';

/** No host services are required or provided. */
export const inject = [];

/** Host half: nothing to do. */
export function apply() {}
