import { test, expect, clipboard, copied, execCalls, a11y, shadowText, recordEvents, recorded } from './fixtures.js';

test.describe('what is copied', () => {
  test('its own text, trimmed', async ({ page, mount }) => {
    await mount('<gc-copy-button>\n  ABC-123-XYZ\n</gc-copy-button>');
    await page.locator('gc-copy-button').click();
    await expect.poll(() => copied(page)).toEqual(['ABC-123-XYZ']);
  });

  test('the value attribute rather than the text', async ({ page, mount }) => {
    await mount('<gc-copy-button value="https://example.com/i/42">Copy the link</gc-copy-button>');
    await page.locator('gc-copy-button').click();
    await expect.poll(() => copied(page)).toEqual(['https://example.com/i/42']);
  });

  test('for: the value of a form field, or the text of another element', async ({ page, mount }) => {
    await mount(`
      <input id="token" value="s3cr3t">
      <gc-copy-button id="a" for="token">Copy the token</gc-copy-button>
      <pre id="code">  npm install gc-copy-button\n</pre>
      <gc-copy-button id="b" for="code" aria-label="Copy the command"></gc-copy-button>
      <gc-copy-button id="c" for="nothing-here">Copy</gc-copy-button>`);
    await page.fill('#token', 'edited');
    await page.click('#a');
    await page.click('#b');
    await page.click('#c');
    await expect.poll(() => copied(page)).toEqual(['edited', 'npm install gc-copy-button', '']);
  });

  test('for: inside a shadow root, the id is looked up in that root', async ({ page, mount }) => {
    await mount('<div id="host"></div>');
    await page.evaluate(() => {
      const root = document.getElementById('host').attachShadow({ mode: 'open' });
      root.innerHTML = '<span id="x">inner</span><gc-copy-button for="x">Copy</gc-copy-button>';
    });
    await page.locator('#host gc-copy-button').click();
    await expect.poll(() => copied(page)).toEqual(['inner']);
  });

  test('textToCopy and the htmlFor property', async ({ page, mount }) => {
    await mount('<span id="s">from span</span><gc-copy-button>own</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect(await el.evaluate((e) => e.textToCopy)).toBe('own');
    expect(await el.evaluate((e) => { e.htmlFor = 's'; return [e.getAttribute('for'), e.textToCopy, e.target.id]; }))
      .toEqual(['s', 'from span', 's']);
    expect(await el.evaluate((e) => { e.value = 'v'; return e.textToCopy; })).toBe('v');
    expect(await el.evaluate((e) => { e.value = null; e.htmlFor = ''; return [e.hasAttribute('value'), e.hasAttribute('for'), e.textToCopy]; }))
      .toEqual([false, false, 'own']);
  });
});

test.describe('activation', () => {
  test('Enter and Space copy; Space does not scroll and copies on release', async ({ page, mount }) => {
    await mount('<div style="height:300vh"><gc-copy-button>K</gc-copy-button></div>');
    const el = page.locator('gc-copy-button');
    await el.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => copied(page)).toEqual(['K']);

    await page.keyboard.down(' ');
    expect(await copied(page)).toEqual(['K']);
    await page.keyboard.up(' ');
    await expect.poll(() => copied(page)).toEqual(['K', 'K']);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('a held Enter key copies once', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    await page.locator('gc-copy-button').focus();
    await page.keyboard.down('Enter');
    await page.locator('gc-copy-button').dispatchEvent('keydown', { key: 'Enter', repeat: true });
    await page.keyboard.up('Enter');
    await page.waitForTimeout(50);
    expect(await copied(page)).toEqual(['K']);
  });

  test('Enter does not submit the surrounding form', async ({ page, mount }) => {
    await mount('<form onsubmit="window.__submitted = true; return false"><input name="a"><gc-copy-button>K</gc-copy-button></form>');
    await page.locator('gc-copy-button').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => copied(page)).toEqual(['K']);
    expect(await page.evaluate(() => window.__submitted ?? false)).toBe(false);
  });

  test('selecting part of the text with the mouse does not copy', async ({ page, mount }) => {
    await mount('<p><gc-copy-button style="font-size:30px">long enough text</gc-copy-button></p>');
    const box = await page.locator('gc-copy-button').boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + 4, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, y, { steps: 5 });
    await page.mouse.up();
    expect(await page.evaluate(() => getSelection().toString().length)).toBeGreaterThan(0);
    await page.waitForTimeout(50);
    expect(await copied(page)).toEqual([]);
  });

  test('disabled: no copy, not focusable, aria-disabled', async ({ page, mount }) => {
    await mount('<gc-copy-button disabled>K</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect(await el.getAttribute('tabindex')).toBeNull();
    expect((await a11y(el)).ariaDisabled).toBe('true');
    await el.click({ force: true });
    expect(await el.evaluate((e) => e.copy())).toBe(false);
    expect(await copied(page)).toEqual([]);

    await el.evaluate((e) => { e.disabled = false; });
    expect(await el.getAttribute('tabindex')).toBe('0');
    expect((await a11y(el)).ariaDisabled).toBeNull();
  });

  test('a tabindex set by the page is kept', async ({ page, mount }) => {
    await mount('<gc-copy-button tabindex="-1">K</gc-copy-button>');
    expect(await page.locator('gc-copy-button').getAttribute('tabindex')).toBe('-1');
  });

  test('copy() resolves to true and fires copy-success', async ({ page, mount }) => {
    await mount('<gc-copy-button id="k">K</gc-copy-button>');
    await recordEvents(page);
    expect(await page.locator('gc-copy-button').evaluate((e) => e.copy())).toBe(true);
    expect(await recorded(page)).toEqual([{ type: 'copy-success', target: 'k', text: 'K', bubbles: true, composed: true }]);
  });
});

test.describe('fallback and errors', () => {
  test('without the Clipboard API, a selected textarea and execCommand("copy")', async ({ page, mount }) => {
    await mount('<gc-copy-button>legacy text</gc-copy-button><button id="other">other</button>');
    await clipboard(page, { api: 'missing' });
    const el = page.locator('gc-copy-button');
    await el.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => execCalls(page)).toEqual([{ command: 'copy', text: 'legacy text' }]);
    expect(await a11y(el)).toMatchObject({ states: ['copied'] });
    // The textarea is gone and the focus is back on the button.
    expect(await el.evaluate((e) => [e.shadowRoot.querySelector('textarea'), document.activeElement === e])).toEqual([null, true]);
  });

  test('when writeText is refused, the fallback is tried', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    await clipboard(page, { api: 'reject' });
    await recordEvents(page);
    await page.locator('gc-copy-button').click();
    await expect.poll(() => recorded(page)).toEqual([{ type: 'copy-success', target: 'gc-copy-button', text: 'K', bubbles: true, composed: true }]);
    expect((await execCalls(page)).map((c) => c.text)).toEqual(['K']);
  });

  test('when both fail: copy-error, error state and message', async ({ page, mount }) => {
    await mount('<gc-copy-button feedback-duration="300">K</gc-copy-button>');
    await clipboard(page, { api: 'reject', exec: false });
    await recordEvents(page);
    const el = page.locator('gc-copy-button');
    expect(await el.evaluate((e) => e.copy())).toBe(false);
    expect(await recorded(page)).toEqual([{ type: 'copy-error', target: 'gc-copy-button', text: 'K', error: 'NotAllowedError', bubbles: true, composed: true }]);
    expect((await a11y(el)).states).toEqual(['error']);
    expect(await shadowText(el, 'tooltip')).toBe('Copy failed');
    await expect.poll(() => shadowText(el, 'status')).toBe('Copy failed');
    await expect.poll(async () => (await a11y(el)).states).toEqual([]);
  });
});

test.describe('feedback', () => {
  test('copied state, tooltip and live region, then back to rest', async ({ page, mount }) => {
    await mount('<gc-copy-button feedback-duration="400">K</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect(await shadowText(el, 'tooltip')).toBe('Copy');
    expect(await shadowText(el, 'status')).toBe('');
    await el.click();
    await expect.poll(async () => (await a11y(el)).states).toEqual(['copied']);
    expect(await shadowText(el, 'tooltip')).toBe('Copied!');
    await expect.poll(() => shadowText(el, 'status')).toBe('Copied!');
    await expect.poll(async () => (await a11y(el)).states, { timeout: 3000 }).toEqual([]);
    expect(await shadowText(el, 'tooltip')).toBe('Copy');
    expect(await shadowText(el, 'status')).toBe('');
  });

  test('a second copy restarts the feedback and is announced again', async ({ page, mount }) => {
    await mount('<gc-copy-button feedback-duration="1500">K</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    await el.click();
    await expect.poll(() => shadowText(el, 'status')).toBe('Copied!');
    await page.waitForTimeout(1000);
    // Record every text the live region takes: the empty step lasts only 50 ms,
    // too short to be read reliably from the test once the click returns.
    await el.evaluate((e) => {
      const status = e.shadowRoot.querySelector('.status');
      window.__statusTexts = [];
      new MutationObserver(() => window.__statusTexts.push(status.textContent))
        .observe(status, { childList: true, characterData: true, subtree: true });
    });
    await el.click();
    // Emptied, then filled again: a change that screen readers announce.
    await expect.poll(() => page.evaluate(() => window.__statusTexts)).toEqual(['', 'Copied!']);
    // More than 1500 ms after the first click, well under 1500 ms after the second: still shown.
    await page.waitForTimeout(600);
    expect((await a11y(el)).states).toEqual(['copied']);
  });

  test('feedbackDuration property, default 2000', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect(await el.evaluate((e) => e.feedbackDuration)).toBe(2000);
    expect(await el.evaluate((e) => { e.feedbackDuration = 50; return [e.getAttribute('feedback-duration'), e.feedbackDuration]; })).toEqual(['50', 50]);
    expect(await el.evaluate((e) => { e.setAttribute('feedback-duration', 'oops'); return e.feedbackDuration; })).toBe(2000);
  });

  test('French texts from the closest lang, updated when lang changes', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>', { lang: 'fr-CA' });
    const el = page.locator('gc-copy-button');
    expect(await shadowText(el, 'tooltip')).toBe('Copier');
    expect((await a11y(el)).ariaLabel).toBe('Copier K');
    await el.click();
    await expect.poll(() => shadowText(el, 'status')).toBe('Copié !');
    await page.evaluate(() => { document.documentElement.lang = 'en'; });
    await expect.poll(async () => (await a11y(el)).ariaLabel).toBe('Copy K');
  });

  test('registerMessages adds a language', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>', { lang: 'de' });
    const el = page.locator('gc-copy-button');
    expect(await shadowText(el, 'tooltip')).toBe('Copy');
    await page.evaluate(() => customElements.get('gc-copy-button').registerMessages('de', { copy: 'Kopieren', copied: 'Kopiert!' }));
    expect(await shadowText(el, 'tooltip')).toBe('Kopieren');
    expect((await a11y(el)).ariaLabel).toBe('Kopieren K');
  });
});

test.describe('icon', () => {
  test('after the text by default, before it with icon="start", hidden with icon="none"', async ({ page, mount }) => {
    await mount('<gc-copy-button style="font-size:20px">text</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    const iconFirst = () => el.evaluate((e) => e.shadowRoot.firstElementChild.classList.contains('icon'));
    const iconWidth = () => el.evaluate((e) => e.shadowRoot.querySelector('.icon').getBoundingClientRect().width);
    expect(await iconFirst()).toBe(false);
    expect(await iconWidth()).toBeGreaterThan(10);
    await el.evaluate((e) => { e.icon = 'start'; });
    expect(await iconFirst()).toBe(true);
    await el.evaluate((e) => { e.icon = 'none'; });
    expect(await iconWidth()).toBe(0);
    expect(await el.evaluate((e) => { e.setAttribute('icon', 'bogus'); return e.icon; })).toBe('end');
  });

  test('icon-only: state and minimum target size of 24 × 24 px', async ({ page, mount }) => {
    await mount('<gc-copy-button value="x" style="font-size:12px"></gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect((await a11y(el)).states).toContain('icon-only');
    const box = await el.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
    await el.evaluate((e) => { e.textContent = 'now with text'; });
    await expect.poll(async () => (await a11y(el)).states).toEqual([]);
  });

  test('custom icons through slots', async ({ page, mount }) => {
    await mount('<gc-copy-button>K<span slot="icon" id="mine">⧉</span></gc-copy-button>');
    expect(await page.locator('#mine').evaluate((e) => e.assignedSlot?.name)).toBe('icon');
  });
});
