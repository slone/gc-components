import { test, expect } from './fixtures.js';

const FORM = `
  <form>
    <label for="a">Code</label> <gc-otp-input id="a" name="code" value="123"></gc-otp-input>
    <label for="b">PIN</label> <gc-otp-input id="b" name="pin" length="4" required></gc-otp-input>
    <button>Send</button>
  </form>`;

const entries = (page) => page.locator('form').evaluate((f) => [...new FormData(f)]);
const validity = (page, sel) => page.locator(sel).evaluate((el) => ({
  valid: el.checkValidity(),
  valueMissing: el.validity.valueMissing,
  tooShort: el.validity.tooShort,
  message: el.validationMessage,
}));

test.describe('form association', () => {
  test('submits name=value', async ({ page, mount }) => {
    await mount(FORM);
    expect(await entries(page)).toEqual([['code', '123'], ['pin', '']]);
    await page.locator('#b').evaluate((el) => { el.value = '9876'; });
    expect(await entries(page)).toEqual([['code', '123'], ['pin', '9876']]);
  });

  test('required: valueMissing; an incomplete code: tooShort; messages in the page language', async ({ page, mount }) => {
    await mount(FORM);
    expect(await validity(page, '#b')).toEqual({ valid: false, valueMissing: true, tooShort: false, message: 'Please enter the code.' });
    expect(await validity(page, '#a')).toEqual({ valid: false, valueMissing: false, tooShort: true, message: 'Please enter all 6 digits of the code.' });
    await page.locator('form').evaluate((f) => { f.lang = 'fr-CA'; });
    expect((await validity(page, '#a')).message).toBe('Veuillez saisir les 6 chiffres du code.');
    await page.locator('#a').evaluate((el) => { el.mode = 'alphanumeric'; });
    expect((await validity(page, '#a')).message).toBe('Veuillez saisir les 6 caractères du code.');
    await page.locator('#a').evaluate((el) => { el.value = '123456'; });
    expect((await validity(page, '#a')).valid).toBe(true);
  });

  test('registerMessages adds a language; setCustomValidity wins', async ({ page, mount }) => {
    await mount(FORM, { lang: 'de' });
    await page.evaluate(() => customElements.get('gc-otp-input').registerMessages('de', { valueMissing: 'Bitte Code eingeben.' }));
    expect((await validity(page, '#b')).message).toBe('Bitte Code eingeben.');
    await page.locator('#b').evaluate((el) => el.setCustomValidity('Wrong code'));
    expect(await page.locator('#b').evaluate((el) => [el.validity.customError, el.validationMessage])).toEqual([true, 'Wrong code']);
  });

  test('form.reset() restores the value attribute', async ({ page, mount }) => {
    await mount(FORM);
    await page.locator('#a').evaluate((el) => { el.value = '999999'; });
    await page.locator('form').evaluate((f) => f.reset());
    expect(await page.locator('#a').evaluate((el) => [el.value, el.defaultValue])).toEqual(['123', '123']);
  });

  test('a disabled fieldset disables the field and removes it from the form data', async ({ page, mount }) => {
    await mount(`<form><fieldset disabled><gc-otp-input name="c" value="1" aria-label="Code"></gc-otp-input></fieldset></form>`);
    expect(await page.locator('gc-otp-input input').isDisabled()).toBe(true);
    expect(await entries(page)).toEqual([]);
  });

  test('a <label> click focuses the field', async ({ page, mount }) => {
    await mount(FORM);
    await page.locator('label[for=b]').click();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('b');
  });

  test('Enter submits the form; the invalid state shows after a submission attempt', async ({ page, mount }) => {
    await mount(FORM);
    await page.locator('form').evaluate((f) => f.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = true; }));
    const supported = await page.evaluate(() => CSS.supports('selector(:state(invalid))'));
    await page.locator('#b').focus();
    await page.keyboard.press('Enter');
    // #a and #b are invalid: the browser refuses to submit.
    expect(await page.evaluate(() => window.__submitted ?? false)).toBe(false);
    if (supported) expect(await page.locator('gc-otp-input:state(invalid)').count()).toBe(2);
    expect(await page.locator('#b input').getAttribute('aria-invalid')).toBe('true');

    await page.locator('#a').evaluate((el) => { el.value = '123456'; });
    await page.locator('#b').focus();
    await page.keyboard.type('1234');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => window.__submitted ?? false)).toBe(true);
    if (supported) expect(await page.locator('gc-otp-input:state(invalid)').count()).toBe(0);
  });

  test('autosubmit submits once the code is complete, unless complete is canceled', async ({ page, mount }) => {
    await mount(`<form><gc-otp-input name="c" length="4" autosubmit aria-label="Code"></gc-otp-input></form>`);
    await page.locator('form').evaluate((f) => f.addEventListener('submit', (e) => { e.preventDefault(); window.__submits = (window.__submits ?? 0) + 1; }));
    await page.locator('gc-otp-input').focus();
    await page.keyboard.type('123');
    expect(await page.evaluate(() => window.__submits ?? 0)).toBe(0);
    await page.keyboard.type('4');
    expect(await page.evaluate(() => window.__submits ?? 0)).toBe(1);

    await page.locator('gc-otp-input').evaluate((el) => el.addEventListener('complete', (e) => e.preventDefault()));
    await page.keyboard.press('Backspace');
    await page.keyboard.type('5');
    expect(await page.evaluate(() => window.__submits ?? 0)).toBe(1);
  });

  test('the history does not restore an expired code', async ({ page, mount }) => {
    await mount(FORM);
    await page.locator('#a').evaluate((el) => el.formStateRestoreCallback('999999', 'restore'));
    expect(await page.locator('#a').evaluate((el) => el.value)).toBe('123');
  });
});
