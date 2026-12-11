export const taxRates = [2100, 1000, 400, 0] as const
const maxPriceCents = 100_000_000
const maxQuantityMilli = 1_000_000
export const maxItems = 100

export function decimalUnits(text: string, precision: number, max: number) {
  const match = /^(\d+)(?:[.,](\d+))?$/u.exec(text.trim())
  if (!match || (match[2]?.length ?? 0) > precision || match[1].length > 12)
    return undefined
  const value =
    Number(match[1]) * 10 ** precision +
    Number((match[2] ?? '').padEnd(precision, '0'))
  return Number.isSafeInteger(value) && value <= max ? value : undefined
}

export const priceUnits = (value: string) =>
  decimalUnits(value, 2, maxPriceCents)
export const quantityUnits = (value: string) =>
  decimalUnits(value, 3, maxQuantityMilli)
export const discountUnits = (value: string) => decimalUnits(value, 2, 10_000)
export type MoneyLine = {
  id: string
  quantityMilli: number
  unitPriceCents: number
  taxRateBps: number
}

function rounded(value: bigint, divisor: bigint) {
  return Number((value + divisor / 2n) / divisor)
}

function valid(value: number, min: number, max: number) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

export function calculateTotals(
  items: readonly MoneyLine[],
  discountBps: number,
) {
  if (
    !valid(discountBps, 0, 10_000) ||
    items.length > maxItems ||
    items.some(
      (item) =>
        !valid(item.quantityMilli, 1, maxQuantityMilli) ||
        !valid(item.unitPriceCents, 0, maxPriceCents) ||
        !taxRates.some((rate) => rate === item.taxRateBps),
    )
  )
    throw new RangeError('Invalid quotation amounts')

  const lines = items.map((item) => ({
    ...item,
    amountCents: rounded(
      BigInt(item.quantityMilli) * BigInt(item.unitPriceCents),
      1000n,
    ),
    discountCents: 0,
    baseCents: 0,
  }))
  const subtotalCents = lines.reduce((sum, item) => sum + item.amountCents, 0)
  const discountCents = rounded(
    BigInt(subtotalCents) * BigInt(discountBps),
    10_000n,
  )
  if (subtotalCents > 0) {
    const divisor = BigInt(subtotalCents)
    const shares = lines
      .map((line, index) => {
        const numerator = BigInt(line.amountCents) * BigInt(discountCents)
        line.discountCents = Number(numerator / divisor)
        return { index, remainder: Number(numerator % divisor) }
      })
      .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
    const remaining =
      discountCents - lines.reduce((sum, item) => sum + item.discountCents, 0)
    for (const { index } of shares.slice(0, remaining))
      lines[index].discountCents++
  }
  const bases = new Map<number, number>()
  for (const line of lines) {
    line.baseCents = line.amountCents - line.discountCents
    bases.set(
      line.taxRateBps,
      (bases.get(line.taxRateBps) ?? 0) + line.baseCents,
    )
  }
  const taxes = [...bases.entries()]
    .sort(([a], [b]) => b - a)
    .map(([rateBps, baseCents]) => ({
      rateBps,
      baseCents,
      taxCents: rounded(BigInt(baseCents) * BigInt(rateBps), 10_000n),
    }))
  const baseCents = subtotalCents - discountCents
  const taxCents = taxes.reduce((sum, tax) => sum + tax.taxCents, 0)
  return {
    lines,
    subtotalCents,
    discountCents,
    baseCents,
    taxes,
    taxCents,
    totalCents: baseCents + taxCents,
  }
}

export type QuotationTotals = ReturnType<typeof calculateTotals>
