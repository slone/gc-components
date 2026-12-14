// Fixtures of gc-combobox: the shared ones, plus helpers.
import { createTest, expect, internals } from '../../gc-base/test/fixtures.js';

export const test = createTest({ pkg: 'gc-combobox' });
export { expect, internals };

export const FRUITS = `
  <option value="apple">Apple</option>
  <option value="apricot">Apricot</option>
  <option value="banana">Banana</option>
  <option value="blueberry" disabled>Blueberry</option>
  <option value="cherry">Cherry</option>
  <option value="clementine">Clémentine</option>`;

export const BASIC = `<label for="cb">Fruit</label> <gc-combobox id="cb">${FRUITS}</gc-combobox>`;

/** The real <input> in the shadow root. */
export const inner = (page, selector = 'gc-combobox') => page.locator(selector).locator('input');

/** The list as the user sees it: labels of the shown options, the highlighted
 *  one, the selected one, whether the list is open, and its message. */
export function list(page, selector = 'gc-combobox') {
  return page.locator(selector).evaluate((el) => {
    const root = el.shadowRoot;
    const options = [...root.querySelectorAll('[role="option"]')];
    const input = root.querySelector('input');
    const activeId = input.getAttribute('aria-activedescendant');
    return {
      open: input.getAttribute('aria-expanded') === 'true',
      labels: options.map((o) => o.textContent),
      active: options.find((o) => o.id === activeId)?.textContent ?? null,
      selected: options.find((o) => o.classList.contains('selected'))?.textContent ?? null,
      message: root.querySelector('.message').textContent,
    };
  });
}

/** Records the input, change and search events fired by the element. */
export async function recordEvents(page, selector = 'gc-combobox') {
  await page.locator(selector).evaluate((el) => {
    window.__events = [];
    for (const type of ['input', 'change', 'search']) {
      el.addEventListener(type, (e) => window.__events.push(type === 'search' ? `search:${e.detail.query}` : `${type}:${el.value}`));
    }
  });
  return () => page.evaluate(() => window.__events);
}
