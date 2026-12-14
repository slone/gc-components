import { test, expect, BASIC, inner, boxes, recordEvents } from './fixtures.js';

test.describe('typing', () => {
  test('characters fill the boxes one by one; events input, complete, change', async ({ page, mount }) => {
    await mount(BASIC);
    const events = await recordEvents(page);
    await page.keyboard.press('Tab');
    expect(await boxes(page)).toEqual({ text: '······', active: [0] });
    await page.keyboard.type('12');
    expect(await boxes(page)).toEqual({ text: '12····', active: [2] });
    await page.keyboard.type('3456');
    expect(await page.locator('gc-otp-input').evaluate((el) => [el.value, el.complete])).toEqual(['123456', true]);
    // Full: the caret shows on the last box, and more typing is ignored.
    expect((await boxes(page)).active).toEqual([5]);
    await page.keyboard.type('7');
    expect((await boxes(page)).text).toBe('123456');
    await page.keyboard.press('Tab');
    expect(await events()).toEqual([
      'input:1', 'input:12', 'input:123', 'input:1234', 'input:12345', 'input:123456', 'complete:123456', 'change:123456',
    ]);
  });

  test('characters that are not allowed are ignored', async ({ page, mount }) => {
    await mount(BASIC);
    const events = await recordEvents(page);
    await inner(page).focus();
    await page.keyboard.type('1a-2 é3');
    expect(await page.locator('gc-otp-input').evaluate((el) => el.value)).toBe('123');
    expect(await events()).toEqual(['input:1', 'input:12', 'input:123']);
  });

  test('alphanumeric mode and pattern', async ({ page, mount }) => {
    await mount('<gc-otp-input mode="alphanumeric" length="4"></gc-otp-input><gc-otp-input id="hex" pattern="[0-9A-F]" length="4"></gc-otp-input>');
    await inner(page, 'gc-otp-input:first-of-type').focus();
    await page.keyboard.type('a-B9cz');
    expect(await page.locator('gc-otp-input').first().evaluate((el) => el.value)).toBe('aB9c');
    await inner(page, '#hex').focus();
    await page.keyboard.type('1aFG2E');
    expect(await page.locator('#hex').evaluate((el) => el.value)).toBe('1F2E');
  });

  test('Backspace goes back one box', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    await page.keyboard.type('123');
    await page.keyboard.press('Backspace');
    expect(await boxes(page)).toEqual({ text: '12····', active: [2] });
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    expect(await boxes(page)).toEqual({ text: '······', active: [0] });
  });

  test('arrows, Home and End move between boxes; typing replaces the character', async ({ page, mount }) => {
    await mount(BASIC.replace('<gc-otp-input', '<gc-otp-input value="123456"'));
    await inner(page).focus();
    await page.keyboard.press('Home');
    expect((await boxes(page)).active).toEqual([0]);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    expect((await boxes(page)).active).toEqual([2]);
    await page.keyboard.type('9');
    expect(await boxes(page)).toEqual({ text: '129456', active: [3] });
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    expect((await boxes(page)).active).toEqual([1]);
    await page.keyboard.press('End');
    expect((await boxes(page)).active).toEqual([5]);
  });

  test('the right arrow stops after the last character', async ({ page, mount }) => {
    await mount(BASIC.replace('<gc-otp-input', '<gc-otp-input value="12"'));
    await inner(page).focus();
    expect((await boxes(page)).active).toEqual([2]);
    await page.keyboard.press('ArrowRight');
    expect((await boxes(page)).active).toEqual([2]);
  });

  test('a click selects the box under the pointer, or the first empty one', async ({ page, mount }) => {
    await mount(BASIC.replace('<gc-otp-input', '<gc-otp-input value="1234"'));
    const box = (i) => page.locator('gc-otp-input').evaluate((el, i) => {
      const r = el.shadowRoot.querySelectorAll('.box')[i].getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, i);
    let p = await box(1);
    await page.mouse.click(p.x, p.y);
    expect((await boxes(page)).active).toEqual([1]);
    await page.keyboard.type('7');
    expect((await boxes(page)).text).toBe('1734··');
    p = await box(5);
    await page.mouse.click(p.x, p.y);
    expect((await boxes(page)).active).toEqual([4]);
  });
});

test.describe('paste', () => {
  const paste = (page, text) => page.locator('gc-otp-input input').evaluate((input, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    // Firefox ignores the clipboardData of the ClipboardEvent constructor:
    // attach the DataTransfer as an own property.
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, composed: true });
    Object.defineProperty(event, 'clipboardData', { value: data });
    input.dispatchEvent(event);
  }, text);

  test('a whole code fills every box, whatever surrounds it', async ({ page, mount }) => {
    await mount(BASIC.replace('<gc-otp-input', '<gc-otp-input value="99"'));
    const events = await recordEvents(page);
    await inner(page).focus();
    await paste(page, 'Your code: 123-456');
    expect(await boxes(page)).toEqual({ text: '123456', active: [5] });
    expect(await events()).toEqual(['input:123456', 'complete:123456']);
  });

  test('a part of a code is inserted at the caret', async ({ page, mount }) => {
    await mount(BASIC.replace('<gc-otp-input', '<gc-otp-input value="12"'));
    await inner(page).focus();
    await paste(page, '34');
    expect(await boxes(page)).toEqual({ text: '1234··', active: [4] });
  });

  test('full-width digits are converted', async ({ page, mount }) => {
    await mount(BASIC);
    await inner(page).focus();
    await paste(page, '１２３４５６');
    expect(await page.locator('gc-otp-input').evaluate((el) => el.value)).toBe('123456');
  });
});

test.describe('autofill', () => {
  test('a value set in the field at once (SMS autofill, password manager) is cleaned and completes', async ({ page, mount }) => {
    await mount(BASIC);
    const events = await recordEvents(page);
    await inner(page).evaluate((input) => {
      input.value = '654 321';
      input.dispatchEvent(new InputEvent('input', { inputType: 'insertReplacementText', bubbles: true, composed: true }));
    });
    expect(await events()).toEqual(['input:654321', 'complete:654321']);
  });
});

test.describe('look', () => {
  test('masked shows bullets; group-size adds separators; placeholder fills empty boxes', async ({ page, mount }) => {
    await mount('<gc-otp-input masked value="1234" length="4" aria-label="PIN"></gc-otp-input><gc-otp-input id="g" group-size="3" placeholder="○" value="12" aria-label="Code"></gc-otp-input>');
    expect((await boxes(page, 'gc-otp-input:first-of-type')).text).toBe('••••');
    expect(await inner(page, 'gc-otp-input:first-of-type').getAttribute('type')).toBe('password');
    const g = await page.locator('#g').evaluate((el) => ({
      separators: el.shadowRoot.querySelectorAll('[part=separator]').length,
      placeholders: [...el.shadowRoot.querySelectorAll('.placeholder')].map((p) => p.textContent).join(''),
    }));
    expect(g).toEqual({ separators: 1, placeholders: '○○○○' });
  });

  test('length changes the number of boxes and truncates the value', async ({ page, mount }) => {
    await mount(BASIC.replace('<gc-otp-input', '<gc-otp-input value="123456"'));
    await page.locator('gc-otp-input').evaluate((el) => { el.length = 4; });
    expect(await boxes(page)).toMatchObject({ text: '1234' });
    expect(await page.locator('gc-otp-input').evaluate((el) => el.value)).toBe('1234');
  });

  test('disabled and readonly', async ({ page, mount }) => {
    await mount('<gc-otp-input disabled aria-label="A"></gc-otp-input><gc-otp-input readonly value="123" aria-label="B"></gc-otp-input>');
    expect(await inner(page, 'gc-otp-input[disabled]').isDisabled()).toBe(true);
    await inner(page, 'gc-otp-input[readonly]').focus();
    await page.keyboard.type('45');
    expect(await page.locator('gc-otp-input[readonly]').evaluate((el) => el.value)).toBe('123');
  });
});
