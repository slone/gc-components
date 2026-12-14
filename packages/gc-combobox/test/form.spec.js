import { test, expect, FRUITS, inner } from './fixtures.js';

const FORM = `<form>
  <label for="cb">Fruit</label>
  <gc-combobox id="cb" name="fruit" required>${FRUITS}</gc-combobox>
  <button>Send</button>
</form>`;

const formValue = (page) => page.locator('form').evaluate((f) => Object.fromEntries(new FormData(f)));

test('submits the value of the chosen option, not its label', async ({ page, mount }) => {
  await mount(FORM);
  expect(await formValue(page)).toEqual({ fruit: '' });
  await inner(page).fill('cher');
  await page.keyboard.press('Enter');
  expect(await formValue(page)).toEqual({ fruit: 'cherry' });
});

test('required: valueMissing in English and French until an option is chosen', async ({ page, mount }) => {
  await mount(FORM);
  const cb = page.locator('gc-combobox');
  expect(await cb.evaluate((el) => [el.validity.valueMissing, el.validationMessage])).toEqual([true, 'Please select an item in the list.']);
  await cb.evaluate((el) => el.setAttribute('lang', 'fr-CA'));
  expect(await cb.evaluate((el) => el.validationMessage)).toBe('Veuillez sélectionner un élément dans la liste.');
  await cb.evaluate((el) => el.toggleAttribute('allow-custom'));
  expect(await cb.evaluate((el) => el.validationMessage)).toBe('Veuillez renseigner ce champ.');
  await cb.evaluate((el) => { el.value = 'apple'; });
  expect(await cb.evaluate((el) => el.checkValidity())).toBe(true);
});

test('submitting an empty required field shows the error state; Enter on a closed list submits', async ({ page, mount }) => {
  await mount(FORM);
  const cb = page.locator('gc-combobox');
  await page.locator('button').click();
  await expect(inner(page)).toHaveAttribute('aria-invalid', 'true');
  await page.locator('form').evaluate((f) => f.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = Object.fromEntries(new FormData(f)); }));
  await inner(page).fill('ban');
  await page.keyboard.press('Enter'); // chooses Banana
  expect(await page.evaluate(() => window.__submitted)).toBeUndefined();
  await page.keyboard.press('Enter'); // list closed: submits
  expect(await page.evaluate(() => window.__submitted)).toEqual({ fruit: 'banana' });
  await expect(inner(page)).not.toHaveAttribute('aria-invalid');
  expect(await cb.evaluate((el) => el.matches(':invalid'))).toBe(false);
});

test('default value from the value attribute or <option selected>; form.reset() restores it', async ({ page, mount }) => {
  await mount(`<form>
    <gc-combobox aria-label="A" name="a" value="banana">${FRUITS}</gc-combobox>
    <gc-combobox aria-label="B" name="b">${FRUITS.replace('value="cherry"', 'value="cherry" selected')}</gc-combobox>
  </form>`);
  expect(await formValue(page)).toEqual({ a: 'banana', b: 'cherry' });
  await expect(inner(page, '[name=b]')).toHaveValue('Cherry');
  await page.locator('[name=a]').evaluate((el) => { el.value = 'apple'; });
  await page.locator('[name=b]').evaluate((el) => { el.value = ''; });
  expect(await formValue(page)).toEqual({ a: 'apple', b: '' });
  await page.locator('form').evaluate((f) => f.reset());
  expect(await formValue(page)).toEqual({ a: 'banana', b: 'cherry' });
  await expect(inner(page, '[name=a]')).toHaveValue('Banana');
});

test('disabled and <fieldset disabled> leave the field out of the form', async ({ page, mount }) => {
  await mount(`<form><fieldset><gc-combobox aria-label="A" name="a" value="apple">${FRUITS}</gc-combobox></fieldset></form>`);
  expect(await formValue(page)).toEqual({ a: 'apple' });
  await page.locator('fieldset').evaluate((f) => { f.disabled = true; });
  expect(await formValue(page)).toEqual({});
  await expect(inner(page)).toBeDisabled();
});

test('setCustomValidity()', async ({ page, mount }) => {
  await mount(FORM);
  const cb = page.locator('gc-combobox');
  await cb.evaluate((el) => { el.value = 'apple'; el.setCustomValidity('Out of stock'); });
  expect(await cb.evaluate((el) => [el.checkValidity(), el.validationMessage])).toEqual([false, 'Out of stock']);
  await cb.evaluate((el) => el.setCustomValidity(''));
  expect(await cb.evaluate((el) => el.checkValidity())).toBe(true);
});
