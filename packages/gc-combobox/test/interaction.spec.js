import { test, expect, BASIC, FRUITS, inner, list, recordEvents } from './fixtures.js';

test.describe('filtering', () => {
  test('typing opens the list, filters it (case and accents ignored) and highlights the first match', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    expect((await list(page)).open).toBe(false);
    await page.keyboard.type('AP');
    expect(await list(page)).toMatchObject({ open: true, labels: ['Apple', 'Apricot'], active: 'Apple' });
    await inner(page).fill('clem');
    expect(await list(page)).toMatchObject({ labels: ['Clémentine'], active: 'Clémentine' });
    const mark = await page.locator('gc-combobox').evaluate((el) => el.shadowRoot.querySelector('mark').textContent);
    expect(mark).toBe('Clém');
  });

  test('"contains" by default, "starts-with" and "none" on demand', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).fill('rr');
    expect((await list(page)).labels).toEqual(['Blueberry', 'Cherry']);
    await page.locator('gc-combobox').evaluate((el) => { el.filter = 'starts-with'; });
    await inner(page).fill('b');
    expect((await list(page)).labels).toEqual(['Banana', 'Blueberry']);
    await page.locator('gc-combobox').evaluate((el) => { el.filter = 'none'; });
    await inner(page).fill('zzz');
    expect((await list(page)).labels).toHaveLength(6);
  });

  test('no match shows "No results"; disabled options are skipped by the highlight', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).fill('xyz');
    expect(await list(page)).toMatchObject({ open: true, labels: [], active: null, message: 'No results' });
    await inner(page).fill('blue');
    expect(await list(page)).toMatchObject({ labels: ['Blueberry'], active: null });
  });
});

test.describe('keyboard', () => {
  test('ArrowDown opens on the first option, moves, wraps, skips disabled ones; Enter chooses', async ({ page, mount }) => {
    await mount(BASIC);
    const events = await recordEvents(page);
    await inner(page).focus();
    await page.keyboard.press('ArrowDown');
    expect(await list(page)).toMatchObject({ open: true, active: 'Apple' });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    expect((await list(page)).active).toBe('Cherry');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    expect((await list(page)).active).toBe('Apple');
    await page.keyboard.press('ArrowUp');
    expect((await list(page)).active).toBe('Clémentine');
    await page.keyboard.press('Enter');
    expect(await list(page)).toMatchObject({ open: false });
    await expect(inner(page)).toHaveValue('Clémentine');
    expect(await page.locator('gc-combobox').evaluate((el) => el.value)).toBe('clementine');
    expect(await events()).toEqual(['input:clementine', 'change:clementine']);
  });

  test('reopening starts on the selected option; ArrowUp on a closed list starts at the end', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    await page.keyboard.press('ArrowUp');
    expect((await list(page)).active).toBe('Clémentine');
    await page.keyboard.press('Escape');
    await page.locator('gc-combobox').evaluate((el) => { el.value = 'banana'; });
    await page.keyboard.press('ArrowDown');
    expect(await list(page)).toMatchObject({ active: 'Banana', selected: 'Banana' });
  });

  test('typing then Enter chooses the highlighted match', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    await page.keyboard.type('che');
    await page.keyboard.press('Enter');
    await expect(inner(page)).toHaveValue('Cherry');
    expect(await page.locator('gc-combobox').evaluate((el) => el.value)).toBe('cherry');
  });

  test('Escape closes and restores the label; a second Escape clears the value', async ({ page, mount }) => {
    await mount(`<label for="cb">Fruit</label> <gc-combobox id="cb" value="banana">${FRUITS}</gc-combobox>`);
    const events = await recordEvents(page);
    await inner(page).focus();
    await page.keyboard.press('End');
    await page.keyboard.type('xx');
    expect((await list(page)).open).toBe(true);
    await page.keyboard.press('Escape');
    expect((await list(page)).open).toBe(false);
    await expect(inner(page)).toHaveValue('Banana');
    await page.keyboard.press('Escape');
    await expect(inner(page)).toHaveValue('');
    expect(await events()).toEqual(['input:', 'change:']);
  });

  test('Alt+ArrowDown opens without highlighting; Alt+ArrowUp closes', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    await page.keyboard.press('Alt+ArrowDown');
    expect(await list(page)).toMatchObject({ open: true, active: null });
    await page.keyboard.press('Alt+ArrowUp');
    expect((await list(page)).open).toBe(false);
  });

  test('Tab accepts the option highlighted while typing', async ({ page, mount }) => {
    await mount(`${BASIC} <button>next</button>`);
    await inner(page).focus();
    await page.keyboard.type('ban');
    await page.keyboard.press('Tab');
    await expect(page.locator('button')).toBeFocused();
    expect(await page.locator('gc-combobox').evaluate((el) => [el.value, el.text])).toEqual(['banana', 'Banana']);
  });
});

test.describe('strict and custom values', () => {
  test('strict: text that is no option goes back to the label on blur; the exact label is accepted', async ({ page, mount }) => {
    await mount(`${BASIC} <button>next</button>`);
    const cb = page.locator('gc-combobox');
    await inner(page).fill('nothing');
    await page.locator('button').focus();
    expect(await cb.evaluate((el) => [el.value, el.text])).toEqual(['', '']);
    await inner(page).fill('CHERRY');
    await page.keyboard.press('Escape'); // close without choosing the highlight
    await inner(page).fill('cherry');
    await page.locator('button').focus();
    expect(await cb.evaluate((el) => [el.value, el.text])).toEqual(['cherry', 'Cherry']);
    await inner(page).fill('');
    await page.locator('button').focus();
    expect(await cb.evaluate((el) => el.value)).toBe('');
  });

  test('allow-custom: the value follows the text; change on blur; an exact label gives its value', async ({ page, mount }) => {
    await mount(`<label for="cb">Fruit</label> <gc-combobox id="cb" allow-custom>${FRUITS}</gc-combobox> <button>next</button>`);
    const events = await recordEvents(page);
    await inner(page).focus();
    await page.keyboard.type('Kiw');
    expect((await list(page)).active).toBe(null);
    await page.keyboard.press('Enter');
    expect(await page.locator('gc-combobox').evaluate((el) => el.value)).toBe('Kiw');
    await inner(page).fill('apple');
    await page.locator('button').focus();
    expect(await page.locator('gc-combobox').evaluate((el) => [el.value, el.text])).toEqual(['apple', 'Apple']);
    const log = await events();
    expect(log.filter((e) => e.startsWith('change'))).toEqual(['change:apple']);
    expect(log).toContain('input:Kiw');
  });
});

test.describe('pointer', () => {
  test('clicking the field opens the list; clicking an option chooses it and keeps the focus', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).click();
    expect((await list(page)).open).toBe(true);
    await page.locator('gc-combobox').locator('[role="option"]', { hasText: 'Cherry' }).click();
    expect(await list(page)).toMatchObject({ open: false });
    await expect(inner(page)).toBeFocused();
    expect(await page.locator('gc-combobox').evaluate((el) => el.value)).toBe('cherry');
  });

  test('a disabled option cannot be chosen; the arrow toggles the list; a click outside closes it', async ({ page, mount }) => {
    await mount(`${BASIC}<p style="margin-top: 20rem">outside</p>`);
    const cb = page.locator('gc-combobox');
    await cb.locator('.toggle').click();
    expect((await list(page)).open).toBe(true);
    await cb.locator('[role="option"]', { hasText: 'Blueberry' }).click({ force: true });
    expect(await cb.evaluate((el) => el.value)).toBe('');
    await cb.locator('.toggle').click();
    expect((await list(page)).open).toBe(false);
    await cb.locator('.toggle').click();
    await page.getByText('outside').click();
    expect((await list(page)).open).toBe(false);
  });

  test('the list is in the top layer, not cut by an overflow: hidden ancestor, and flips above near the bottom', async ({ page, mount }) => {
    await page.setViewportSize({ width: 600, height: 400 });
    await mount(`<div style="overflow: hidden; height: 3rem; margin-top: 330px"><label for="cb">Fruit</label> <gc-combobox id="cb">${FRUITS}</gc-combobox></div>`);
    const supported = await page.evaluate(() => Object.hasOwn(HTMLElement.prototype, 'popover'));
    test.skip(!supported, 'Popover API not supported');
    await inner(page).click();
    const [field, popup] = await page.locator('gc-combobox').evaluate((el) => [
      el.shadowRoot.querySelector('.field').getBoundingClientRect().toJSON(),
      el.shadowRoot.querySelector('.popup').getBoundingClientRect().toJSON(),
    ]);
    expect(popup.bottom).toBeLessThanOrEqual(field.top);
    expect(popup.height).toBeGreaterThan(100);
    expect(Math.round(popup.width)).toBe(Math.round(field.width));
  });
});

test.describe('options and search', () => {
  test('options can be set as an array; changes to the <option> children are picked up', async ({ page, mount }) => {
    await mount(BASIC);
    const cb = page.locator('gc-combobox');
    await cb.evaluate((el) => { el.querySelector('option').textContent = 'Green apple'; });
    await inner(page).click();
    await expect.poll(async () => (await list(page)).labels[0]).toBe('Green apple');
    await cb.evaluate((el) => { el.options = [{ value: 1, label: 'One' }, 'Two', { value: 3, label: 'Three', disabled: true }]; });
    expect((await list(page)).labels).toEqual(['One', 'Two', 'Three']);
    expect(await cb.evaluate((el) => el.options)).toEqual([
      { value: '1', label: 'One', disabled: false },
      { value: 'Two', label: 'Two', disabled: false },
      { value: '3', label: 'Three', disabled: true },
    ]);
  });

  test('a value set before its options arrive gets its label when they do', async ({ page, mount }) => {
    await mount('<label for="cb">City</label> <gc-combobox id="cb" value="75"></gc-combobox>');
    const cb = page.locator('gc-combobox');
    await expect(inner(page)).toHaveValue('75');
    await cb.evaluate((el) => { el.options = [{ value: '75', label: 'Paris' }]; });
    await expect(inner(page)).toHaveValue('Paris');
    expect(await cb.evaluate((el) => el.selectedOption)).toEqual({ value: '75', label: 'Paris', disabled: false });
  });

  test('remote search: search event after search-delay, loading message, results replace the options without losing the text', async ({ page, mount }) => {
    await mount('<label for="cb">City</label> <gc-combobox id="cb" filter="none" search-delay="50"></gc-combobox>');
    const events = await recordEvents(page);
    const cb = page.locator('gc-combobox');
    await inner(page).focus();
    await page.keyboard.type('par');
    await expect.poll(events).toEqual(['search:par']);
    await cb.evaluate((el) => { el.loading = true; });
    expect((await list(page)).message).toBe('Loading…');
    expect(await cb.evaluate((el) => el.shadowRoot.querySelector('[role="listbox"]').getAttribute('aria-busy'))).toBe('true');
    await cb.evaluate((el) => { el.options = [{ value: '75', label: 'Paris' }, { value: '12', label: 'Parigné' }]; el.loading = false; });
    await expect(inner(page)).toHaveValue('par');
    expect(await list(page)).toMatchObject({ labels: ['Paris', 'Parigné'], active: 'Paris', message: '' });
    await page.keyboard.press('Enter');
    expect(await cb.evaluate((el) => [el.value, el.text])).toEqual(['75', 'Paris']);
  });
});

test.describe('readonly and disabled', () => {
  test('readonly and disabled fields do not open', async ({ page, mount }) => {
    await mount(`<gc-combobox aria-label="A" readonly value="apple">${FRUITS}</gc-combobox>`);
    await inner(page).click();
    await page.keyboard.press('ArrowDown');
    expect((await list(page)).open).toBe(false);
    await page.locator('gc-combobox').evaluate((el) => { el.readOnly = false; el.disabled = true; });
    await expect(inner(page)).toBeDisabled();
  });
});
