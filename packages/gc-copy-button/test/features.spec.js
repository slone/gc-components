import { test, expect, clipboard, copied, items, execCalls, a11y, recordEvents, recorded } from './fixtures.js';

const PNG = [0x89, 0x50, 0x4e, 0x47]; // "\x89PNG"
const RED_DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

test.describe('format="html"', () => {
  test('its own content as HTML, with a plain-text version', async ({ page, mount }) => {
    await mount('<gc-copy-button format="html"><b>Bold</b> and <a href="https://example.com/">link</a><span slot="icon">⧉</span></gc-copy-button>');
    await page.locator('gc-copy-button').click();
    await expect.poll(() => items(page)).toEqual([{
      'text/html': '<b>Bold</b> and <a href="https://example.com/">link</a>',
      'text/plain': 'Bold and link',
    }]);
    expect(await copied(page)).toEqual([]);
  });

  test('for: the HTML of another element; value: an HTML string', async ({ page, mount }) => {
    await mount(`
      <div id="card"><h3>Title</h3><p>Some <em>text</em></p></div>
      <gc-copy-button id="a" format="html" for="card">Copy the card</gc-copy-button>
      <gc-copy-button id="b" format="html" value="&lt;i&gt;hi&lt;/i&gt; there">Copy</gc-copy-button>`);
    await page.click('#a');
    await page.click('#b');
    await expect.poll(() => items(page)).toHaveLength(2);
    const [card, value] = await items(page);
    expect(card['text/html']).toBe('<h3>Title</h3><p>Some <em>text</em></p>');
    expect(card['text/plain'].replace(/\s+/g, ' ')).toBe('Title Some text');
    expect(value).toEqual({ 'text/html': '<i>hi</i> there', 'text/plain': 'hi there' });
    expect(await page.locator('#b').evaluate((e) => [e.htmlToCopy, e.textToCopy])).toEqual(['<i>hi</i> there', 'hi there']);
  });

  test('without the Clipboard API: the copy event carries the HTML', async ({ page, mount }) => {
    await mount('<gc-copy-button format="html"><b>B</b>c</gc-copy-button>');
    await clipboard(page, { api: 'missing' });
    await page.locator('gc-copy-button').click();
    await expect.poll(() => execCalls(page)).toEqual([{ command: 'copy', text: 'Bc', html: '<b>B</b>c', plain: 'Bc' }]);
  });
});

test.describe('format="image"', () => {
  test('a <canvas> named by for, as PNG', async ({ page, mount }) => {
    await mount(`
      <canvas id="c" width="20" height="10"></canvas>
      <gc-copy-button format="image" for="c" aria-label="Copy the chart"></gc-copy-button>`);
    await page.evaluate(() => { const ctx = document.getElementById('c').getContext('2d'); ctx.fillStyle = 'red'; ctx.fillRect(0, 0, 20, 10); });
    await recordEvents(page);
    await page.locator('gc-copy-button').click();
    await expect.poll(() => items(page)).toHaveLength(1);
    const [item] = await items(page);
    expect(Object.keys(item)).toEqual(['image/png']);
    expect(item['image/png'].head).toEqual(PNG);
    expect(item['image/png'].size).toBeGreaterThan(50);
    expect((await recorded(page))[0]).toMatchObject({ type: 'copy-success', text: '' });
  });

  test('its own <img> (name from alt), an inline <svg>, an image URL', async ({ page, mount }) => {
    await mount(`
      <gc-copy-button id="img" format="image"><img src="${RED_DOT}" alt="Red dot" width="16" height="16"></gc-copy-button>
      <gc-copy-button id="svg" format="image"><svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg></gc-copy-button>
      <gc-copy-button id="url" format="image" value="${RED_DOT}">Copy the dot</gc-copy-button>`);
    expect((await a11y(page.locator('#img'))).ariaLabel).toBe('Copy Red dot');
    expect((await a11y(page.locator('#svg'))).ariaLabel).toBe('Copy image');
    await page.click('#img');
    await expect.poll(() => items(page)).toHaveLength(1);
    await page.click('#svg');
    await expect.poll(() => items(page)).toHaveLength(2);
    await page.click('#url');
    await expect.poll(() => items(page)).toHaveLength(3);
    for (const item of await items(page)) expect(item['image/png'].head).toEqual(PNG);
  });

  test('no image to copy: copy-error', async ({ page, mount }) => {
    await mount('<gc-copy-button format="image" for="nothing">Copy</gc-copy-button>');
    await recordEvents(page);
    await page.locator('gc-copy-button').click();
    await expect.poll(() => recorded(page)).toEqual([expect.objectContaining({ type: 'copy-error', error: 'NotFoundError' })]);
    expect((await a11y(page.locator('gc-copy-button'))).states).toEqual(['error']);
  });

  test('without clipboard.write: copy-error NotSupportedError, no fallback', async ({ page, mount }) => {
    await mount(`<gc-copy-button format="image" value="${RED_DOT}">Copy</gc-copy-button>`);
    await clipboard(page, { api: 'missing' });
    await recordEvents(page);
    await page.locator('gc-copy-button').click();
    await expect.poll(() => recorded(page)).toEqual([expect.objectContaining({ type: 'copy-error', error: 'NotSupportedError' })]);
    expect(await execCalls(page)).toEqual([]);
  });

  test('format property: text by default, unknown values fall back to text', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect(await el.evaluate((e) => e.format)).toBe('text');
    expect(await el.evaluate((e) => { e.format = 'IMAGE'; return e.format; })).toBe('image');
    expect(await el.evaluate((e) => { e.format = 'bitmap'; return e.format; })).toBe('text');
  });
});

test.describe('masked', () => {
  test('shows the first 4 characters and bullets, copies the whole text, hides it from the name', async ({ page, mount }) => {
    await mount('<gc-copy-button masked>sk_live_51HxQ2e</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect(await el.evaluate((e) => e.textContent)).toBe('sk_live_51HxQ2e'); // light DOM unchanged
    expect(await el.evaluate((e) => e.shadowRoot.querySelector('.masked').textContent)).toBe('sk_l••••••••');
    expect(await el.evaluate((e) => getComputedStyle(e.shadowRoot.querySelector('.text')).display)).toBe('none');
    expect((await a11y(el)).ariaLabel).toBe('Copy hidden value');
    await el.click();
    await expect.poll(() => copied(page)).toEqual(['sk_live_51HxQ2e']);
  });

  test('masked="2", with value, and in French', async ({ page, mount }) => {
    await mount('<gc-copy-button masked="2" value="ABCDEFG"></gc-copy-button>', { lang: 'fr' });
    const el = page.locator('gc-copy-button');
    expect(await el.evaluate((e) => e.shadowRoot.querySelector('.masked').textContent)).toBe('AB••••••••');
    expect((await a11y(el)).ariaLabel).toBe('Copier la valeur masquée');
    expect((await a11y(el)).states).toEqual([]); // not icon-only: the bullets are shown
    expect(await el.evaluate((e) => { e.masked = false; return [e.hasAttribute('masked'), e.shadowRoot.querySelector('.masked').textContent]; }))
      .toEqual([false, '']);
  });
});

test.describe('keyboard: Ctrl+C / ⌘C', () => {
  test('copies when the button has the focus', async ({ page, mount, browserName }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    await page.locator('gc-copy-button').focus();
    await page.keyboard.press(browserName === 'webkit' ? 'Meta+c' : 'Control+c');
    await expect.poll(() => copied(page)).toEqual(['K']);
  });

  test('leaves a text selection to the browser', async ({ page, mount }) => {
    await mount('<p id="p">Some text</p><gc-copy-button>K</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    await el.focus();
    await page.evaluate(() => getSelection().selectAllChildren(document.getElementById('p')));
    const prevented = await el.evaluate((e) => {
      const ev = new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true, cancelable: true });
      e.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(prevented).toBe(false);
    expect(await copied(page)).toEqual([]);
  });
});

test.describe('tooltip', () => {
  const isOpen = (el) => el.evaluate((e) => {
    const tip = e.shadowRoot.querySelector('.tooltip');
    return tip.matches('[popover]') ? tip.matches(':popover-open') : tip.classList.contains('open');
  });

  test('hidden at rest, shown after a short hover, hidden when the pointer leaves', async ({ page, mount }) => {
    await mount('<p style="margin-top:100px"><gc-copy-button>K</gc-copy-button></p><p id="away">away</p>');
    const el = page.locator('gc-copy-button');
    expect(await isOpen(el)).toBe(false);
    await el.hover();
    expect(await isOpen(el)).toBe(false); // not yet: 400 ms delay
    await expect.poll(() => isOpen(el)).toBe(true);
    await page.locator('#away').hover();
    await expect.poll(() => isOpen(el)).toBe(false);
  });

  test('shown at once after a copy, then hidden; Escape dismisses it', async ({ page, mount }) => {
    await mount('<p style="margin-top:100px"><gc-copy-button feedback-duration="300">K</gc-copy-button></p>');
    const el = page.locator('gc-copy-button');
    await el.focus();
    await page.keyboard.press('Enter');
    expect(await isOpen(el)).toBe(true);
    await page.keyboard.press('Escape');
    expect(await isOpen(el)).toBe(false);
  });

  test('in the top layer, above the element, or below it at the top of the viewport', async ({ page, mount }) => {
    await mount(`
      <gc-copy-button id="top">at the top</gc-copy-button>
      <div style="overflow:hidden; height:40px; margin-top:120px"><gc-copy-button id="clipped">clipped container</gc-copy-button></div>`);
    const supported = await page.evaluate(() => Object.hasOwn(HTMLElement.prototype, 'popover'));
    test.skip(!supported, 'Popover API not supported');
    const place = async (id) => {
      const el = page.locator(`#${id}`);
      await el.evaluate((e) => e.copy());
      return el.evaluate((e) => {
        const tip = e.shadowRoot.querySelector('.tooltip').getBoundingClientRect();
        const host = e.getBoundingClientRect();
        return { below: tip.top >= host.bottom, above: tip.bottom <= host.top, visible: tip.width > 0 };
      });
    };
    expect(await place('top')).toEqual({ below: true, above: false, visible: true });
    // Not clipped by the overflow: hidden container: it is in the top layer.
    expect(await place('clipped')).toEqual({ below: false, above: true, visible: true });
  });
});

test.describe('details', () => {
  test('elements in the icon slots are not copied', async ({ page, mount }) => {
    await mount('<gc-copy-button>K<span slot="icon">⧉</span></gc-copy-button>');
    const el = page.locator('gc-copy-button');
    expect((await a11y(el)).ariaLabel).toBe('Copy K');
    await el.click();
    await expect.poll(() => copied(page)).toEqual(['K']);
  });

  test('a ring pulses after a copy, except with reduced motion', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    const el = page.locator('gc-copy-button');
    await el.click();
    await expect.poll(() => el.evaluate((e) => e.getAnimations().length)).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(700);
    await el.click();
    await page.waitForTimeout(50);
    expect(await el.evaluate((e) => e.getAnimations().length)).toBe(0);
  });
});

test.describe('format="svg"', () => {
  const ICON = '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 12h16"/></svg>';

  test('the source code of its own <svg>, with the namespace', async ({ page, mount }) => {
    await mount(`<gc-copy-button format="svg">${ICON}</gc-copy-button>`);
    const el = page.locator('gc-copy-button');
    expect((await a11y(el)).ariaLabel).toBe('Copy SVG code');
    await el.click();
    await expect.poll(() => copied(page)).toHaveLength(1);
    const [code] = await copied(page);
    // Attribute order differs between browsers.
    expect(code).toMatch(/^<svg [^>]*><path d="M4 12h16"\/><\/svg>$/);
    expect(code).toContain(' xmlns="http://www.w3.org/2000/svg"');
    expect(code).toContain(' viewBox="0 0 24 24"');
  });

  test('for: an <svg> or the <svg> inside an element; value: SVG code', async ({ page, mount }) => {
    await mount(`
      <figure id="fig">${ICON}</figure>
      <gc-copy-button id="a" format="svg" for="fig">Copy the icon</gc-copy-button>
      <gc-copy-button id="b" format="svg" value="&lt;svg/&gt;">Copy</gc-copy-button>`);
    await page.click('#a');
    await page.click('#b');
    await expect.poll(() => copied(page)).toHaveLength(2);
    const [a, b] = await copied(page);
    expect(a).toMatch(/^<svg [^>]*><path d="M4 12h16"\/><\/svg>$/);
    expect(a).toContain(' xmlns="http://www.w3.org/2000/svg"');
    expect(b).toBe('<svg/>');
    expect((await a11y(page.locator('#a'))).ariaLabel).toBe('Copy the icon');
  });

  test('also as image/svg+xml where the browser accepts it', async ({ page, mount }) => {
    await mount(`<gc-copy-button format="svg">${ICON}</gc-copy-button>`);
    await clipboard(page, { svg: true });
    await page.locator('gc-copy-button').click();
    await expect.poll(() => items(page)).toHaveLength(1);
    const [item] = await items(page);
    expect(Object.keys(item).sort()).toEqual(['image/svg+xml', 'text/plain']);
    expect(item['image/svg+xml']).toBe(item['text/plain']);
    expect(item['text/plain']).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  test('French name', async ({ page, mount }) => {
    await mount(`<gc-copy-button format="svg">${ICON}</gc-copy-button>`, { lang: 'fr' });
    expect((await a11y(page.locator('gc-copy-button'))).ariaLabel).toBe('Copier le code SVG');
  });
});

test.describe('copy-request event', () => {
  test('fired before the copy with what will be copied; listeners may change it', async ({ page, mount }) => {
    await mount('<gc-copy-button value="https://example.com/a">Copy the link</gc-copy-button>');
    await page.evaluate(() => document.addEventListener('copy-request', (e) => {
      window.__request = { ...e.detail, cancelable: e.cancelable, bubbles: e.bubbles, composed: e.composed };
      e.detail.text += '?ref=share';
    }));
    await recordEvents(page);
    await page.locator('gc-copy-button').click();
    await expect.poll(() => copied(page)).toEqual(['https://example.com/a?ref=share']);
    expect(await page.evaluate(() => window.__request)).toEqual({
      format: 'text', text: 'https://example.com/a', cancelable: true, bubbles: true, composed: true,
    });
    expect((await recorded(page))[0]).toMatchObject({ type: 'copy-success', text: 'https://example.com/a?ref=share' });
  });

  test('preventDefault() cancels: nothing copied, no feedback, no event, copy() resolves to false', async ({ page, mount }) => {
    await mount('<gc-copy-button>K</gc-copy-button>');
    await page.evaluate(() => document.addEventListener('copy-request', (e) => e.preventDefault()));
    await recordEvents(page);
    const el = page.locator('gc-copy-button');
    expect(await el.evaluate((e) => e.copy())).toBe(false);
    await el.click();
    await page.waitForTimeout(100);
    expect(await copied(page)).toEqual([]);
    expect(await recorded(page)).toEqual([]);
    expect((await a11y(el)).states).toEqual([]);
  });

  test('html and image: the HTML and the image source can be replaced', async ({ page, mount }) => {
    await mount(`
      <gc-copy-button id="h" format="html"><b>old</b></gc-copy-button>
      <canvas id="c" width="4" height="4"></canvas>
      <gc-copy-button id="i" format="image" for="nothing">Copy</gc-copy-button>`);
    await page.evaluate(() => document.addEventListener('copy-request', (e) => {
      if (e.detail.format === 'html') Object.assign(e.detail, { html: '<i>new</i>', text: 'new' });
      if (e.detail.format === 'image') e.detail.source = document.getElementById('c');
    }));
    await page.click('#h');
    await page.click('#i');
    await expect.poll(() => items(page)).toHaveLength(2);
    const [html, image] = await items(page);
    expect(html).toEqual({ 'text/html': '<i>new</i>', 'text/plain': 'new' });
    expect(image['image/png'].head).toEqual(PNG);
  });
});
