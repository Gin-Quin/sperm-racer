// The phone's "back" (a swipe from the edge, or the button) must not throw anybody out of a race.
// No page may switch that gesture off, and a wide wiggle sets it off by accident. So a race adds steps to
// the browser's history: "back" only uses one up, and the game puts it back at once.
/** One would do, were it not for a slow phone and two "back" in a row. */
const STEPS = 4;
const depth = (): number => history.state?.held ?? 0;
let want = depth() > 0, leaving = false, queued = false, url = location.pathname + location.search;

export const holding = () => want;
/** On from the start of a race to its results. Several calls in a row count as one, the last. */
export function hold(on: boolean) { want = on; if (queued) return; queued = true; queueMicrotask(() => { queued = false; settle(); }); }
function settle() {
  const d = depth(); if (leaving) return;
  if (want && !d) for (let i = 1; i <= STEPS; i++) history.pushState({ held: i }, '');
  else if (!want && d) { leaving = true; history.go(-d); }
}
/** The address bar. Every step has to show the same one. */
export function address(to: string) { url = to; history.replaceState(history.state, '', to); }
window.addEventListener('popstate', () => {
  leaving = false; history.replaceState(history.state, '', url);
  // Forward to a step that exists, never a new one: Chrome skips the steps a page adds without a tap since the last "back".
  if (!want) settle(); else if (depth() < STEPS) history.go(1);
});
