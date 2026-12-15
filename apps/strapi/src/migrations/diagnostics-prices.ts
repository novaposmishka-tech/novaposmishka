import type { Core } from "@strapi/strapi"

import { withMigrationLock } from "./lock"
import { FORMER_NAMES } from "./price-catalog.data"
import {
  type Block,
  type Entry,
  type Page,
  publishedContent,
  revalidatePaths,
  rewritePage,
} from "./procedure-pages"
import { logError, logger } from "../utils/logging"

/**
 * Brings the X-ray and CT prices to the clinic's list of December 2026.
 *
 * The lines the site had keep their prices; the joint's CT is priced per
 * side, which its name now says; and two CTs are new — both jaws (1 000) and
 * both jaws with the joints (1 500). They go into «Обстеження», after the CT
 * of one jaw, and onto the diagnostics page among its studies.
 *
 * With studies at more than one price, the diagnostics page no longer says
 * «any study — 500»: its notes by the price, and its description in search,
 * say «from 500». A note or a description an editor has reworded is left as
 * it is.
 *
 * Runs before anything that picks the price list's lines by name, so they
 * find the joint's under its new one (./price-catalog.data.ts carries it,
 * and the old one too, for a table that picks before this has run). A
 * database whose list is not made yet gets these lines from that list.
 */

const PRICE = "api::price.price"
const CATEGORY = "api::price-category.price-category"
const DONE = { type: "strapi", name: "migrations", key: "diagnostics-prices" }
const LOCK = "migrations:diagnostics-prices"
/** Set once the price list's lines are brought up to date, page or not. */
const LINES_DONE = {
  type: "strapi",
  name: "migrations",
  key: "diagnostics-prices-lines",
}

/** Whether the price list has the lines under their new names. */
export async function diagnosticsLinesUpdated(strapi: Core.Strapi) {
  return Boolean(
    (await strapi.store.get(LINES_DONE)) || (await strapi.store.get(DONE))
  )
}

const EXAMS = "Обстеження"
const JAW = "КТ (комп'ютерна томографія) 1 щелепи"

const JOINT_NAME = "КТ скронево-нижньощелепного суглобу (1 сторона)"
const JOINT = { from: FORMER_NAMES[JOINT_NAME] ?? "", to: JOINT_NAME }
/** The new lines, in the order they follow the CT of one jaw. */
const NEW_LINES = [
  {
    name: "КТ (комп'ютерна томографія) 2 щелеп",
    amount: 1000,
    description:
      "Обидві щелепи в 3D: план імплантації, ортодонтії чи протезування всього рота.",
  },
  {
    name: "КТ 2 щелеп та скронево-нижньощелепних суглобів",
    amount: 1500,
    description:
      "Щелепи й суглоби одним знімком — для гнатолога та складних планів лікування.",
  },
]

const PAGE_PATH = "/poslugy/tsyfrova-diahnostyka"
const NOTES: Record<string, { from: string; to: string }> = {
  "sections.device-hero": {
    from: "Будь-яке дослідження —",
    to: "Дослідження — від",
  },
  "sections.scan-guide": {
    from: "Будь-яке дослідження",
    to: "Дослідження — від",
  },
}
const DESCRIPTION = {
  from: "Будь-яке дослідження — 500 грн.",
  to: "Дослідження — від 500 грн.",
}

type Line = { documentId: string; name: string; order?: number | null }

/** Whether it went through: false where it failed, which it has logged. */
export async function updateDiagnosticsPrices(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => update(strapi))

    return true
  } catch (error) {
    logError(error, "The diagnostics prices could not be updated")

    return false
  }
}

async function update(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const lines = await examLines(strapi)

  // The price list not made yet: it gets these lines when it is.
  if (!lines) {
    logger.info("The diagnostics prices wait for the price list")

    return
  }

  // The lines first, whatever the page: what picks lines by name after this
  // (./gnathology-pages.ts) waits for them, not for the page.
  const added = await updateLines(strapi, lines)

  await strapi.store.set({ ...LINES_DONE, value: true })

  const page = await publishedContent(strapi, PAGE_PATH)

  if (!page?.content) {
    logger.info("The diagnostics page's prices wait for the page")

    return
  }

  // Read again: the new lines' ids, also where an earlier run added them.
  const now = (await examLines(strapi))?.prices ?? []
  const id = (name: string) =>
    now.find((line) => line.name === name)?.documentId
  const studies = NEW_LINES.flatMap((line) => {
    const documentId = id(line.name)

    return documentId ? [{ documentId, description: line.description }] : []
  })
  const changed = await updatePage(strapi, page, studies, id(JAW))

  await strapi.store.set({ ...DONE, value: true })
  logger.info("The diagnostics prices updated", { added, page: changed })
  await revalidatePaths(strapi, ["/tsiny", PAGE_PATH])
}

/** The lines of «Обстеження», the category no direction owns; null if none. */
async function examLines(strapi: Core.Strapi) {
  const categories = (await strapi.documents(CATEGORY).findMany({
    filters: { name: EXAMS },
    fields: ["name"],
    populate: {
      direction: { fields: ["name"] },
      prices: { fields: ["name", "order"] },
    },
  } as never)) as unknown as {
    documentId: string
    direction?: unknown
    prices?: Line[]
  }[]
  const shared = categories.find((category) => !category.direction)

  return shared
    ? { category: shared.documentId, prices: shared.prices ?? [] }
    : null
}

/** Renames the joint's CT and adds the new CTs after the one jaw's; how many. */
async function updateLines(
  strapi: Core.Strapi,
  { category, prices }: { category: string; prices: Line[] }
) {
  const joint = prices.find((line) => line.name === JOINT.from)
  const renamed = prices.some((line) => line.name === JOINT.to)

  // A line under the new name already (an editor's): not made twice — the
  // old one is left for an editor to take out.
  if (joint && renamed) {
    logger.warn("The joint's CT is listed under both names", JOINT)
  }

  if (joint && !renamed) {
    await strapi.documents(PRICE).update({
      documentId: joint.documentId,
      data: { name: JOINT.to },
    } as never)
  }

  const jaw = prices.find((line) => line.name === JAW)
  const after = jaw?.order ?? Math.max(0, ...prices.map((l) => l.order ?? 0))
  const missing = NEW_LINES.filter((line) =>
    prices.every((price) => price.name !== line.name)
  )

  // Room after the one jaw's line for the new ones.
  if (missing.length > 0) {
    for (const line of prices) {
      if ((line.order ?? 0) > after) {
        await strapi.documents(PRICE).update({
          documentId: line.documentId,
          data: { order: (line.order ?? 0) + missing.length },
        } as never)
      }
    }
  }

  for (const [index, line] of missing.entries()) {
    await strapi.documents(PRICE).create({
      data: {
        name: line.name,
        amount: line.amount,
        order: after + index + 1,
        category,
      },
    } as never)
  }

  return missing.length
}

type Study = { documentId: string; description: string }

/**
 * The diagnostics page's notes and description, and its price cards: the new
 * CTs after the one jaw's, where they are not among them. Whether it changed.
 */
async function updatePage(
  strapi: Core.Strapi,
  page: Page,
  studies: Study[],
  jaw: string | undefined
) {
  let changed = false
  const content = (page.content ?? []).map((block): Block => {
    const note = NOTES[block.__component]

    if (note && block.priceNote === note.from) {
      changed = true

      return { ...block, priceNote: note.to }
    }

    if (block.__component === "sections.price-cards") {
      const cards = (block.cards ?? []) as Entry[]
      const shown = new Set(cards.map((card) => priceOf(card)))
      const missing = studies.filter((study) => !shown.has(study.documentId))

      if (missing.length > 0) {
        changed = true

        return { ...block, cards: withCards(cards, missing, jaw) }
      }
    }

    return block
  })
  const seo = page.seo
  const description = seo?.metaDescription

  let nextSeo: Entry | null | undefined = seo

  if (
    typeof description === "string" &&
    description.includes(DESCRIPTION.from)
  ) {
    nextSeo = {
      ...seo,
      metaDescription: description.split(DESCRIPTION.from).join(DESCRIPTION.to),
    }
    changed = true
  }

  if (changed) {
    await rewritePage(strapi, page, content, nextSeo)
  }

  return changed
}

const priceOf = (card: Entry) =>
  (card.price as null | { documentId?: string })?.documentId

/** The cards with the new CTs after the one jaw's, at the end where none is. */
function withCards(cards: Entry[], studies: Study[], jaw: string | undefined) {
  const index = jaw ? cards.findIndex((card) => priceOf(card) === jaw) : -1
  const at = index === -1 ? cards.length : index + 1
  const fresh = studies.map(({ documentId, description }) => ({
    tag: "3D",
    description,
    price: { documentId },
  }))

  return [...cards.slice(0, at), ...fresh, ...cards.slice(at)]
}
