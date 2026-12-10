import type { Core } from "@strapi/strapi"

import { withMigrationLock } from "./lock"
import { logError, logger } from "../utils/logging"

/**
 * Puts «Ціни» in the header's menu, after «Послуги», once the prices page
 * exists.
 *
 * The menu is the Navbar's list of items, and the document service can only
 * write a component list whole — which, tried, dropped the «Усі послуги» row
 * from the «Послуги» item it wrote back. So the one new item is put in
 * straight through the tables, and the items already there are not touched:
 * the ones after «Послуги» move down a place to make room.
 *
 * It runs at start-up until the page is published and linked, and is a no-op
 * from then on — also where an editor has linked it already.
 */

const NAVBAR = "api::navbar.navbar"
const PAGE = "api::page.page"
const ITEM = "layout.navbar-item"
const LINK = "utilities.link"
const PATH = "/tsiny"
const LABEL = "Ціни"
const AFTER = "Послуги"
const DONE = { type: "strapi", name: "migrations", key: "prices-menu-link" }
const LOCK = "migrations:prices-menu"

type Link = {
  label?: string | null
  page?: null | { fullPath?: string | null }
}
type Item = {
  id: number
  label?: string | null
  link?: Link | null
  categoryItems?: Link[] | null
}

/** A component field's table: the owner, the component, which field. */
type ComponentJoin = {
  name: string
  joinColumn: { name: string }
  inverseJoinColumn: { name: string }
  on: { field: string }
  orderColumnName?: string
  /** The owner's, the component's, the field's and the type's columns. */
  pivotColumns?: string[]
}

type RelationJoin = {
  name: string
  joinColumn: { name: string }
  inverseJoinColumn: { name: string }
}

const LINK_POPULATE = { populate: { page: { fields: ["fullPath"] } } }

/** Whether it went through: false where it failed, which it has logged. */
export async function addPricesMenuLink(strapi: Core.Strapi) {
  try {
    // Checked for being done under the lock: two processes starting together
    // would otherwise each put «Ціни» in.
    await withMigrationLock(strapi, LOCK, () => addLink(strapi))

    return true
  } catch (error) {
    logError(error, "Adding the prices page to the menu failed")

    return false
  }
}

async function addLink(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  // Every row of the page — the draft and the published — as a link to a
  // page is kept to both.
  const pages = (await strapi.db.query(PAGE).findMany({
    where: { fullPath: PATH, locale: "uk" },
    select: ["id", "publishedAt"],
  })) as {
    id: number
    publishedAt?: string | null
  }[]

  // Not until the page is out: a link made to a draft alone would point
  // the public menu nowhere, and is never made again once this is done.
  if (pages.every((page) => !page.publishedAt)) {
    return
  }

  const navbar = (await strapi.documents(NAVBAR).findFirst({
    locale: "uk",
    populate: {
      navbarItems: {
        populate: { link: LINK_POPULATE, categoryItems: LINK_POPULATE },
      },
    },
  } as never)) as null | { id: number; navbarItems?: Item[] }

  if (!navbar) {
    return
  }

  const items = navbar.navbarItems ?? []
  const linked = items.some(
    (item) =>
      item.link?.page?.fullPath === PATH ||
      item.categoryItems?.some((link) => link.page?.fullPath === PATH)
  )

  if (!linked) {
    const after = items.find(
      (item) => (item.label ?? item.link?.label) === AFTER
    )

    await insertItem(
      strapi,
      Number(navbar.id),
      after ? Number(after.id) : null,
      pages.map((page) => page.id)
    )

    logger.info("«Ціни» added to the menu", { after: after ? AFTER : null })

    try {
      // Written past the document service, so the site is told here: it
      // keeps the menu for a day otherwise.
      await strapi.service("api::revalidate.revalidate").run({ uid: NAVBAR })
    } catch (error) {
      logError(error, "Revalidating the menu after adding «Ціни» failed")
    }
  }

  await strapi.store.set({ ...DONE, value: true })
}

/** Puts a menu item linking to the given page rows after the given item. */
async function insertItem(
  strapi: Core.Strapi,
  navbarId: number,
  afterId: number | null,
  pageIds: number[]
) {
  const navbarItems = joinOf<ComponentJoin>(strapi, NAVBAR, "navbarItems")
  const itemLink = joinOf<ComponentJoin>(strapi, ITEM, "link")
  const linkPage = joinOf<RelationJoin>(strapi, LINK, "page")
  const item = strapi.db.metadata.get(ITEM as never)
  const link = strapi.db.metadata.get(LINK as never)
  const menu = pivotOf(navbarItems)
  const ofItem = pivotOf(itemLink)
  const schema = strapi.db.getSchemaName()

  await strapi.db.connection.transaction(async (trx) => {
    const table = (name: string) =>
      schema ? trx(name).withSchema(schema) : trx(name)
    const order = navbarItems.orderColumnName ?? "order"
    const owner = navbarItems.joinColumn.name
    const cmp = navbarItems.inverseJoinColumn.name
    const ofMenu = () =>
      table(navbarItems.name)
        .where(owner, navbarId)
        .where(menu.field, navbarItems.on.field)

    // The new item's place: right after «Послуги», or at the end.
    const anchor = afterId
      ? await ofMenu().where(cmp, afterId).first(order)
      : await ofMenu()
          .max({ [order]: order })
          .first()
    const place = Number(anchor?.[order] ?? 0) + 1

    await ofMenu().where(order, ">=", place).increment(order, 1)

    const [itemRow] = await table(item.tableName)
      .insert({
        [columnOf(item, "isCategoryLink")]: true,
        [columnOf(item, "label")]: null,
      })
      .returning("id")
    const [linkRow] = await table(link.tableName)
      .insert({
        [columnOf(link, "type")]: "page",
        [columnOf(link, "label")]: LABEL,
        [columnOf(link, "newTab")]: false,
      })
      .returning("id")
    const itemId = typeof itemRow === "object" ? itemRow.id : itemRow
    const linkId = typeof linkRow === "object" ? linkRow.id : linkRow

    await table(linkPage.name).insert(
      pageIds.map((pageId) => ({
        [linkPage.joinColumn.name]: linkId,
        [linkPage.inverseJoinColumn.name]: pageId,
      }))
    )
    await table(itemLink.name).insert({
      [itemLink.joinColumn.name]: itemId,
      [itemLink.inverseJoinColumn.name]: linkId,
      [ofItem.type]: LINK,
      [ofItem.field]: itemLink.on.field,
    })
    await table(navbarItems.name).insert({
      [owner]: navbarId,
      [cmp]: itemId,
      [menu.type]: ITEM,
      [menu.field]: navbarItems.on.field,
      [order]: place,
    })
  })
}

/** An attribute's column, as the database layer names it. */
function columnOf(meta: { attributes: object }, attribute: string) {
  const column = (
    meta.attributes as Record<string, undefined | { columnName?: string }>
  )[attribute]?.columnName

  if (!column) {
    throw new Error(`${attribute} has no column`)
  }

  return column
}

/** A component table's columns for the field and the component's type. */
function pivotOf(join: ComponentJoin) {
  const columns = join.pivotColumns ?? []
  const field = columns[2]
  const type = columns[3]

  if (!field || !type) {
    throw new Error(`${join.name} names no field or type column`)
  }

  return { field, type }
}

/** The join table behind an attribute, as the database layer names it. */
function joinOf<T>(strapi: Core.Strapi, uid: string, attribute: string) {
  const meta = strapi.db.metadata.get(uid as never)
  const join = (meta.attributes[attribute] as { joinTable?: T }).joinTable

  if (!join) {
    throw new Error(`${uid}.${attribute} has no join table`)
  }

  return join
}
