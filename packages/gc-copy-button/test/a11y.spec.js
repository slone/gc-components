import AxeBuilder from '@axe-core/playwright';
import { test, expect, a11y } from './fixtures.js';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('ARIA through ElementInternals', () => {
  test('role button; name "Copy <text>" for its own text, else its text, else "Copy"', async ({ page, mount }) => {
    await mount(`
      <gc-copy-button id="own">  ABC
        123 </gc-copy-button>
      <gc-copy-button id="val" value="x">Copy the link</gc-copy-button>
      <gc-copy-button id="icon" value="x"></gc-copy-button>`);
    expect(await a11y(page.locator('#own'))).toMatchObject({ role: 'button', ariaLabel: 'Copy ABC 123', ariaDisabled: null });
    expect((await a11y(page.locator('#val'))).ariaLabel).toBe('Copy the link');
    expect((await a11y(page.locator('#icon'))).ariaLabel).toBe('Copy');
  });

  test('the name follows the content', async ({ page, mount }) => {
    await mount('<gc-copy-button>old</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    await el.evaluate((e) => { e.textContent = 'new'; });
    await expect.poll(async () => (await a11y(el)).ariaLabel).toBe('Copy new');
  });

  test('no ARIA attribute is added to the light DOM', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    expect(await page.locator('gc-copy-button').evaluate((el) => el.getAttributeNames())).toEqual(['tabindex']);
  });

  test('Chromium accessibility tree: button with the right name; aria-label wins', async ({ page, mount, browserName }) => {
    test.skip(browserName !== 'chromium', 'CDP accessibility tree: Chromium only');
    await mount(`
      <gc-copy-button>ABC-123</gc-copy-button>
      <gc-copy-button aria-label="Copy the order number">ABC-123</gc-copy-button>`);
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const buttons = nodes.filter((n) => n.role?.value === 'button' && !n.ignored).map((n) => n.name?.value);
    expect(buttons).toEqual(['Copy ABC-123', 'Copy the order number']);
    // The live region is in the tree too (a "status").
    expect(nodes.some((n) => n.role?.value === 'status')).toBe(true);
  });
});

test.describe('axe', () => {
  test('no WCAG violation, light and dark, at rest and after a copy', async ({ page, mount }) => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await mount(`
        <style>:root { color-scheme: light dark; } body { background: Canvas; color: CanvasText; }</style>
        <p>Order number: <gc-copy-button id="a">ABC-123</gc-copy-button></p>
        <p><gc-copy-button value="https://example.com" icon="start">Copy the link</gc-copy-button></p>
        <pre id="code">npm i gc-copy-button</pre>
        <gc-copy-button for="code" aria-label="Copy the command"></gc-copy-button>
        <gc-copy-button disabled>Disabled</gc-copy-button>`);
      await page.locator('#a').click();
      // A disabled control is exempt from the contrast rule (WCAG 1.4.3), but axe
      // cannot see the aria-disabled held by ElementInternals: it is excluded here.
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).exclude('gc-copy-button[disabled]').analyze();
      expect(results.violations.map((v) => `${colorScheme}: ${v.id}`)).toEqual([]);
    }
  });
});
