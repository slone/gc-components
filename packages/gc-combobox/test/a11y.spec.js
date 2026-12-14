import AxeBuilder from '@axe-core/playwright';
import { test, expect, BASIC, FRUITS, inner, list } from './fixtures.js';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('ARIA combobox pattern', () => {
  test('the field is a named combobox that controls a named listbox', async ({ page, mount }) => {
    await mount(`${BASIC}
      <gc-combobox id="l" aria-label="Colour"><option>Red</option></gc-combobox>
      <span id="t">Vegetable</span><gc-combobox id="lb" aria-labelledby="t"><option>Leek</option></gc-combobox>`);
    await expect(page.getByRole('combobox', { name: 'Fruit' })).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('combobox', { name: 'Colour' })).toHaveAttribute('aria-autocomplete', 'list');
    await expect(page.getByRole('combobox', { name: 'Vegetable' })).toHaveCount(1);
    await inner(page, '#cb').click();
    await expect(page.getByRole('combobox', { name: 'Fruit' })).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('listbox', { name: 'Fruit' })).toBeVisible();
    await expect(page.getByRole('option')).toHaveCount(6);
    await expect(page.getByRole('option', { name: 'Blueberry' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('aria-activedescendant and aria-selected follow the highlighted option', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    const id = await inner(page).getAttribute('aria-activedescendant');
    await expect(page.getByRole('option', { name: 'Apricot' })).toHaveAttribute('id', id);
    await expect(page.getByRole('option', { selected: true })).toHaveText('Apricot');
    await page.keyboard.press('Escape');
    await expect(inner(page)).not.toHaveAttribute('aria-activedescendant');
  });

  test('the number of results is announced once typing pauses, in the page language', async ({ page, mount }) => {
    await mount(BASIC, { lang: 'fr' });
    const status = page.locator('gc-combobox').locator('[role="status"]');
    await inner(page).focus();
    await page.keyboard.type('ap');
    await expect(status).toHaveText('2 résultats');
    await page.keyboard.type('r');
    await expect(status).toHaveText('1 résultat');
    await page.keyboard.type('z');
    await expect(status).toHaveText('Aucun résultat');
    expect((await list(page)).message).toBe('Aucun résultat');
  });

  test('no ARIA attribute is added to the light DOM; :state(open) follows the list', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).click();
    expect(await page.locator('gc-combobox').evaluate((el) => el.getAttributeNames().sort())).toEqual(['id']);
    const supported = await page.evaluate(() => CSS.supports('selector(:state(open))'));
    test.skip(!supported, 'CustomStateSet / :state() not supported by this browser');
    await expect(page.locator('gc-combobox:state(open)')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('gc-combobox:state(open)')).toHaveCount(0);
  });
});

test.describe('axe', () => {
  test('no WCAG violation, light and dark, open and invalid', async ({ page, mount }) => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await mount(`
        <style>:root { color-scheme: light dark; } body { background: Canvas; color: CanvasText; }</style>
        <form>
          <label for="req">Required</label> <gc-combobox id="req" required placeholder="Choose…">${FRUITS}</gc-combobox>
          ${BASIC}
          <gc-combobox aria-label="Off" disabled value="apple">${FRUITS}</gc-combobox>
        </form>`);
      await inner(page, '#req').focus();
      await page.keyboard.type('x');
      await page.keyboard.press('Tab');
      await inner(page, '#cb').focus();
      await page.keyboard.type('a');
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(results.violations.map((v) => `${colorScheme}: ${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    }
  });
});
