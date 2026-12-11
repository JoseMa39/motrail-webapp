import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const width of [390, 768, 1440]) {
  test(`dashboard and quotation navigation fit at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const externalRequests: string[] = []
    page.on('request', (request) => {
      if (!request.url().startsWith('http://127.0.0.1:4173/'))
        externalRequests.push(request.url())
    })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES')
    await expect(
      page.getByRole('heading', { name: 'Resumen del taller' }),
    ).toBeVisible()
    await expect(page.getByText('En reparación')).toBeVisible()
    await expect(page.getByText(/315,50\s€/)).toBeVisible()
    await expect(page.getByText(/10 dic 2026/)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
    await page.getByRole('link', { name: 'Nuevo presupuesto' }).click()
    await expect(page).toHaveURL('/presupuestos/nuevo')
    await expect(
      page.getByRole('heading', { name: 'Próximamente' }),
    ).toBeVisible()
    await expect(page.getByRole('main')).toBeFocused()
    await expect(
      page.getByRole('link', { name: 'Presupuestos', exact: true }),
    ).toHaveAttribute('aria-current', 'page')
    expect(externalRequests).toEqual([])
  })
}

test('opens, closes and follows the mobile menu by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('link', { name: 'Ir al contenido' }),
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  const more = page.getByRole('button', { name: 'Más' })
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menu')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  await page.keyboard.press('Escape')
  await expect(more).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Home')
  await expect(page.getByRole('menuitem', { name: 'Clientes' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible()
  await expect(more).toHaveAttribute('data-current', 'true')
})

test('applies light, dark and system themes and persists only theme', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/')
  const theme = page.getByRole('combobox', { name: 'Tema' })
  const root = page.locator('html')
  await expect(theme).toHaveValue('system')
  await expect(root).toHaveCSS('color-scheme', 'dark')
  await theme.selectOption('light')
  await expect(root).toHaveCSS('color-scheme', 'light')
  await page.reload()
  await expect(theme).toHaveValue('light')
  await theme.selectOption('dark')
  await expect(root).toHaveCSS('color-scheme', 'dark')
  await theme.selectOption('system')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveCSS('color-scheme', 'light')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([
    'motrail-theme',
  ])
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`dashboard passes automated accessibility checks in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: 'Actividad reciente' }),
    ).toBeVisible()
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations).toEqual([])
  })
}
