import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('admin session, pagination, rejected save, retry, confirmation and logout', async ({ page }) => {
  const password = readFileSync(process.env['TEST_ADMIN_FILE']!, 'utf8').trim();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  page.on('console', message => {
    if (/content security policy/i.test(message.text())) errors.push('CSP violation');
  });
  await page.goto('/users/create');
  await expect(page).toHaveURL(/auth\/login$/);
  await expect(page.locator('.login form')).toHaveCSS('display', 'grid');
  await page.getByLabel('Login do usuário').fill('admin');
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  const rows = page.locator('tbody tr');
  const tableFont = await page.getByRole('cell').first().evaluate(cell => getComputedStyle(cell).fontFamily);
  const pageSize = page.getByRole('combobox', { name: 'Por página' });
  await expect(page.getByText('Por página', { exact: true })).toHaveCSS('font-family', tableFont);
  await expect(page.getByRole('status')).toHaveCSS('font-family', tableFont);
  await expect(pageSize.getByText('20')).toHaveCSS('font-family', tableFont);
  await pageSize.press('Enter');
  await expect(page.getByRole('option', { name: '10' })).toHaveCSS('font-family', tableFont);
  await pageSize.press('Escape');

  const logins = new Set<string>();
  for (const [pageIndex, count] of [20, 20, 5].entries()) {
    if (pageIndex) {
      const previous = await rows.first().textContent() as string;
      await page.getByRole('button', { name: 'Próxima página' }).click();
      await expect(rows.first()).not.toHaveText(previous);
    }
    await expect(rows).toHaveCount(count);
    await expect(page.locator('.list')).toHaveAttribute('aria-busy', 'false');
    for (const login of await rows.locator('td:nth-child(2)').allTextContents()) logins.add(login);
  }
  expect(logins.size).toBe(45);
  await page.getByRole('link', { name: 'Novo usuário' }).click();
  await page.setViewportSize({ width: 375, height: 760 });
  await expect(page.locator('.editor')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await expect(page.getByText('Remover')).toHaveCount(0);
  await page.getByLabel('Nome completo').fill('Cadastro de teste');
  const login = page.getByLabel(/Login do usuário/);
  await login.fill('admin');
  const value = randomBytes(18).toString('hex');
  await page.getByLabel('Senha', { exact: true }).fill(value);
  await page.getByLabel('Confirmação da senha').fill(value);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('alert')).toContainText('Login já cadastrado');
  await expect(page.getByLabel('Nome completo')).toHaveValue('Cadastro de teste');
  await login.fill('testebr');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('link', { name: 'Cadastro de teste' }).click();
  await expect(page).toHaveURL(/users\/edit\/testebr$/);
  await expect(page.getByLabel('Nome completo')).toHaveValue('Cadastro de teste');
  await page.reload();
  await expect(page.getByLabel('Nome completo')).toHaveValue('Cadastro de teste');
  await page.getByRole('button', { name: 'Remover' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Remover' }).click();
  await page.getByRole('button', { name: 'Confirmar remoção' }).click();
  await expect(page.getByRole('heading', { name: 'Usuários' })).toBeVisible();
  await expect(page.getByText('Cadastro de teste')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/auth\/login$/);
  await page.goBack();
  await expect(page).toHaveURL(/auth\/login$/);
  expect(errors).toEqual([]);
});
