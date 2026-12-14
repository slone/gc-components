// Fixtures of gc-otp-input: the shared ones, plus helpers.
import { createTest, expect, internals } from '../../gc-base/test/fixtures.js';

export const test = createTest({ pkg: 'gc-otp-input' });
export { expect, internals };

export const BASIC = '<label for="otp">Verification code</label> <gc-otp-input id="otp"></gc-otp-input>';

/** The real <input> in the shadow root. */
export const inner = (page, selector = 'gc-otp-input') => page.locator(selector).locator('input');

/** What the boxes show, as a string ("·" for an empty box), and which one is active. */
export function boxes(page, selector = 'gc-otp-input') {
  return page.locator(selector).evaluate((el) => {
    const list = [...el.shadowRoot.querySelectorAll('.box')];
    return {
      text: list.map((b) => b.dataset.char || '·').join(''),
      active: list.flatMap((b, i) => (b.classList.contains('active') ? [i] : [])),
    };
  });
}

/** Records the input, change and complete events fired by the element. */
export async function recordEvents(page, selector = 'gc-otp-input') {
  await page.locator(selector).evaluate((el) => {
    window.__events = [];
    for (const type of ['input', 'change', 'complete']) {
      el.addEventListener(type, (e) => window.__events.push(type === 'complete' ? `complete:${e.detail.value}` : `${type}:${el.value}`));
    }
  });
  return () => page.evaluate(() => window.__events);
}
