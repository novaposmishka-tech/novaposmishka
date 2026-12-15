import type { Core } from "@strapi/strapi"

import { withMigrationLock } from "./lock"
import {
  type ComponentJoin,
  type RelationJoin,
  columnOf,
  joinOf,
  pivotOf,
} from "./tables"
import { logError, logger } from "../utils/logging"

/**
 * Gives the «what a scan shows» tabs the studies they may call for.
 *
 * Each tab used to name one study, a line of the price list, as the one to
 * book. In December 2026 the clinic asked for each treatment to list the
 * studies it may call for instead, since the doctor picks which after an
 * examination, with the price they start from under them (the studies cost
 * 500, 1 000 or 1 500 since ./diagnostics-prices.ts). The tab's price link
 * went with the old field; here each tab the seed wrote is given its studies,
 * by its name, and each block the price of the panoramic study, the cheapest,
 * the note and the price's caption, «Дослідження — від». The paragraph under the title is moved
 * to the new wording where it still reads as seeded.
 *
 * Done once, the first time there are blocks to look at: a tab an editor
 * empties later stays empty.
 */

const GUIDE = "sections.scan-guide"
const TAB = "shared.scan-tab"
const STUDY = "shared.scan-study"
const PRICE = "api::price.price"
const PAGE = "api::page.page"
const DONE = { type: "strapi", name: "migrations", key: "scan-guide-studies" }
const LOCK = "migrations:scan-guide-studies"

const PANORAMA = "Панорамний знімок зубів (ОПТГ), 2 щелепи"
const NOTE =
  "Яке саме дослідження потрібне — визначить лікар після огляду. Іноді достатньо одного знімка, іноді потрібно поєднати кілька."
const PRICE_NOTE = "Дослідження — від"
const OLD_DESCRIPTION =
  "Оберіть, що вас турбує — підкажемо потрібне дослідження."
const DESCRIPTION =
  "Оберіть напрямок лікування — покажемо, що лікар побачить на знімку. Вид дослідження підбирає лікар після огляду."

const jaw = { tag: "3D", name: "КТ щелепи" }
const canals = { tag: "3D", name: "КТ кореневих каналів" }
const joint = { tag: "3D", name: "КТ суглобу (СНЩС)" }
const panorama = { tag: "2D", name: "Панорамний знімок (ОПТГ)" }
const trgSide = { tag: "ТРГ", name: "ТРГ у боковій проекції" }
const trgFront = { tag: "ТРГ", name: "ТРГ у прямій проекції" }

/** The studies of each tab, by the tab's name, as the seed writes them. */
const STUDIES: Record<string, { tag: string; name: string }[]> = {
  Імплантація: [jaw, panorama],
  "Лікування каналів": [canals, panorama],
  Ортодонтія: [trgSide, trgFront, panorama],
  Протезування: [panorama, jaw, canals],
  "Суглоби та ЛОР": [joint, trgFront, panorama],
}

/** A query builder: the connection itself or a transaction on it. */
type Knex = Core.Strapi["db"]["connection"]

/** Whether it went through: false where it failed, which it has logged. */
export async function addScanGuideStudies(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => add(strapi))

    return true
  } catch (error) {
    logError(error, "The scan-guide studies could not be added")

    return false
  }
}

async function add(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const schema = strapi.db.getSchemaName()
  const meta = (uid: string) => strapi.db.metadata.get(uid as never)
  const guideMeta = meta(GUIDE)
  const tabMeta = meta(TAB)
  const studyMeta = meta(STUDY)
  const priceMeta = meta(PRICE)
  const tabsJoin = joinOf<ComponentJoin>(strapi, GUIDE, "tabs")
  const studiesJoin = joinOf<ComponentJoin>(strapi, TAB, "studies")
  const priceJoin = joinOf<RelationJoin>(strapi, GUIDE, "price")
  const studiesPivot = pivotOf(studiesJoin)

  const guides: { id: number; description: string | null }[] = await inSchema(
    strapi.db.connection,
    schema,
    guideMeta.tableName
  ).select("id", { description: columnOf(guideMeta, "description") })

  // A database not seeded yet: the seed writes its blocks with the studies.
  if (guides.length === 0) {
    return
  }

  const filled = { tabs: 0, prices: 0 }

  await strapi.db.connection.transaction(async (trx) => {
    const table = (name: string) => inSchema(trx, schema, name)
    const guideIds = guides.map((guide) => guide.id)

    // The note and the price's caption, where the blocks predate them.
    for (const [attribute, value] of [
      ["note", NOTE],
      ["priceNote", PRICE_NOTE],
    ] as const) {
      const column = columnOf(guideMeta, attribute)

      await table(guideMeta.tableName)
        .whereIn("id", guideIds)
        .whereNull(column)
        .update({ [column]: value })
    }

    const descriptionColumn = columnOf(guideMeta, "description")

    await table(guideMeta.tableName)
      .whereIn("id", guideIds)
      .where({ [descriptionColumn]: OLD_DESCRIPTION })
      .update({ [descriptionColumn]: DESCRIPTION })

    // The panoramic study's price, on the blocks with none.
    const [price] = await table(priceMeta.tableName)
      .where({ [columnOf(priceMeta, "name")]: PANORAMA })
      .select("id")
    const priced: { id: number }[] = await table(priceJoin.name)
      .whereIn(priceJoin.joinColumn.name, guideIds)
      .select({ id: priceJoin.joinColumn.name })

    if (price) {
      const unpriced = guideIds.filter((id) =>
        priced.every((entry) => entry.id !== id)
      )

      for (const id of unpriced) {
        await table(priceJoin.name).insert({
          [priceJoin.joinColumn.name]: id,
          [priceJoin.inverseJoinColumn.name]: price.id,
        })
      }
      filled.prices = unpriced.length
    } else {
      logger.warn("Scan-guide blocks left unpriced: no panoramic study", {
        price: PANORAMA,
      })
    }

    // The studies of each tab that has none, by the tab's name.
    const tabs: { id: number; name: string }[] = await table(
      `${tabsJoin.name} as j`
    )
      .join(
        `${tabMeta.tableName} as t`,
        "t.id",
        `j.${tabsJoin.inverseJoinColumn.name}`
      )
      .whereIn(`j.${tabsJoin.joinColumn.name}`, guideIds)
      .where({ [`j.${pivotOf(tabsJoin).type}`]: TAB })
      .select({ id: "t.id", name: `t.${columnOf(tabMeta, "name")}` })
    const stocked: { id: number }[] = tabs.length
      ? await table(studiesJoin.name)
          .whereIn(
            studiesJoin.joinColumn.name,
            tabs.map((tab) => tab.id)
          )
          // The tab's icon and photo are kept in the same table.
          .where({ [studiesPivot.field]: "studies" })
          .distinct({ id: studiesJoin.joinColumn.name })
      : []

    for (const tab of tabs) {
      const studies = STUDIES[tab.name.trim()]

      if (!studies || stocked.some((entry) => entry.id === tab.id)) {
        continue
      }

      for (const [index, study] of studies.entries()) {
        const [created] = await table(studyMeta.tableName)
          .insert({
            [columnOf(studyMeta, "tag")]: study.tag,
            [columnOf(studyMeta, "name")]: study.name,
          })
          .returning("id")
        const id = typeof created === "object" ? created.id : created

        await table(studiesJoin.name).insert({
          [studiesJoin.joinColumn.name]: tab.id,
          [studiesJoin.inverseJoinColumn.name]: id,
          [studiesPivot.type]: STUDY,
          [studiesPivot.field]: "studies",
          [studiesJoin.orderColumnName ?? "order"]: index + 1,
        })
      }
      filled.tabs += 1
    }
  })

  // Marked once the writes are committed; the store writes outside them.
  await strapi.store.set({ ...DONE, value: true })
  logger.info("Scan-guide tabs given their studies", filled)

  if (filled.tabs > 0 || filled.prices > 0) {
    await revalidatePages(strapi)
  }
}

function inSchema(query: Knex, schema: string | undefined, table: string) {
  return schema ? query(table).withSchema(schema) : query(table)
}

/**
 * Tells the site to refetch the pages, written to under the document
 * service. A failure is logged, not thrown: the studies are there either
 * way, and the day-long cache refreshes them.
 */
async function revalidatePages(strapi: Core.Strapi) {
  try {
    await strapi.service("api::revalidate.revalidate").run({ uid: PAGE })
  } catch (error) {
    logError(
      error,
      "Revalidating the pages after the scan-guide studies failed"
    )
  }
}
