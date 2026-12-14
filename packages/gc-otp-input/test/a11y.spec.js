import AxeBuilder from '@axe-core/playwright';
import { test, expect, BASIC, inner } from './fixtures.js';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('accessible name and description', () => {
  const nameOf = (page, sel) => inner(page, sel).evaluate((i) => [i.getAttribute('aria-label'), i.getRootNode().getElementById(i.getAttribute('aria-describedby'))?.textContent]);

  test('from <label for>, aria-label, aria-labelledby, else a default name', async ({ page, mount }) => {
    await mount(`${BASIC}
      <gc-otp-input id="l" aria-label="PIN" length="4"></gc-otp-input>
      <span id="t">Backup code</span><gc-otp-input id="lb" aria-labelledby="t" mode="alphanumeric" length="8"></gc-otp-input>
      <gc-otp-input id="none"></gc-otp-input>`);
    expect(await nameOf(page, '#otp')).toEqual(['Verification code', '6-digit code']);
    expect(await nameOf(page, '#l')).toEqual(['PIN', '4-digit code']);
    expect(await nameOf(page, '#lb')).toEqual(['Backup code', '8-character code']);
    expect(await nameOf(page, '#none')).toEqual(['Verification code', '6-digit code']);
    await page.evaluate(() => { document.documentElement.lang = 'fr'; });
    await page.locator('#none').evaluate((el) => el.setAttribute('lang', 'fr'));
    expect(await nameOf(page, '#none')).toEqual(['Code de vérification', 'Code à 6 chiffres']);
  });

  test('the field is a single textbox; the boxes are hidden from assistive technologies', async ({ page, mount }) => {
    await mount(BASIC);
    await expect(page.getByRole('textbox')).toHaveCount(1);
    await expect(page.getByRole('textbox', { name: 'Verification code' })).toHaveAttribute('autocomplete', 'one-time-code');
    await expect(page.getByRole('textbox')).toHaveAttribute('inputmode', 'numeric');
    expect(await page.locator('gc-otp-input').evaluate((el) => el.shadowRoot.querySelector('.boxes').getAttribute('aria-hidden'))).toBe('true');
  });

  test('no ARIA attribute is added to the light DOM', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    await page.keyboard.type('12');
    expect(await page.locator('gc-otp-input').evaluate((el) => el.getAttributeNames().sort())).toEqual(['id']);
  });

  test(':state(complete) follows the value', async ({ page, mount }) => {
    await mount(BASIC);
    const supported = await page.evaluate(() => CSS.supports('selector(:state(complete))'));
    test.skip(!supported, 'CustomStateSet / :state() not supported by this browser');
    await expect(page.locator('gc-otp-input:state(complete)')).toHaveCount(0);
    await page.locator('gc-otp-input').evaluate((el) => { el.value = '123456'; });
    await expect(page.locator('gc-otp-input:state(complete)')).toHaveCount(1);
  });
});

test.describe('axe', () => {
  test('no WCAG violation, light and dark, focused and invalid', async ({ page, mount }) => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await mount(`
        <style>:root { color-scheme: light dark; } body { background: Canvas; color: CanvasText; }</style>
        <form>
          ${BASIC}
          <gc-otp-input aria-label="PIN" length="4" masked value="12"></gc-otp-input>
          <gc-otp-input aria-label="Code" group-size="3" placeholder="○" value="123456"></gc-otp-input>
          <gc-otp-input aria-label="Off" disabled></gc-otp-input>
        </form>`);
      await inner(page, '#otp').focus();
      await page.keyboard.type('12');
      await page.keyboard.press('Tab');
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(results.violations.map((v) => `${colorScheme}: ${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    }
  });
});
