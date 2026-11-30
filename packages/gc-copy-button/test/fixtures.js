// Fixtures of <gc-copy-button>: the shared ones, plus a fake clipboard.
//
// The real clipboard cannot be read the same way in every browser (and not at
// all in headless WebKit), so navigator.clipboard.writeText and
// document.execCommand are replaced before the page loads. Each test chooses
// how they behave with `clipboard(page, { api, exec })`.
import { createTest as createBaseTest, expect, ORIGIN } from '../../gc-base/test/fixtures.js';

function fakeClipboard() {
  window.__copied = [];
  window.__exec = [];
  window.__clipboard = { api: 'ok', exec: true };
  const writeText = async (text) => {
    if (window.__clipboard.api === 'reject') throw new DOMException('Write permission denied.', 'NotAllowedError');
    window.__copied.push(String(text));
  };
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    get: () => (window.__clipboard.api === 'missing' ? undefined : { writeText }),
  });
  document.execCommand = (command) => {
    // The fallback copies the selection of a textarea focused in the shadow root.
    const active = document.activeElement?.shadowRoot?.activeElement;
    const text = active instanceof HTMLTextAreaElement
      ? active.value.slice(active.selectionStart, active.selectionEnd) : null;
    window.__exec.push({ command, text });
    return window.__clipboard.exec;
  };
}

const base = createBaseTest({ pkg: 'gc-copy-button' });
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(fakeClipboard);
    await use(page);
  },
});
export { expect, ORIGIN };

/**
 * How the fake clipboard behaves from now on.
 * @param {{ api?: 'ok' | 'reject' | 'missing', exec?: boolean }} options
 */
export function clipboard(page, options) {
  return page.evaluate((o) => Object.assign(window.__clipboard, o), options);
}

/** Texts written with navigator.clipboard.writeText. */
export const copied = (page) => page.evaluate(() => window.__copied);
/** Calls of document.execCommand, with the text selected at that moment. */
export const execCalls = (page) => page.evaluate(() => window.__exec);

/** ARIA state held by the element's ElementInternals, and its custom states. */
export function a11y(locator) {
  return locator.evaluate((el) => {
    const i = window.__internalsOf(el);
    // Read through :state(), as the page's CSS sees them: WebKit's
    // CustomStateSet.has() sometimes answers false while :state() matches.
    const states = [];
    try {
      for (const s of ['copied', 'error', 'icon-only']) if (el.matches(`:state(${s})`)) states.push(s);
    } catch { /* :state() not supported */ }
    return { role: i.role, ariaLabel: i.ariaLabel, ariaDisabled: i.ariaDisabled, states };
  });
}

/** Text of a shadow element: 'tooltip' or 'status' (the live region). */
export function shadowText(locator, which) {
  return locator.evaluate((el, cls) => el.shadowRoot.querySelector(`.${cls}`).textContent, which);
}

/** Records copy-success / copy-error events on the document. */
export function recordEvents(page) {
  return page.evaluate(() => {
    window.__events = [];
    for (const type of ['copy-success', 'copy-error']) {
      document.addEventListener(type, (e) => window.__events.push({
        type,
        target: e.target.id || e.target.localName,
        text: e.detail.text,
        error: e.detail.error ? String(e.detail.error.name || e.detail.error) : undefined,
        bubbles: e.bubbles,
        composed: e.composed,
      }));
    }
  });
}
export const recorded = (page) => page.evaluate(() => window.__events);
