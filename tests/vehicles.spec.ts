import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const vehicleKey = 'motrail:vehicles:horizonte-demo:v1'
const fixtureVin = 'ZZZ00000000000001'
const demoPlate = 'ZZ-TEST-02'

async function openOptional(page: Page) {
  await page
    .getByText('Datos opcionales', { exact: true })
    .filter({ visible: true })
    .click()
}

async function openVehicleList(page: Page) {
  await page.getByRole('link', { name: 'Volver a vehículos' }).click()
  await expect(
    page.getByRole('heading', { name: 'Vehículos', exact: true }),
  ).toBeVisible()
}

test('registers, searches, edits, archives and restores a vehicle across reloads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/vehicles')
  await page
    .getByRole('searchbox', { name: 'Buscar vehículos' })
    .fill('de mo-02')
  await expect(
    page.getByRole('link', { name: 'SEAT Ibiza DEMO-02' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Toyota Yaris DEMO-03' }),
  ).not.toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar vehículos' }).clear()
  await page.getByLabel('Estado en el taller').selectOption('inRepair')
  await expect(
    page.getByRole('link', { name: 'SEAT Ibiza DEMO-02' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Toyota Yaris DEMO-03' }),
  ).not.toBeVisible()
  await page.getByRole('link', { name: 'Registrar vehículo' }).click()
  await expect(page.getByLabel('País de matriculación')).toHaveValue('ES')
  await page.getByLabel('País de matriculación').selectOption('FR')
  await page.getByLabel('Matrícula', { exact: true }).fill(demoPlate)
  await page.getByRole('searchbox', { name: 'Buscar marca' }).fill('skoda')
  await page
    .getByLabel('Marca', { exact: true })
    .selectOption({ label: 'Škoda' })
  await page.getByRole('searchbox', { name: 'Buscar modelo' }).fill('oct')
  await page
    .getByLabel('Modelo', { exact: true })
    .selectOption({ label: 'Octavia' })
  await openOptional(page)
  await page.getByLabel('Número de bastidor (VIN)').fill(fixtureVin)
  await page.getByLabel('Kilometraje (km)', { exact: true }).fill('1200')
  await page.getByLabel('Año de fabricación').fill('2019')
  await page.getByLabel('Notas del taller').fill('Revisión de demostración')
  await page.getByRole('button', { name: 'Guardar vehículo' }).click()
  await expect(
    page.getByRole('heading', { name: 'Škoda Octavia' }),
  ).toBeVisible()
  const details = page.url()
  expect(details).toMatch(/\/vehicles\/[0-9a-f-]{36}$/)
  await page.reload()
  await expect(page.getByText('Revisión de demostración')).toBeVisible()
  await expect(page.getByText('Francia', { exact: true })).toBeVisible()

  await openVehicleList(page)
  await page
    .getByRole('searchbox', { name: 'Buscar vehículos' })
    .fill(fixtureVin.toLowerCase())
  await page.getByRole('link', { name: `Škoda Octavia ${demoPlate}` }).click()
  await expect(page).toHaveURL(details)
  await page.getByRole('link', { name: 'Editar vehículo' }).click()
  await page.getByLabel('Matrícula', { exact: true }).fill('ZZ-EDIT-02')
  await page.getByRole('button', { name: 'Guardar vehículo' }).click()
  await expect(page).toHaveURL(details)
  await expect(
    page.getByText('ZZ-EDIT-02', { exact: true }).first(),
  ).toBeVisible()

  await page.getByLabel('Kilometraje (km)', { exact: true }).fill('900')
  await page.getByRole('button', { name: 'Registrar kilometraje' }).click()
  await expect(page.getByRole('alert')).toContainText(
    'inferior a una lectura anterior',
  )
  await page.getByRole('button', { name: 'Confirmar lectura' }).click()
  const history = page.getByRole('region', { name: 'Historial de kilometraje' })
  await expect(history.getByText('900 km')).toBeVisible()
  await expect(history.getByText('1200 km')).toBeVisible()
  await page.reload()
  await expect(history.getByText('900 km')).toBeVisible()
  await expect(history.getByText('1200 km')).toBeVisible()

  await page.getByRole('button', { name: 'Archivar vehículo' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(
    page.getByRole('button', { name: 'Archivar vehículo' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Archivar vehículo' }).click()
  await page.getByRole('button', { name: 'Confirmar archivo' }).click()
  await expect(
    page.getByRole('button', { name: 'Restaurar vehículo' }),
  ).toBeVisible()
  await openVehicleList(page)
  await expect(
    page.getByRole('link', { name: 'Škoda Octavia ZZ-EDIT-02' }),
  ).toHaveCount(0)
  await page.getByLabel('Estado del registro').selectOption('archived')
  await page.getByRole('link', { name: 'Škoda Octavia ZZ-EDIT-02' }).click()
  await page.getByRole('button', { name: 'Restaurar vehículo' }).click()
  await expect(
    page.getByRole('button', { name: 'Archivar vehículo' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Inicio' }).click()
  await expect(
    page.getByText('Vehículos activos', { exact: true }).locator('..'),
  ).toContainText('5')
})

test('validates required fields, dependent catalogue selection and duplicate identifiers', async ({
  page,
}) => {
  await page.goto('/vehicles/new')
  const save = page.getByRole('button', { name: 'Guardar vehículo' })
  await save.click()
  await expect(page.getByLabel('Matrícula', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  )
  await page.getByLabel('Matrícula', { exact: true }).fill('de mo.01')
  const make = page.getByLabel('Marca', { exact: true })
  const model = page.getByLabel('Modelo', { exact: true })
  await make.selectOption({ label: 'SEAT' })
  await model.selectOption({ label: 'Ibiza' })
  await make.selectOption({ label: 'Renault' })
  await expect(model).toHaveValue('')
  await expect(model.getByRole('option', { name: 'Ibiza' })).toHaveCount(0)
  await model.selectOption({ label: 'Kangoo' })
  await save.click()
  await expect(
    page.getByText(/Ya hay un vehículo con esta matrícula/),
  ).toBeVisible()
  await page.getByLabel('Matrícula', { exact: true }).fill('DEMO-FALLBACK')
  await make.selectOption('manual')
  await page.getByLabel('Nombre de la marca').fill('Marca de prueba')
  await page.getByLabel('Nombre del modelo').fill('Modelo de prueba')
  await openOptional(page)
  await page.getByLabel('Número de bastidor (VIN)').fill('invalid')
  await save.click()
  await expect(
    page.getByText(/Introduce un VIN de 17 caracteres/),
  ).toBeVisible()
  await page.getByLabel('Número de bastidor (VIN)').fill(fixtureVin)
  await save.click()
  await expect(
    page.getByRole('heading', { name: 'Marca de prueba Modelo de prueba' }),
  ).toBeVisible()
  await page.goto('/vehicles/new')
  await expect(
    make.getByRole('option', { name: 'Marca de prueba' }),
  ).toHaveCount(0)
  await page.getByLabel('Matrícula', { exact: true }).fill('DEMO-NEW')
  await make.selectOption({ label: 'Renault' })
  await model.selectOption('manual')
  await page.getByLabel('Nombre del modelo').fill('Modelo ausente')
  await openOptional(page)
  await page.getByLabel('Número de bastidor (VIN)').fill(fixtureVin)
  await save.click()
  await expect(page.getByText(/Ya hay un vehículo con este VIN/)).toBeVisible()
  await page.getByLabel('Número de bastidor (VIN)').clear()
  await save.click()
  await expect(
    page.getByRole('heading', { name: 'Renault Modelo ausente' }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Renault Modelo ausente' }),
  ).toBeVisible()
})

test('archives a seeded vehicle out of active dashboard projections while retaining history', async ({
  page,
}) => {
  await page.goto('/')
  const activeCounter = page
    .getByText('Vehículos activos', { exact: true })
    .locator('..')
  await expect(activeCounter).toContainText('4')
  await page.getByRole('link', { name: 'Vehículos', exact: true }).click()
  await page.getByRole('link', { name: 'Škoda Octavia DEMO-04' }).click()
  await page.getByRole('button', { name: 'Archivar vehículo' }).click()
  await page.getByRole('button', { name: 'Confirmar archivo' }).click()
  await expect(
    page.getByRole('button', { name: 'Restaurar vehículo' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Inicio' }).click()
  await expect(activeCounter).toContainText('3')
  await expect(
    page.getByRole('region', { name: 'Vehículos listos para recoger' }),
  ).toContainText('No hay vehículos listos para recoger.')
  await expect(
    page.getByRole('region', { name: 'Actividad reciente' }),
  ).toContainText('Škoda Octavia')
})

test('keeps damaged storage intact and makes the temporary session visible', async ({
  page,
}) => {
  await page.addInitScript(
    (key) => localStorage.setItem(key, '{invalid'),
    vehicleKey,
  )
  await page.goto('/vehicles')
  await expect(page.getByRole('status')).toContainText(
    'se perderán al recargar',
  )
  const key = page.getByRole('link', { name: 'SEAT Ibiza DEMO-02' })
  await key.click()
  await page.getByRole('link', { name: 'Editar vehículo' }).click()
  await page.getByLabel('Matrícula', { exact: true }).fill('TEMP-DEMO')
  await page.getByRole('button', { name: 'Guardar vehículo' }).click()
  await expect(
    page.getByText('TEMP-DEMO', { exact: true }).first(),
  ).toBeVisible()
  expect(
    await page.evaluate((key) => localStorage.getItem(key), vehicleKey),
  ).toBe('{invalid')
  await page.reload()
  await expect(page.getByText('DEMO-02', { exact: true }).first()).toBeVisible()
})

for (const [width, colorScheme] of [
  [320, 'dark'],
  [1440, 'light'],
] as const) {
  test(`vehicle screens fit and pass automated accessibility checks at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 880 })
    await page.emulateMedia({ colorScheme })
    for (const [path, heading] of [
      ['/vehicles', 'Vehículos'],
      ['/vehicles/new', 'Registrar vehículo'],
      ['/vehicles/8c7fd272-091a-4f4a-9b76-704af1c6c901', 'Renault Kangoo'],
    ]) {
      await page.goto(path)
      await expect(
        page.getByRole('heading', { name: heading, exact: true }),
      ).toBeVisible()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width)
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations).toEqual([])
    }
  })
}
