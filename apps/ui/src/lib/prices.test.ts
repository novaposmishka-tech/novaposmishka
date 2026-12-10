import { describe, expect, it } from "vitest"

import {
  catalogSections,
  categoryTable,
  directionPageCategories,
  formatAmount,
  pickedTables,
  type PriceCategoryEntry,
  type PriceEntry,
  typedTables,
} from "./prices"

const THIN = " "

describe("formatAmount", () => {
  it("sets thousands apart with a thin space", () => {
    expect(formatAmount(500)).toBe("500")
    expect(formatAmount(12_500)).toBe(`12${THIN}500`)
    expect(formatAmount(140_000)).toBe(`140${THIN}000`)
    expect(formatAmount(1_250_000)).toBe(`1${THIN}250${THIN}000`)
  })

  it("writes a range when an upper amount is given", () => {
    expect(formatAmount(8000, 12_000)).toBe(`8${THIN}000 – 12${THIN}000`)
  })

  it("writes one amount when the upper one is the same or missing", () => {
    expect(formatAmount(900, 900)).toBe("900")
    expect(formatAmount(900, null)).toBe("900")
  })
})

const price = (
  documentId: string,
  amount: number,
  category: PriceEntry["category"],
  order = 0
): PriceEntry => ({
  documentId,
  name: `Line ${documentId}`,
  amount,
  category,
  order,
})

describe("pickedTables", () => {
  it("groups picked lines under their categories, in the order picked", () => {
    const fill = { documentId: "fill", name: "Пломбування" }
    const extra = { documentId: "extra", name: "Додаткові послуги" }
    const tables = pickedTables([
      price("1", 200, extra),
      price("2", 1900, fill),
      price("3", 2100, fill),
    ])

    expect(tables.map((table) => table.name)).toEqual([
      "Додаткові послуги",
      "Пломбування",
    ])
    expect(tables[1]?.lines.map((line) => line.id)).toEqual(["2", "3"])
  })
})

describe("categoryTable", () => {
  const base: PriceCategoryEntry = {
    documentId: "c",
    name: "Коронки",
    prices: [price("b", 6000, null, 2), price("a", 500, null, 1)],
  }

  it("orders the lines as the editors did", () => {
    expect(categoryTable(base, "Детальніше").lines.map((l) => l.id)).toEqual([
      "a",
      "b",
    ])
  })

  it("links the heading to the procedure's page, under its label", () => {
    const linked = categoryTable(
      {
        ...base,
        linkLabel: "Про коронки",
        subdirection: { name: "Коронки", page: { fullPath: "/poslugy/x" } },
      },
      "Детальніше"
    )

    expect(linked.link).toEqual({ href: "/poslugy/x", label: "Про коронки" })
  })

  it("has no link where the procedure has no page", () => {
    const table = categoryTable(
      { ...base, subdirection: { name: "Коронки", page: null } },
      "Детальніше"
    )

    expect(table.link).toBeUndefined()
  })
})

/** A direction as the list carries it. */
const direction = (documentId: string, order: number) => ({
  documentId,
  name: documentId,
  pricesTitle: `Ціни: ${documentId}`,
  order,
  page: { fullPath: `/poslugy/${documentId}` },
})

describe("catalogSections", () => {
  it("puts the shared categories first, then each direction in its order", () => {
    const sections = catalogSections(
      [
        {
          documentId: "1",
          name: "A",
          order: 1,
          direction: direction("ortho", 2),
          prices: [price("p1", 1, null)],
        },
        {
          documentId: "2",
          name: "B",
          order: 2,
          direction: direction("thera", 1),
          prices: [price("p2", 1, null)],
        },
        {
          documentId: "3",
          name: "Обстеження",
          order: 0,
          direction: null,
          prices: [price("p3", 1, null)],
        },
        {
          documentId: "4",
          name: "Empty",
          order: 3,
          direction: direction("empty", 3),
          prices: [],
        },
      ],
      { name: "Діагностика", title: "Діагностика та анестезія" },
      () => null,
      "Детальніше"
    )

    expect(sections.map((section) => section.id)).toEqual([
      "common",
      "thera",
      "ortho",
    ])
    expect(sections[1]?.title).toBe("Ціни: thera")
    expect(sections[1]?.href).toBe("/poslugy/thera")
  })
})

describe("typedTables", () => {
  it("draws the typed groups, leaving the currency to the table", () => {
    const [table] = typedTables([
      {
        title: "Обстеження",
        rows: [
          { label: "Консультація", price: "500 ГРН" },
          { label: "Знімок", price: "від 200 грн." },
          { label: "Огляд", price: "безкоштовно" },
        ],
      },
    ])

    expect(table?.name).toBe("Обстеження")
    expect(
      table?.lines.map((line) => [line.amount, line.asTyped ?? false])
    ).toEqual([
      ["500", false],
      ["від 200", false],
      ["безкоштовно", true],
    ])
  })

  it("keeps words and other currencies as they were typed", () => {
    const [table] = typedTables([
      {
        title: "Інше",
        rows: [
          { label: "План", price: "за домовленістю" },
          { label: "Знімок", price: "500 UAH" },
          { label: "Шина", price: "1 200 – 1 500 грн" },
        ],
      },
    ])

    expect(
      table?.lines.map((line) => [line.amount, line.asTyped ?? false])
    ).toEqual([
      ["за домовленістю", true],
      ["500 UAH", true],
      ["1 200 – 1 500", false],
    ])
  })

  it("draws nothing for a block with no groups", () => {
    expect(typedTables(null)).toEqual([])
  })
})

describe("catalogSections, with an empty category", () => {
  it("draws no card for a category with no line yet", () => {
    const direction = {
      documentId: "thera",
      name: "Терапія",
      page: { fullPath: "/poslugy/thera" },
    }
    const sections = catalogSections(
      [
        {
          documentId: "full",
          name: "Пломби",
          direction,
          prices: [{ documentId: "p1", name: "Пломба", amount: 900 }],
        },
        { documentId: "empty", name: "Нова", direction, prices: [] },
      ],
      { name: "Загальне", title: "Загальне" },
      () => null,
      "Детальніше"
    )

    expect(sections[0]?.tables.map((table) => table.id)).toEqual(["full"])
  })
})

describe("formatAmount and typed prices, at their edges", () => {
  it("writes a range lowest first, whichever way it was typed", () => {
    expect(formatAmount(1100, 900)).toBe(`900 – 1${THIN}100`)
  })

  it("takes a dash for words, not an amount", () => {
    const [table] = typedTables([
      { title: "Т", rows: [{ label: "Л", price: "–" }] },
    ])

    expect(table?.lines[0]?.asTyped).toBe(true)
  })
})

describe("directionPageCategories", () => {
  it("lists the direction's own categories, then the shared ones", () => {
    const categories: PriceCategoryEntry[] = [
      {
        documentId: "anaesthesia",
        name: "Анестезія",
        order: 1,
        direction: null,
        prices: [],
      },
      {
        documentId: "ortho",
        name: "A",
        order: 0,
        direction: direction("ortho", 2),
        prices: [],
      },
      {
        documentId: "thera-2",
        name: "B",
        order: 5,
        direction: direction("thera", 1),
        prices: [],
      },
      {
        documentId: "exam",
        name: "Обстеження",
        order: 0,
        direction: null,
        prices: [],
      },
      {
        documentId: "thera-1",
        name: "C",
        order: 2,
        direction: direction("thera", 1),
        prices: [],
      },
    ]

    expect(
      directionPageCategories(categories, "thera").map(
        (category) => category.documentId
      )
    ).toEqual(["thera-1", "thera-2", "exam", "anaesthesia"])
  })
})
