import type { Core } from "@strapi/strapi"

import { diagnosticsLinesUpdated } from "./diagnostics-prices"
import { extendDirectionPage, FAQ_SUBTITLE, retitled } from "./direction-blocks"
import {
  DIRECTION,
  KAPA,
  SPLINT_FAQ,
  SPLINT_META_TITLE,
  SUHLOBOVA,
} from "./gnathology-pages-data"
import { withMigrationLock } from "./lock"
import { pickProcedurePrices, procedureTablesPicked } from "./price-catalog"
import {
  accordions,
  addProcedurePages,
  type Page,
  type PageRef,
  publishedContent,
  revalidatePaths,
  rewritePage,
  SUBDIRECTION,
} from "./procedure-pages"
import { logError, logger } from "../utils/logging"

/**
 * Gives gnathology the words people search for, December 2026 (see
 * ./gnathology-pages-data.ts):
 *
 * - a new procedure, «Капа від бруксизму», with its page, and its price,
 *   3 500, in the list under a category of its own;
 * - a page for «Суглобова діагностика», listed under the direction but given
 *   none on the live site, which kept only the pages with card photographs;
 * - on «Сплінт-терапія», what it costs and how it differs from a guard, among
 *   its questions, and its price in its title in search;
 * - on the direction's page, the signs to see a gnathologist and a page of
 *   questions, after its list of procedures, and a title and description in
 *   search that name the joint, the grinding and the price.
 *
 * The new pages are written as the children's were (./procedure-pages.ts),
 * in the blocks of «Сплінт-терапія» as it stands. The existing pages are
 * rewritten from what is published, so an editor's draft not yet published
 * there gives way; a block or question an editor has added already is not
 * added twice, and a title in search is only changed where it is still the
 * seed's.
 *
 * Done once the direction and «Сплінт-терапія» are published, the price
 * list has the diagnostics lines under their names of December 2026
 * (./diagnostics-prices.ts) and the new pages' tables have picked theirs;
 * until then it runs again at each start, and goes on from where it stopped.
 */

const DONE = { type: "strapi", name: "migrations", key: "gnathology-pages" }
const LOCK = "migrations:gnathology-pages"

const DIRECTION_NAME = "Гнатологія"
const DIRECTION_PATH = `/poslugy/${DIRECTION.slug}`
const SPLINT_PATH = `${DIRECTION_PATH}/splint-terapiia`

const KAPA_CATEGORY = "api::price-category.price-category"
/** The guard's line of the list, as ./price-catalog.data.ts has it. */
const KAPA_PRICE = {
  category: "Бруксизм",
  linkLabel: "Про капу від бруксизму",
  name: "Капа від бруксизму",
  amount: 3500,
}

/** The joint diagnostics' sentence as the seed wrote it before. */
const SUHLOBOVA_OLD_INTRO =
  "Обстежуємо скронево-нижньощелепний суглоб, щоб знайти причину болю чи клацання в щелепі."

/** Whether it went through: false where it failed, which it has logged. */
export async function addGnathologyPages(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => add(strapi))

    return true
  } catch (error) {
    logError(error, "The gnathology pages could not be added")

    return false
  }
}

async function add(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const direction = await publishedContent(strapi, DIRECTION_PATH)
  const splint = await publishedContent(strapi, SPLINT_PATH)

  if (!direction?.content || !splint?.content) {
    logger.info("The gnathology pages wait for their direction")

    return
  }

  // The new tables pick the joint's CT by the name it is given there.
  if (!(await diagnosticsLinesUpdated(strapi))) {
    logger.info("The gnathology pages wait for the diagnostics prices")

    return
  }

  if (!(await addKapaProcedure(strapi))) {
    return
  }

  await addKapaPrice(strapi)

  const result = await addProcedurePages(strapi, {
    directionPath: DIRECTION_PATH,
    directionName: DIRECTION_NAME,
    templatePath: SPLINT_PATH,
    pages: [SUHLOBOVA, KAPA],
  })

  await extendSplint(strapi, splint)
  await extendDirectionPage(strapi, direction, DIRECTION, splint.content)
  await describeJointProcedure(strapi)

  // The pages written here have tables without lines: they pick them from
  // the list — also where a run that failed after writing a page left its
  // table empty. The seed's and editors' pages are left as they are.
  const own = (result?.own ?? []).map((text) => text.slug)
  const picked =
    own.length === 0 ||
    ((await pickProcedurePrices(strapi, own)) &&
      (await procedureTablesPicked(strapi, own)))

  await revalidatePaths(strapi, [
    "/tsiny",
    "/poslugy",
    DIRECTION_PATH,
    SPLINT_PATH,
    ...[SUHLOBOVA, KAPA].map((text) => `${DIRECTION_PATH}/${text.slug}`),
  ])

  // Not done while a table is empty: the next start picks again.
  if (!picked) {
    logger.warn("The gnathology pages' prices are not picked yet")

    return
  }

  await strapi.store.set({ ...DONE, value: true })
  logger.info("Gnathology pages added", { added: result?.added.length ?? 0 })
}

/**
 * The joint diagnostics' entry in the direction's list opens on its page's
 * sentence, as the seed has it, where it still has the seed's old one.
 */
async function describeJointProcedure(strapi: Core.Strapi) {
  const procedure = (await strapi.documents(SUBDIRECTION).findFirst({
    filters: { name: SUHLOBOVA.name, direction: { name: DIRECTION_NAME } },
    fields: ["description"],
  } as never)) as unknown as null | { documentId: string; description?: string }

  if (procedure?.description === SUHLOBOVA_OLD_INTRO) {
    await strapi.documents(SUBDIRECTION).update({
      documentId: procedure.documentId,
      data: { description: SUHLOBOVA.intro },
    } as never)
  }
}

/**
 * The guard as a procedure of the direction, after those it has. Whether the
 * direction has it: false where the direction is not found, which stops the
 * run — a page no procedure leads to would be listed nowhere.
 */
async function addKapaProcedure(strapi: Core.Strapi) {
  const procedures = (await strapi.documents(SUBDIRECTION).findMany({
    filters: { direction: { name: DIRECTION_NAME } },
    fields: ["name", "order"],
  } as never)) as unknown as { name: string; order?: number | null }[]

  if (procedures.some((procedure) => procedure.name === KAPA.name)) {
    return true
  }

  const owner = (await strapi.documents("api::direction.direction").findFirst({
    filters: { name: DIRECTION_NAME },
    fields: ["name"],
  } as never)) as unknown as PageRef | null

  if (!owner) {
    logger.warn("The gnathology direction is not in the database")

    return false
  }

  await strapi.documents(SUBDIRECTION).create({
    data: {
      name: KAPA.name,
      description: KAPA.intro,
      order: Math.max(0, ...procedures.map((p) => p.order ?? 0)) + 1,
      direction: owner.documentId,
    },
  } as never)

  return true
}

/**
 * The guard's price, 3 500 as the clinic gave it: a category of its own in
 * the direction's list, after the others, its heading leading to the guard's
 * page (./price-catalog.data.ts has it so for a list made after this). A
 * category or line an editor has made already is not made twice; a list not
 * made yet gets them when it is.
 */
async function addKapaPrice(strapi: Core.Strapi) {
  const all = (await strapi.documents(KAPA_CATEGORY).findMany({
    fields: ["name", "order"],
    populate: {
      direction: { fields: ["name"] },
      prices: { fields: ["name", "order"] },
    },
  } as never)) as unknown as {
    documentId: string
    name: string
    order?: number | null
    direction?: null | { name?: string }
    prices?: { name: string; order?: number | null }[]
  }[]

  if (all.length === 0) {
    return
  }

  let category = all.find(
    (entry) =>
      entry.name === KAPA_PRICE.category &&
      entry.direction?.name === DIRECTION_NAME
  )

  if (!category) {
    const direction = (await strapi
      .documents("api::direction.direction")
      .findFirst({
        filters: { name: DIRECTION_NAME },
        fields: ["name"],
      } as never)) as unknown as PageRef | null
    const procedure = (await strapi.documents(SUBDIRECTION).findFirst({
      filters: { name: KAPA.name, direction: { name: DIRECTION_NAME } },
      fields: ["name"],
    } as never)) as unknown as PageRef | null

    const created = (await strapi.documents(KAPA_CATEGORY).create({
      data: {
        name: KAPA_PRICE.category,
        direction: direction?.documentId,
        subdirection: procedure?.documentId,
        linkLabel: KAPA_PRICE.linkLabel,
        order: Math.max(0, ...all.map((entry) => entry.order ?? 0)) + 1,
      },
    } as never)) as unknown as { documentId: string; name: string }

    category = { ...created, prices: [] }
  }

  const prices = category.prices ?? []

  if (prices.some((price) => price.name === KAPA_PRICE.name)) {
    return
  }

  await strapi.documents("api::price.price").create({
    data: {
      name: KAPA_PRICE.name,
      amount: KAPA_PRICE.amount,
      order: Math.max(0, ...prices.map((price) => price.order ?? 0)) + 1,
      category: category.documentId,
    },
  } as never)
  logger.info("The guard's price added to the list")
}

/** The splint page's new questions and title in search. */
async function extendSplint(strapi: Core.Strapi, page: Page) {
  let changed = false
  const content = (page.content ?? []).map((block) => {
    if (block.__component !== "sections.faq") {
      return block
    }

    const own = (block.accordions ?? []) as { question?: string }[]
    const asked = new Set(own.map((item) => item.question))
    const more = SPLINT_FAQ.filter(([question]) => !asked.has(question))

    if (more.length === 0) {
      return block
    }

    changed = true

    return { ...block, accordions: [...own, ...accordions(more)] }
  })
  // A page whose questions an editor took away gets them back as a block of
  // their own, before the promises and the prices.
  if (content.every((block) => block.__component !== "sections.faq")) {
    const before = content.findIndex((block) =>
      ["sections.advantages", "sections.price-list"].includes(block.__component)
    )

    content.splice(before === -1 ? content.length : before, 0, {
      __component: "sections.faq",
      layout: "cards",
      title: "Часті запитання",
      subTitle: FAQ_SUBTITLE,
      accordions: accordions(SPLINT_FAQ),
    })
    changed = true
  }

  const seo = retitled(page.seo, { metaTitle: SPLINT_META_TITLE })

  if (changed || seo !== page.seo) {
    await rewritePage(strapi, page, content, seo)
    logger.info("The splint page extended")
  }
}
