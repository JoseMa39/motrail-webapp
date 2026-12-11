import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {
  createCustomerRepository,
  customerStorageKey,
} from '../src/features/customers/repository'
import { newCustomer } from '../src/features/customers/domain'
import {
  createVehicleRepository,
  demoVehicleIds,
} from '../src/features/vehicles/repository'

const personId = '2490642e-6cc9-48e8-849c-644566ef58f1'
const businessId = '2490642e-6cc9-48e8-849c-644566ef58f2'
const fixtureVehicle = demoVehicleIds.van

test('validates, persists, edits and finds a business customer by contact details and plate', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/customers')
  await page.getByRole('link', { name: 'Nuevo cliente' }).click()
  const save = page.getByRole('button', {
    name: 'Guardar cliente',
    exact: true,
  })
  await expect(page.getByLabel('Tipo de cliente')).toHaveValue('individual')
  await save.click()
  await expect(page.getByLabel('Nombre completo')).toHaveAttribute(
    'aria-invalid',
    'true',
  )
  await page.getByLabel('Tipo de cliente').selectOption('business')
  await page.getByLabel('Razón social').fill('Flota Ficticia Álamo')
  await page.getByLabel('Teléfono').fill('abc')
  await page.getByLabel('Correo electrónico').fill('bad@')
  await save.click()
  await expect(page.getByLabel('Teléfono')).toHaveAttribute(
    'aria-invalid',
    'true',
  )
  await expect(page.getByLabel('Correo electrónico')).toHaveAttribute(
    'aria-invalid',
    'true',
  )
  await page.getByLabel('Teléfono').fill('+44 (0)20 0000 0000')
  await page.getByLabel('Correo electrónico').fill('flota@example.test')
  await page.getByLabel('Identificación fiscal (NIF)').fill('ZZ-FICTICIO-01')
  await page.getByLabel('Persona de contacto').fill('Contacto de flota')
  await page.getByLabel('Notas del taller').fill('Datos para una demostración')
  await page.getByText('Asociar vehículo', { exact: true }).click()
  await page
    .getByRole('searchbox', { name: 'Buscar vehículos' })
    .fill('demo.02')
  await page
    .getByLabel('Vehículo', { exact: true })
    .selectOption({ label: 'SEAT Ibiza · DEMO-02' })
  await save.click()
  await expect(
    page.getByRole('heading', { name: 'Flota Ficticia Álamo' }),
  ).toBeVisible()
  const details = page.url()
  expect(details).toMatch(/\/customers\/[a-f0-9-]{36}$/)
  await page.reload()
  await expect(
    page.getByText('Contacto de flota', { exact: true }),
  ).toBeVisible()
  await expect(
    page
      .getByRole('region', { name: 'Vehículos asociados' })
      .getByRole('link', { name: 'SEAT Ibiza · DEMO-02' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Editar cliente' }).click()
  await page.getByLabel('Razón social').fill('Flota Ficticia Álamo Norte')
  await save.click()
  await expect(page).toHaveURL(details)
  await expect(page.getByText('Datos para una demostración')).toBeVisible()
  await page.getByRole('link', { name: 'Volver a clientes' }).click()
  await page.getByLabel('Tipo de cliente').selectOption('business')
  const search = page.getByRole('searchbox', { name: 'Buscar clientes' })
  for (const term of [
    'alamo',
    '004402000000000',
    'FLOTA@EXAMPLE.TEST',
    'zz ficticio.01',
    'de mo-02',
  ]) {
    await search.fill(term)
    await expect(
      page.getByRole('link', { name: 'Flota Ficticia Álamo Norte' }),
    ).toBeVisible()
  }
  await search.fill('sin coincidencias')
  await expect(page.getByRole('status')).toContainText(
    'No hay clientes que coincidan',
  )
})

test('warns about duplicates and persists only after explicit confirmation', async ({
  page,
}) => {
  await page.goto('/customers/new')
  await page.getByLabel('Nombre completo').fill('Segundo cliente ficticio')
  await page.getByLabel('Correo electrónico').fill(' PARTICULAR@EXAMPLE.TEST ')
  await page
    .getByRole('button', { name: 'Guardar cliente', exact: true })
    .click()
  await expect(page.getByRole('alert')).toContainText(
    'Ya hay clientes con el mismo',
  )
  await expect(
    page.getByRole('link', { name: 'Cliente de demostración' }),
  ).toBeVisible()
  await expect(page).toHaveURL('/customers/new')
  await page.getByRole('button', { name: 'Guardar de todos modos' }).click()
  await expect(
    page.getByRole('heading', { name: 'Segundo cliente ficticio' }),
  ).toBeVisible()
  await page.reload()
  await expect(page.getByText('particular@example.test')).toBeVisible()
})

test('shares many-to-many links, replaces primary contact and preserves links on archive', async ({
  page,
}) => {
  await page.goto(`/customers/${personId}`)
  let panel = page.getByRole('region', { name: 'Vehículos asociados' })
  await panel
    .getByLabel('Vehículo', { exact: true })
    .selectOption({ label: 'Renault Kangoo · DEMO-01' })
  await panel.getByRole('button', { name: 'Asociar vehículo' }).click()
  await expect(
    panel.getByRole('link', { name: 'Renault Kangoo · DEMO-01' }),
  ).toBeVisible()
  await panel
    .getByLabel('Vehículo', { exact: true })
    .selectOption({ label: 'SEAT Ibiza · DEMO-02' })
  await panel.getByRole('button', { name: 'Asociar vehículo' }).click()
  await expect(
    panel.getByRole('link', { name: 'SEAT Ibiza · DEMO-02' }),
  ).toBeVisible()
  await panel
    .getByRole('listitem')
    .filter({ hasText: 'Renault Kangoo' })
    .getByRole('button', { name: 'Designar contacto principal' })
    .click()
  await expect(
    panel.getByText('Contacto principal', { exact: true }),
  ).toBeVisible()
  await panel.getByRole('link', { name: 'Renault Kangoo · DEMO-01' }).click()

  panel = page.getByRole('region', { name: 'Clientes asociados' })
  await expect(
    panel.getByRole('listitem').filter({ hasText: 'Cliente de demostración' }),
  ).toContainText('Contacto principal')
  await panel
    .getByRole('searchbox', { name: 'Buscar clientes' })
    .fill('empresa')
  await panel
    .getByLabel('Cliente', { exact: true })
    .selectOption({ label: 'Empresa de demostración' })
  await panel.getByRole('button', { name: 'Asociar cliente' }).click()
  const companyRow = panel
    .getByRole('listitem')
    .filter({ hasText: 'Empresa de demostración' })
  await companyRow
    .getByRole('button', { name: 'Designar contacto principal' })
    .click()
  await expect(companyRow).toContainText('Contacto principal')
  await expect(
    panel.getByText('Contacto principal', { exact: true }),
  ).toHaveCount(1)
  await page.reload()
  await expect(companyRow).toContainText('Contacto principal')
  await companyRow
    .getByRole('link', { name: 'Empresa de demostración' })
    .click()
  await page.getByRole('button', { name: 'Archivar cliente' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Confirmar archivo' })
    .click()
  await expect(
    page.getByRole('button', { name: 'Restaurar cliente' }),
  ).toBeVisible()
  const vehicles = page.getByRole('region', { name: 'Vehículos asociados' })
  await expect(
    vehicles.getByRole('link', { name: 'Renault Kangoo · DEMO-01' }),
  ).toBeVisible()
  await expect(
    vehicles.getByRole('button', { name: 'Asociar vehículo' }),
  ).toHaveCount(0)
  await page.getByRole('link', { name: 'Volver a clientes' }).click()
  await page.getByLabel('Estado del cliente').selectOption('archived')
  await page.getByRole('link', { name: 'Empresa de demostración' }).click()
  await page.getByRole('button', { name: 'Restaurar cliente' }).click()
  await expect(
    vehicles.getByText('Contacto principal', { exact: true }),
  ).toHaveCount(0)
  await vehicles.getByRole('link', { name: 'Renault Kangoo · DEMO-01' }).click()
  await expect(
    page.getByRole('button', { name: 'Archivar vehículo' }),
  ).toBeVisible()
  await companyRow.getByRole('button', { name: 'Quitar asociación' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Cancelar' })
    .click()
  await expect(companyRow).toBeVisible()
  await companyRow.getByRole('button', { name: 'Quitar asociación' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Quitar asociación' })
    .click()
  await expect(companyRow).toHaveCount(0)
  await page.reload()
  await expect(companyRow).toHaveCount(0)
  await expect(
    panel.getByRole('link', { name: 'Cliente de demostración' }),
  ).toBeVisible()
})

test('creates and links records in both contexts, returning to the initiating record', async ({
  page,
}) => {
  await page.goto(`/vehicles/${fixtureVehicle}`)
  await page.getByRole('link', { name: 'Crear y asociar cliente' }).click()
  await page.getByLabel('Nombre completo').fill('Cliente vinculado ficticio')
  await page.getByRole('button', { name: 'Guardar cliente' }).click()
  await expect(page).toHaveURL(`/vehicles/${fixtureVehicle}`)
  await page.getByRole('link', { name: 'Cliente vinculado ficticio' }).click()
  const customerPath = page.url()
  await page.getByRole('link', { name: 'Registrar y asociar vehículo' }).click()
  await page.getByLabel('Matrícula', { exact: true }).fill('F03-DEMO-01')
  await page
    .getByLabel('Marca', { exact: true })
    .selectOption({ label: 'Toyota' })
  await page
    .getByLabel('Modelo', { exact: true })
    .selectOption({ label: 'Yaris' })
  await page.getByRole('button', { name: 'Guardar vehículo' }).click()
  await expect(page).toHaveURL(customerPath)
  await expect(
    page.getByRole('link', { name: 'Toyota Yaris · F03-DEMO-01' }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('link', { name: 'Toyota Yaris · F03-DEMO-01' }),
  ).toBeVisible()
})

test('reports a partial save when the contextual customer is archived', async ({
  page,
}) => {
  await page.goto(`/customers/${businessId}`)
  await page.getByRole('button', { name: 'Archivar cliente' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Confirmar archivo' })
    .click()
  await expect(
    page.getByRole('button', { name: 'Restaurar cliente' }),
  ).toBeVisible()
  await page.goto(`/vehicles/new?customerId=${businessId}`)
  await page.getByLabel('Matrícula', { exact: true }).fill('F03-TEMP-01')
  await page
    .getByLabel('Marca', { exact: true })
    .selectOption({ label: 'Toyota' })
  await page
    .getByLabel('Modelo', { exact: true })
    .selectOption({ label: 'Yaris' })
  await page.getByRole('button', { name: 'Guardar vehículo' }).click()
  await expect(page).toHaveURL(`/customers/${businessId}`)
  await expect(page.getByRole('alert')).toContainText(
    'La asociación sigue pendiente',
  )
  await page.goto('/vehicles')
  await expect(
    page.getByRole('link', { name: 'Toyota Yaris F03-TEMP-01' }),
  ).toBeVisible()
})

test('excludes foreign workshops and duplicate links at the repository boundary', async () => {
  const values = new Map<string, string>()
  const storage = () => ({
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
  })
  const inventory = await createVehicleRepository(storage).load()
  const [ours, foreign] = inventory.records
  const repo = createCustomerRepository(storage, {
    async load() {
      return {
        records: [
          ours,
          {
            ...foreign,
            workshop: { ...foreign.workshop, workshopId: 'other-workshop' },
          },
        ],
        temporary: false,
      }
    },
  })
  const saved = await repo.save({
    ...newCustomer,
    name: 'Cliente del taller ficticio',
  })
  if (saved.kind !== 'saved') throw new Error('Expected local customer')
  const id = saved.customer.id
  expect(await repo.associate(id, foreign.workshop.id)).toBe('unavailable')
  expect(await repo.associate('foreign-customer', ours.workshop.id)).toBe(
    'unavailable',
  )
  expect(await repo.associate(id, ours.workshop.id)).toBe('saved')
  expect(await repo.associate(id, ours.workshop.id)).toBe('duplicate')
  expect((await repo.load()).links).toHaveLength(1)
  await repo.setArchived(id, true)
  expect(await repo.setPrimary((await repo.load()).links[0].id)).toBe(
    'unavailable',
  )
})

test('keeps damaged customer storage intact and makes the temporary session visible', async ({
  page,
}) => {
  await page.addInitScript(
    (key) => localStorage.setItem(key, '{invalid'),
    customerStorageKey,
  )
  await page.goto('/customers/new')
  await expect(page.getByRole('status')).toContainText(
    'se perderán al recargar',
  )
  await page.getByLabel('Nombre completo').fill('Cliente temporal ficticio')
  await page.getByRole('button', { name: 'Guardar cliente' }).click()
  await expect(
    page.getByRole('heading', { name: 'Cliente temporal ficticio' }),
  ).toBeVisible()
  expect(
    await page.evaluate((key) => localStorage.getItem(key), customerStorageKey),
  ).toBe('{invalid')
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'No se ha encontrado el cliente.' }),
  ).toBeVisible()
})

for (const [width, colorScheme] of [
  [320, 'dark'],
  [1440, 'light'],
] as const) {
  test(`customer screens fit and pass automated accessibility checks at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 880 })
    await page.emulateMedia({ colorScheme })
    for (const [path, heading] of [
      ['/customers', 'Clientes'],
      ['/customers/new', 'Nuevo cliente'],
      [`/customers/${personId}`, 'Cliente de demostración'],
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
