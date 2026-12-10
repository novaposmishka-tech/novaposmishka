import type { Data } from "@repo/strapi-types"

type Image = Data.Component<"utilities.basic-image">
type PageLink = null | { documentId?: string; fullPath?: string | null }

/** A line of the price list, as Strapi gives it. */
export type PriceEntry = {
  documentId: string
  name: string
  amount: number
  amountTo?: number | null
  order?: number | null
  category?: null | { documentId: string; name: string; order?: number | null }
}

/** A table of the price list, with its lines and where it belongs. */
export type PriceCategoryEntry = {
  documentId: string
  name: string
  linkLabel?: string | null
  order?: number | null
  direction?: null | {
    documentId: string
    name: string
    description?: string | null
    pricesTitle?: string | null
    order?: number | null
    icon?: Image | null
    page?: PageLink
  }
  subdirection?: null | { name: string; page?: PageLink }
  prices?: PriceEntry[] | null
}

/**
 * A line as a table draws it: its name and its amount, already written. An
 * amount that is words, not figures, is drawn as it was typed, without the
 * currency after it.
 */
export type PriceLine = {
  id: string
  name: string
  amount: string
  asTyped?: boolean
}

/** A table as it is drawn: a heading, the page it links to, its lines. */
export type PriceTable = {
  id: string
  name: string
  link?: { href: string; label: string }
  lines: PriceLine[]
}

/**
 * The thin space the design sets between thousands: "12 500". It does not
 * break, so an amount is never split across two lines.
 */
const THIN_SPACE = " "

/** A whole amount with its thousands set apart. */
function writeAmount(value: number) {
  const digits = String(Math.round(Math.abs(value)))
  const groups: string[] = []

  for (let end = digits.length; end > 0; end -= 3) {
    groups.unshift(digits.slice(Math.max(0, end - 3), end))
  }

  return (value < 0 ? "-" : "") + groups.join(THIN_SPACE)
}

/** An amount in the design's way: thousands apart, no "від". */
export function formatAmount(amount: number, amountTo?: number | null) {
  // An upper amount of 0 is none: a field cleared to 0, not a range.
  if (!amountTo || amountTo === amount) {
    return writeAmount(amount)
  }

  // The lower first, whichever field an editor typed it into.
  const [low, high] =
    amountTo > amount ? [amount, amountTo] : [amountTo, amount]

  return `${writeAmount(low)} – ${writeAmount(high)}`
}

const byOrder = <T extends { order?: number | null }>(a: T, b: T) =>
  (a.order ?? 0) - (b.order ?? 0)

const line = (price: PriceEntry): PriceLine => ({
  id: price.documentId,
  name: price.name,
  amount: formatAmount(price.amount, price.amountTo),
})

/** A category as a table, its lines in the editors' order. */
export function categoryTable(
  category: PriceCategoryEntry,
  defaultLinkLabel: string
): PriceTable {
  const href = category.subdirection?.page?.fullPath

  return {
    id: category.documentId,
    name: category.name,
    link: href
      ? {
          href,
          label:
            category.linkLabel ||
            category.subdirection?.name ||
            defaultLinkLabel,
        }
      : undefined,
    lines: [...(category.prices ?? [])].sort(byOrder).map(line),
  }
}

/**
 * The lines a block picked, each under its category's heading. The tables
 * come in the order their first line was picked, and the lines in the order
 * they were picked: the editor arranged them so.
 */
export function pickedTables(prices: readonly PriceEntry[]): PriceTable[] {
  const tables = new Map<string, PriceTable>()

  for (const price of prices) {
    const id = price.category?.documentId ?? ""
    const table = tables.get(id) ?? {
      id: id || price.documentId,
      name: price.category?.name ?? "",
      lines: [],
    }

    table.lines.push(line(price))
    tables.set(id, table)
  }

  return Array.from(tables.values())
}

/** A table typed into a block before the price list existed. */
export type TypedPriceGroup = {
  title?: string | null
  rows?: readonly { label?: string | null; price?: string | null }[] | null
}

/** The currency a typed price ends in, which the table writes by itself. */
const TYPED_CURRENCIES = ["грн.", "грн", "₴"]

/** Figures, a range of them, or figures after "від": what takes a currency. */
const FIGURES = /^(?:від )?\d[\d\s–-]*$/i

/**
 * A typed price as a line draws it: "500 ГРН" is "500", the table adding the
 * currency back; "за домовленістю" or "500 UAH" stay as they were typed.
 */
function typedAmount(price: string | null | undefined) {
  const text = (price ?? "").trim()
  const lower = text.toLowerCase()
  const currency = TYPED_CURRENCIES.find((suffix) => lower.endsWith(suffix))
  const figures = currency ? text.slice(0, -currency.length).trimEnd() : text

  return FIGURES.test(figures)
    ? { amount: figures }
    : { amount: text, asTyped: true }
}

/**
 * The tables typed into a block before the price list existed, drawn as they
 * were typed, for a block the list has not reached yet.
 */
export function typedTables(
  groups: readonly TypedPriceGroup[] | null | undefined
): PriceTable[] {
  return (groups ?? []).map((group, groupIndex) => ({
    id: `typed-${groupIndex}`,
    name: group.title ?? "",
    lines: (group.rows ?? []).map((row, rowIndex) => ({
      id: `typed-${groupIndex}-${rowIndex}`,
      name: row.label ?? "",
      ...typedAmount(row.price),
    })),
  }))
}

/** The categories of one direction, in the editors' order. */
export function directionCategories(
  categories: readonly PriceCategoryEntry[],
  directionDocumentId: string
) {
  return categories
    .filter(
      (category) => category.direction?.documentId === directionDocumentId
    )
    .sort(byOrder)
}

/**
 * What a direction's page lists: its own categories, then the ones no
 * direction owns (examination, anaesthesia), which every direction needs.
 */
export function directionPageCategories(
  categories: readonly PriceCategoryEntry[],
  directionDocumentId: string
) {
  return [
    ...directionCategories(categories, directionDocumentId),
    ...categories.filter((category) => !category.direction).sort(byOrder),
  ]
}

/** The id of the section of the categories no direction owns. */
export const COMMON_SECTION = "common"

/** A direction's section of the whole list, as the prices page draws it. */
export type PriceSection = {
  id: string
  name: string
  title: string
  description?: string | null
  icon?: string | null
  href?: string | null
  /** What its link says, where not the direction's usual words. */
  linkLabel?: string | null
  tables: PriceTable[]
}

/**
 * The whole list in sections: the categories no direction owns first, under
 * the names the block gives them, then each direction's in its order.
 */
export function catalogSections(
  categories: readonly PriceCategoryEntry[],
  common: Omit<PriceSection, "tables" | "id">,
  iconUrl: (image: Image | null | undefined) => string | null | undefined,
  defaultLinkLabel: string
): PriceSection[] {
  const sorted = [...categories].sort(byOrder)
  const shared = sorted.filter((category) => !category.direction)
  const directions = new Map<
    string,
    NonNullable<PriceCategoryEntry["direction"]>
  >()

  for (const category of sorted) {
    if (category.direction) {
      directions.set(category.direction.documentId, category.direction)
    }
  }

  const sections: PriceSection[] = []

  if (shared.length > 0) {
    sections.push({
      ...common,
      id: COMMON_SECTION,
      tables: shared.map((category) =>
        categoryTable(category, defaultLinkLabel)
      ),
    })
  }

  for (const direction of Array.from(directions.values()).sort(byOrder)) {
    sections.push({
      id: direction.documentId,
      name: direction.name,
      // A title cleared to "" is none: the direction's name stands instead.
      title: direction.pricesTitle || direction.name,
      description: direction.description,
      icon: iconUrl(direction.icon),
      href: direction.page?.fullPath,
      tables: directionCategories(sorted, direction.documentId).map(
        (category) => categoryTable(category, defaultLinkLabel)
      ),
    })
  }

  // A category with no line yet is not drawn as an empty card, nor given a
  // chip in the menu; a section left with no table is not drawn at all.
  return sections
    .map((section) => ({
      ...section,
      tables: section.tables.filter((table) => table.lines.length > 0),
    }))
    .filter((section) => section.tables.length > 0)
}
