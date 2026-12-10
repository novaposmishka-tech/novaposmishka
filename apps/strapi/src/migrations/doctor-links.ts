import type { Core } from "@strapi/strapi"

import { withMigrationLock } from "./lock"
import {
  columnOf,
  type ComponentJoin,
  joinOf,
  pivotOf,
  type RelationJoin,
} from "./tables"
import { logError, logger } from "../utils/logging"

/**
 * Says which dentists work in which direction, and puts the «Лікарі» block on
 * the direction and procedure pages to show them.
 *
 * The links follow the team page's specialties. A procedure is left without
 * doctors of its own: its block then shows its direction's, until an editor
 * picks the procedure's in the admin. A direction an editor has already
 * given doctors keeps them.
 *
 * The clinic took the block off the procedure pages in November and asked
 * for it back, there and on the direction pages, in December 2026. It goes in
 * where it stood — after the works, before the questions — and on a
 * direction's page before its prices. It is written past the document
 * service, as the menu link is: writing the content zone through it would
 * mean writing every block on the page back whole. A page that has a
 * «Лікарі» block already is left alone.
 *
 * It is done once every dentist named below is found and the team page it
 * links to is published; until then it runs again at each start, and what
 * it did already it does not do twice.
 */

const DOCTOR = "api::doctor.doctor"
const DIRECTION = "api::direction.direction"
const SUBDIRECTION = "api::subdirection.subdirection"
const PAGE = "api::page.page"
const BLOCK = "sections.doctors"
const LINK = "utilities.link"
const DECORATIONS = "utilities.link-decorations"
const DONE = { type: "strapi", name: "migrations", key: "doctor-links" }
const LOCK = "migrations:doctor-links"

const TEAM_PATH = "/likari"
const TEAM_LABEL = "Усі лікарі"
const DIRECTION_TITLE = "Лікарі напрямку"
const PROCEDURE_TITLE = "Лікарі, які виконують цю процедуру"

/** Each direction's dentists, by the slug of the direction's page. */
const TEAMS: Record<string, string[]> = {
  terapiia: ["Каменчук Михайло Віталійович", "Бучинська Дарина Олександрівна"],
  parodontolohiia: ["Бучинська Дарина Олександрівна"],
  ortopediia: ["Гончарук Артур Анатолійович"],
  khirurhiia: ["Замятін Віталій Олександрович"],
  ortodontiia: ["Шевчук Сергій Миколайович", "Острогляд Євгеній Сергійович"],
  hnatolohiia: ["Острогляд Євгеній Сергійович"],
  "dytiacha-stomatolohiia": ["Єгоренкова Тетяна Вікторівна"],
}

/**
 * A dynamic zone's table: the owner, then the component by id and type, as
 * a polymorphic pair rather than one join column.
 */
type ZoneJoin = Omit<ComponentJoin, "inverseJoinColumn"> & {
  morphColumn: { idColumn: { name: string } }
  orderBy?: Record<string, string>
}

type Linked = {
  documentId: string
  page?: null | { documentId: string; slug?: string | null }
  doctors?: { documentId: string }[] | null
}

/** Whether it went through: false where it failed, which it has logged. */
export async function linkDoctors(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => link(strapi))

    return true
  } catch (error) {
    logError(error, "The doctors could not be linked to the services")

    return false
  }
}

async function link(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const populate = {
    page: { fields: ["slug"] },
    doctors: { fields: ["name"] },
  }
  const directions = (await strapi
    .documents(DIRECTION)
    .findMany({ populate } as never)) as unknown as Linked[]

  // A database not seeded yet: the seed runs this again once it is.
  if (directions.length === 0) {
    return
  }

  const linked = await linkTeams(strapi, directions)
  const team = await teamPageRows(strapi)

  if (!team) {
    logger.info("«Лікарі» waits for the team page to be published")

    return
  }

  const subdirections = (await strapi
    .documents(SUBDIRECTION)
    .findMany({ populate } as never)) as unknown as Linked[]

  for (const [entries, title, before] of [
    [directions, DIRECTION_TITLE, "sections.price-list"],
    [subdirections, PROCEDURE_TITLE, "sections.faq"],
  ] as const) {
    for (const entry of entries) {
      if (entry.page) {
        await placeBlock(strapi, entry.page.documentId, title, before, team)
      }
    }
  }

  if (linked) {
    await strapi.store.set({ ...DONE, value: true })
  }

  await revalidatePages(strapi)
}

/**
 * Links each direction to its dentists, where it has none yet. Whether every
 * dentist named was found: one renamed since is left for an editor to link,
 * and warned of at each start until then.
 */
async function linkTeams(strapi: Core.Strapi, directions: Linked[]) {
  let found = true

  const doctors = (await strapi
    .documents(DOCTOR)
    .findMany({ fields: ["name"] })) as unknown as {
    documentId: string
    name: string
  }[]
  const byName = new Map(doctors.map((doctor) => [doctor.name, doctor]))

  for (const direction of directions) {
    const names = TEAMS[direction.page?.slug ?? ""]

    if (!names || (direction.doctors?.length ?? 0) > 0) {
      continue
    }

    const ids = names.flatMap((name) => {
      const doctor = byName.get(name)

      if (!doctor) {
        found = false
        logger.warn("A doctor to link is not in the database", { name })
      }

      return doctor ? [doctor.documentId] : []
    })

    if (ids.length > 0) {
      await strapi.documents(DIRECTION).update({
        documentId: direction.documentId,
        data: { doctors: ids },
      } as never)
    }
  }

  return found
}

/**
 * The team page's rows — the draft and the published, as a link to a page
 * holds both — or null while it has no published one.
 */
async function teamPageRows(strapi: Core.Strapi) {
  const rows = (await strapi.db.query(PAGE).findMany({
    where: { fullPath: TEAM_PATH, locale: "uk" },
    select: ["id", "publishedAt"],
  })) as { id: number; publishedAt?: string | null }[]

  return rows.some((row) => row.publishedAt) ? rows.map((row) => row.id) : null
}

/**
 * Puts an empty «Лікарі» block — it fills itself from the links — in every
 * row of the page that has none, before the first block of the given kind,
 * or last where there is none.
 */
async function placeBlock(
  strapi: Core.Strapi,
  pageDocumentId: string,
  title: string,
  before: string,
  teamPageIds: number[]
) {
  const content = joinOf<ZoneJoin>(strapi, PAGE, "content")
  const blockLink = joinOf<ComponentJoin>(strapi, BLOCK, "link")
  const linkPage = joinOf<RelationJoin>(strapi, LINK, "page")
  const linkLook = joinOf<ComponentJoin>(strapi, LINK, "decorations")
  const look = strapi.db.metadata.get(DECORATIONS as never)
  const ofLink = pivotOf(linkLook)
  const block = strapi.db.metadata.get(BLOCK as never)
  const link = strapi.db.metadata.get(LINK as never)
  const zone = pivotOf(content as unknown as ComponentJoin)
  const ofBlock = pivotOf(blockLink)
  const order = Object.keys(content.orderBy ?? {})[0] ?? "order"
  const owner = content.joinColumn.name
  const cmp = content.morphColumn.idColumn.name
  const schema = strapi.db.getSchemaName()
  const rows = (await strapi.db.query(PAGE).findMany({
    where: { documentId: pageDocumentId },
    select: ["id"],
  })) as { id: number }[]

  await strapi.db.connection.transaction(async (trx) => {
    const table = (name: string) =>
      schema ? trx(name).withSchema(schema) : trx(name)

    for (const { id } of rows) {
      const ofPage = () =>
        table(content.name).where(owner, id).where(zone.field, content.on.field)

      if (await ofPage().where(zone.type, BLOCK).first()) {
        continue
      }

      const anchor = await ofPage()
        .where(zone.type, before)
        .orderBy(order)
        .first(order)
      const last = await ofPage()
        .max({ [order]: order })
        .first()
      const place = anchor
        ? Number(anchor[order])
        : Number(last?.[order] ?? 0) + 1

      await ofPage().where(order, ">=", place).increment(order, 1)

      const [blockRow] = await table(block.tableName)
        .insert({
          [columnOf(block, "title")]: title,
          [columnOf(block, "display")]: "row",
        })
        .returning("id")
      const blockId = typeof blockRow === "object" ? blockRow.id : blockRow

      if (teamPageIds.length > 0) {
        const [linkRow] = await table(link.tableName)
          .insert({
            [columnOf(link, "type")]: "page",
            [columnOf(link, "label")]: TEAM_LABEL,
            [columnOf(link, "newTab")]: false,
          })
          .returning("id")
        const linkId = typeof linkRow === "object" ? linkRow.id : linkRow

        await table(linkPage.name).insert(
          teamPageIds.map((pageId) => ({
            [linkPage.joinColumn.name]: linkId,
            [linkPage.inverseJoinColumn.name]: pageId,
          }))
        )
        await table(blockLink.name).insert({
          [blockLink.joinColumn.name]: blockId,
          [blockLink.inverseJoinColumn.name]: linkId,
          [ofBlock.type]: LINK,
          [ofBlock.field]: blockLink.on.field,
        })

        // The seed's button look (seed/baseline/shared.mjs BUTTON).
        const [lookRow] = await table(look.tableName)
          .insert({
            [columnOf(look, "variant")]: "default",
            [columnOf(look, "size")]: "lg",
            [columnOf(look, "hasIcons")]: false,
          })
          .returning("id")

        await table(linkLook.name).insert({
          [linkLook.joinColumn.name]: linkId,
          [linkLook.inverseJoinColumn.name]:
            typeof lookRow === "object" ? lookRow.id : lookRow,
          [ofLink.type]: DECORATIONS,
          [ofLink.field]: linkLook.on.field,
        })
      }

      await table(content.name).insert({
        [owner]: id,
        [cmp]: blockId,
        [zone.type]: BLOCK,
        [zone.field]: content.on.field,
        [order]: place,
      })
    }
  })

  logger.info("«Лікарі» placed on a page", { page: pageDocumentId })
}

/** Tells the site to refetch the pages: the writes here bypass it. */
async function revalidatePages(strapi: Core.Strapi) {
  try {
    await strapi.service("api::revalidate.revalidate").run({ uid: PAGE })
  } catch (error) {
    logError(error, "Revalidating the pages after the doctors failed")
  }
}
