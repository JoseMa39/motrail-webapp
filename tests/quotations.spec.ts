import { readFile } from 'node:fs/promises'
import { inflateSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const vehicleId = '8c7fd272-091a-4f4a-9b76-704af1c6c901'
const customerId = '2490642e-6cc9-48e8-849c-644566ef58f1'

async function pdfDownload(page: Page) {
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descargar PDF' }).click()
  const file = await downloaded
  expect(file.suggestedFilename()).toMatch(/^PRE-\d{4}-\d+-V\d+\.pdf$/)
  return readFile((await file.path())!)
}

function streams(file: Buffer) {
  return [
    ...file.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g),
  ]
    .map(([, stream]) => {
      try {
        return inflateSync(Buffer.from(stream, 'latin1')).toString('latin1')
      } catch {
        return stream
      }
    })
    .join('\n')
}

async function startQuote(page: Page) {
  await page.goto(
    `/quotations/new?vehicleId=${vehicleId}&customerId=${customerId}`,
  )
  await expect(
    page.getByRole('heading', { name: 'Nuevo presupuesto' }),
  ).toBeVisible()
}

async function addItem(page: Page, description: string, value: string) {
  await page.getByRole('button', { name: 'Añadir concepto' }).click()
  const item = page.getByRole('group', { name: /^Concepto \d+$/ }).last()
  await item.getByLabel('Descripción').fill(description)
  await item.getByLabel('Precio unitario sin IVA').fill(value)
  return item
}

test('saves incomplete drafts, warns on unsaved navigation and resumes after contextual creation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/quotations/new')
  await page.getByLabel('Título del presupuesto').fill('Borrador de contexto')
  page.once('dialog', (dialog) => void dialog.dismiss())
  await page.getByRole('link', { name: 'Volver a presupuestos' }).click()
  await expect(page).toHaveURL('/quotations/new')
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  await expect(page).toHaveURL(/\/quotations\/.+\/edit$/)
  await page.reload()
  await expect(page.getByLabel('Título del presupuesto')).toHaveValue(
    'Borrador de contexto',
  )
  await page.getByRole('button', { name: 'Finalizar presupuesto' }).click()
  await expect(page.getByRole('alert')).toContainText(
    'Selecciona un vehículo activo',
  )
  await page.getByRole('button', { name: 'Registrar vehículo' }).click()
  await page.getByLabel('Matrícula', { exact: true }).fill('DEMO-F04-05')
  await page
    .getByLabel('Marca', { exact: true })
    .selectOption({ label: 'Toyota' })
  await page
    .getByLabel('Modelo', { exact: true })
    .selectOption({ label: 'Yaris' })
  await page.getByRole('button', { name: 'Guardar vehículo' }).click()
  await expect(page.getByLabel('Título del presupuesto')).toHaveValue(
    'Borrador de contexto',
  )
  await expect(
    page.getByLabel('Vehículo', { exact: true }).locator('option:checked'),
  ).toContainText('DEMO-F04-05')
  await page.getByRole('button', { name: 'Nuevo cliente' }).click()
  await page.getByLabel('Nombre completo').fill('Cliente ficticio F04')
  await page.getByRole('button', { name: 'Guardar cliente' }).click()
  await expect(
    page.getByLabel('Cliente', { exact: true }).locator('option:checked'),
  ).toContainText('Cliente ficticio F04')
  await expect(
    page.getByLabel('Vehículo', { exact: true }).locator('option:checked'),
  ).toContainText('DEMO-F04-05')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
})

test('finalizes a quotation, downloads a multipage PDF and keeps it unchanged through a replacement', async ({
  page,
}) => {
  await startQuote(page)
  await page.getByLabel('Título del presupuesto').fill('Trabajo ficticio F04')
  const item = await addItem(page, 'Revisión y diagnóstico', '20,01')
  await item.getByLabel('Cantidad', { exact: true }).fill('1,5')
  await item.getByLabel('Prioridad').selectOption('required')
  await page.getByLabel('Notas internas').fill('PRIVATE_TOKEN_F04')
  await page
    .getByLabel('Observaciones para el cliente')
    .fill('Gracias por confiar en el taller.')
  const total = page
    .getByText('Total presupuesto', { exact: true })
    .locator('..')
  await expect(total).toContainText(/36,32\s€/)
  // Long Spanish descriptions exercise wrapping, row pagination and repeated headers.
  for (let index = 0; index < 12; index++) {
    await addItem(
      page,
      `Concepto de prueba ${index + 1} — ${'Descripción de trabajo y vehículo. '.repeat(7)}`,
      '0',
    )
  }
  await page.getByRole('button', { name: 'Finalizar presupuesto' }).click()
  const reference = page.getByRole('heading', { name: /^PRE-\d{4}-\d+$/ })
  await expect(reference).toBeVisible()
  const firstUrl = page.url()
  await expect(total).toContainText(/36,32\s€/)
  const original = await pdfDownload(page)
  expect(original.subarray(0, 5).toString()).toBe('%PDF-')
  expect(
    (original.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length,
  ).toBeGreaterThan(1)
  expect(streams(original)).toContain('36,32')
  expect(streams(original)).toContain('Gracias por confiar en el taller.')
  expect(streams(original)).not.toContain('PRIVATE_TOKEN_F04')
  await page.getByRole('link', { name: 'Vista previa' }).click()
  await expect(page.getByText('PRIVATE_TOKEN_F04')).toHaveCount(0)
  await expect(total).toContainText(/36,32\s€/)
  await page
    .getByRole('link', { name: 'Volver al presupuesto', exact: true })
    .click()
  await page.getByRole('button', { name: 'Marcar como entregado' }).click()
  const requests = page.getByRole('region', { name: 'Solicitudes de cambios' })
  await requests
    .getByText('Registrar solicitud de cambios', { exact: true })
    .click()
  await requests
    .getByRole('checkbox', { name: /Revisión y diagnóstico/ })
    .check()
  await requests
    .getByLabel('Comentarios del cliente')
    .fill('Solicita revisar el alcance')
  await requests.getByRole('button', { name: 'Guardar solicitud' }).click()
  await expect(
    page.getByRole('button', { name: 'Registrar aceptación' }),
  ).toHaveCount(0)
  await expect(requests.getByText('Solicita revisar el alcance')).toBeVisible()
  await requests.getByRole('button', { name: 'Crear revisión' }).click()
  await expect(
    page.getByText('El cliente solicita excluir este concepto'),
  ).toBeVisible()
  await page
    .getByRole('group', { name: 'Concepto 1', exact: true })
    .getByLabel('Precio unitario sin IVA')
    .fill('10')
  await page.getByRole('button', { name: 'Finalizar presupuesto' }).click()
  await expect(page.getByRole('alert')).toContainText('Confirma la revisión')
  await page
    .getByLabel('Notas de resolución')
    .fill('Se ha revisado el alcance y ajustado la mano de obra.')
  await page
    .getByRole('checkbox', { name: /He revisado la viabilidad/ })
    .check()
  await page.getByRole('button', { name: 'Finalizar presupuesto' }).click()
  await expect(reference).toBeVisible()
  const secondUrl = page.url()
  expect(secondUrl).not.toBe(firstUrl)
  await expect(total).toContainText(/18,15\s€/)
  await page.getByRole('button', { name: 'Marcar como entregado' }).click()
  await page
    .getByRole('button', { name: 'Registrar aceptación', exact: true })
    .click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Registrar aceptación' })
    .click()
  await expect(
    page.getByText('Decisión del cliente registrada por el taller').last(),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Crear revisión' }),
  ).toHaveCount(0)
  await page.goto(firstUrl)
  await expect(
    page.getByText('Sustituido', { exact: true }).first(),
  ).toBeVisible()
  await expect(
    requests.getByRole('link', { name: 'Ver versión resultante' }),
  ).toBeVisible()
  expect(await pdfDownload(page)).toEqual(original)
})

test('redirects legacy routes and covers quotation list and editor at mobile and desktop widths', async ({
  page,
}) => {
  await page.goto(`/vehiculos/${vehicleId}/editar`)
  await expect(page).toHaveURL(`/vehicles/${vehicleId}/edit`)
  await page.goto(`/clientes/nuevo?vehiculo=${vehicleId}`)
  await expect(page).toHaveURL(`/customers/new?vehicleId=${vehicleId}`)
  await page.goto('/presupuestos/nuevo/voz')
  await expect(page).toHaveURL('/quotations/new/voice')
  for (const [width, theme] of [
    [320, 'dark'],
    [1440, 'light'],
  ] as const) {
    await page.setViewportSize({ width, height: 880 })
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('/quotations')
    await expect(
      page.getByRole('heading', { name: 'Presupuestos' }),
    ).toBeVisible()
    await page
      .getByRole('searchbox', { name: 'Buscar presupuestos' })
      .fill('de mo-01')
    await expect(
      page.getByRole('link', { name: 'PRE-2026-1042' }),
    ).toBeVisible()
    await page.getByLabel('Estado del presupuesto').selectOption('ACCEPTED')
    await expect(page.getByRole('status')).toContainText(
      'No hay presupuestos que coincidan',
    )
    await page.goto('/quotations/new')
    await addItem(page, 'Hora de prueba', '0')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(result.violations).toEqual([])
  }
})
