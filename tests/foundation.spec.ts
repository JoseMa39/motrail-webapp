import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const width of [320, 390, 768, 1024, 1440]) {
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
      page.getByRole('heading', { name: '¡Hola, Álex!' }),
    ).toBeVisible()
    await expect(page.getByText('En reparación', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('main').getByText('Taller Horizonte'),
    ).toBeVisible()
    await expect(page.getByText('Vehículos activos')).toBeVisible()
    const pending = page.getByRole('region', {
      name: 'Presupuestos por aprobar',
    })
    await expect(pending.getByText('PRE-2026-1042')).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: 'Presupuestos aprobados recientemente' })
        .getByText('PRE-2026-1040'),
    ).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: 'Vehículos listos para recoger' })
        .getByText('DEMO-04'),
    ).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: 'Actividad reciente' })
        .locator('time')
        .first(),
    ).toHaveAttribute('datetime', '2026-12-10T11:00:00+01:00')
    await expect(page.getByText(/315,50\s€/)).toBeVisible()
    await expect(pending.getByText(/10 dic 2026.*10:15/)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
    await page.getByRole('link', { name: 'Nuevo presupuesto' }).click()
    await expect(page).toHaveURL('/quotations/new')
    await expect(
      page.getByRole('heading', { name: 'Nuevo presupuesto' }),
    ).toBeVisible()
    await expect(page.getByRole('main')).toBeFocused()
    await expect(
      page.getByRole('link', { name: 'Presupuestos', exact: true }),
    ).toHaveAttribute('aria-current', 'page')
    await page.getByRole('link', { name: 'Inicio' }).click()
    const register = page.getByRole('link', { name: 'Registrar vehículo' })
    await expect(register).toHaveAccessibleName('Registrar vehículo')
    await register.click()
    await expect(page).toHaveURL('/vehicles/new')
    await expect(
      page.getByRole('heading', { name: 'Registrar vehículo' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Inicio' }).click()
    const voice = page.getByRole('link', { name: 'Presupuesto por voz' })
    await expect(voice).toHaveAccessibleName('Presupuesto por voz Próximamente')
    await voice.click()
    await expect(page).toHaveURL('/quotations/new/voice')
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

test('mobile metrics precede the primary action and stay above the bottom navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const metric = page.getByText('Vehículos activos', { exact: true })
  const action = page.getByRole('link', { name: 'Nuevo presupuesto' })
  const navigation = page.getByRole('navigation', {
    name: 'Navegación principal',
  })
  await expect(metric).toBeVisible()
  expect((await metric.boundingBox())!.y).toBeLessThan(
    (await action.boundingBox())!.y,
  )
  const { y, height } = (await action.boundingBox())!
  expect(y + height).toBeLessThan((await navigation.boundingBox())!.y)

  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  )
  const lastEvent = page
    .getByRole('region', { name: 'Actividad reciente' })
    .getByRole('listitem')
    .last()
  const last = (await lastEvent.boundingBox())!
  expect(last.y + last.height).toBeLessThan((await navigation.boundingBox())!.y)
})
