import type { Core } from "@strapi/strapi"

import { withMigrationLock } from "./lock"
import {
  CATALOG,
  FORMER_NAMES,
  PRICES_TITLES,
  PROCEDURE_PRICES,
} from "./price-catalog.data"
import { logError, logger } from "../utils/logging"

/**
 * Moves the price list out of the pages and into the Price category and Price
 * collections.
 *
 * Every price table was typed into its page: the direction pages carried the
 * design's placeholder, and each procedure page a short copy of the
 * direction's lines. The list is now kept once: this fills the collections
 * from the clinic's list (./price-catalog.data.ts), gives each direction the
 * heading its prices go under on the prices page, and has every procedure
 * page's table pick the lines it showed — in the draft and the published
 * version alike. A direction page's table picks nothing: it shows the
 * direction's categories in full by itself.
 *
 * The rows the tables held are not read into the list: the list is the
 * clinic's own, newer. They are written to the log here, page by page, and
 * kept in the core store (key `strapi_migrations_price-tables-before-list`),
 * so a figure an editor had changed can be found and carried over by hand,
 * and then cleared from the tables the list now fills — the procedure tables
 * that picked their lines and the direction pages' — so that one an editor
 * later empties shows nothing, not the old rows the list replaced. A table
 * elsewhere keeps its rows, and the site still draws them: the list has
 * nothing to put in their place.
 *
 * The list is written in one transaction, so a start that fails halfway
 * leaves nothing behind for the next one to mistake for a finished list. Its
 * writes skip the revalidation each would otherwise send the site; the pages
 * are revalidated once, at the end.
 *
 * It runs once, at start-up, and from the seed once it has made the pages. A
 * database without the directions yet (a fresh one, before the seed) is left
 * for later. The seed, which writes procedure pages anew with tables that pick
 * nothing, has them pick their lines again (pickProcedurePrices).
 */

const CATEGORY = "api::price-category.price-category"
const PRICE = "api::price.price"
const DIRECTION = "api::direction.direction"
const SUBDIRECTION = "api::subdirection.subdirection"
const DONE = { type: "strapi", name: "migrations", key: "price-catalog-filled" }
const LOCK = "migrations:price-catalog"
/** The mark that the clinic's list was made into the collections. */
const MADE = { type: "strapi", name: "migrations", key: "price-catalog-made" }
/** Where the rows the tables held before the list are kept. */
const BEFORE = {
  type: "strapi",
  name: "migrations",
  key: "price-tables-before-list",
}

type Entry = { id: number | string; documentId: string }
type Linked = Entry & {
  page?: null | { slug?: string | null; fullPath?: string | null }
}

type JoinTable = {
  name: string
  joinColumn: { name: string }
  inverseJoinColumn: { name: string }
  orderColumnName?: string
}
type MorphJoinTable = {
  name: string
  joinColumn: { name: string }
  morphColumn: { idColumn: { name: string }; typeColumn: { name: string } }
}

/**
 * What a write is given so the revalidation middleware lets it pass without
 * telling the site: the mark the hierarchy's own writes carry.
 */
const QUIET = { updatedBy: null }

/** A line of the list, by its category's direction and name, then its own. */
const key = (direction: string | null, category: string, price: string) =>
  [direction ?? "", category, price].join("|")

/** Whether it went through: false where it failed, which it has logged. */
export async function fillPriceCatalog(strapi: Core.Strapi) {
  try {
    // Checked for being done under the lock, so a process that waited for
    // another's run finds it done rather than doing it again.
    await withMigrationLock(strapi, LOCK, () => fill(strapi))

    return true
  } catch (error) {
    // Nothing is marked done, so the next start tries again.
    logError(error, "Moving the prices into their collections failed")

    return false
  }
}

async function fill(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const directions = (await strapi.documents(DIRECTION).findMany({
    fields: ["name", "pricesTitle"],
    populate: { page: { fields: ["slug", "fullPath"] } },
  } as never)) as unknown as (Linked & { pricesTitle?: string | null })[]

  if (directions.length === 0) {
    logger.warn("No directions to file the prices under yet")

    return
  }

  const priceIds =
    // Made once, as the mark says — not as categories being there says: an
    // editor may add one by hand while this keeps failing.
    (await strapi.store.get(MADE))
      ? ((await readCatalog(strapi)) ?? new Map<string, number>())
      : await makeCatalog(strapi, directions)
  await titleDirections(strapi, directions)
  const placed = await placedTables(strapi)
  await logTypedTables(strapi, placed)
  const linked = await pickOnProcedurePages(strapi, priceIds, placed)
  await clearTypedTables(
    strapi,
    placed,
    filledDirectionPaths(directions, priceIds)
  )

  // Done once the list is there, procedure pages or not: a page made later
  // picks its lines from the seed that makes it, or from an editor.
  await strapi.store.set({ ...DONE, value: true })
  await revalidatePages(strapi)

  logger.info("The price list now lives in its collections", {
    prices: priceIds.size,
    blocks: linked,
  })
}

/**
 * Has the procedure pages' price tables that pick nothing pick their lines,
 * whether or not the list was moved already: for the seed, which writes the
 * pages anew, their tables empty. Given slugs, only the pages of those.
 * Whether it went through: false where it failed, which it has logged.
 */
export async function pickProcedurePrices(
  strapi: Core.Strapi,
  slugs?: Iterable<string>
) {
  const only = slugs ? new Set(slugs) : null

  try {
    await withMigrationLock(strapi, LOCK, async () => {
      const priceIds = await readCatalog(strapi)

      if (!priceIds) {
        return
      }

      const placed = (await placedTables(strapi)).filter(
        (entry) => !only || only.has(lastPart(entry.path))
      )
      const linked = await pickOnProcedurePages(strapi, priceIds, placed)

      if (linked > 0) {
        await revalidatePages(strapi)
        logger.info("Procedure pages picked their prices", { blocks: linked })
      }
    })

    return true
  } catch (error) {
    logError(error, "Picking the procedure pages' prices failed")

    return false
  }
}

/**
 * Whether the price table of each procedure page of those slugs that has one
 * picks a line: false where the list is not made yet, or has none of the
 * lines a table names (a category renamed, say) — a migration that picks
 * them then tries again at the next start.
 */
export async function procedureTablesPicked(
  strapi: Core.Strapi,
  slugs: Iterable<string>
) {
  const only = new Set(slugs)
  const placed = (await placedTables(strapi)).filter(
    ({ path }) =>
      isProcedurePath(path) &&
      only.has(lastPart(path)) &&
      PROCEDURE_PRICES[lastPart(path)]
  )

  if (placed.length === 0) {
    return true
  }

  const block = strapi.db.metadata.get("sections.price-list")
  const picks = (block.attributes.prices as { joinTable?: JoinTable }).joinTable

  if (!picks) {
    throw new Error("The price table's prices have no join table")
  }

  const owner = picks.joinColumn.name
  const rows = (await tables(
    strapi,
    strapi.db.connection
  )(picks.name)
    .whereIn(
      owner,
      placed.map((entry) => entry.block)
    )
    .distinct(owner)) as Record<string, number>[]
  const picked = new Set(rows.map((row) => Number(row[owner])))

  return placed.every((entry) => picked.has(Number(entry.block)))
}

/**
 * The paths of the direction pages the list has categories for. A direction
 * it has none for (its page renamed, say) keeps its typed table: the page
 * would otherwise be left with no prices at all.
 */
function filledDirectionPaths(
  directions: Linked[],
  priceIds: Map<string, number>
) {
  const filed = new Set(
    Array.from(priceIds.keys(), (line) => line.split("|", 1)[0])
  )

  return new Set(
    directions
      .filter((direction) => filed.has(direction.page?.slug ?? ""))
      .map((direction) => direction.page?.fullPath)
  )
}

/** The slug a page's path ends in. */
const lastPart = (path: string | null) => path?.split("/").pop() ?? ""

/**
 * Whether a path is a procedure page's — /poslugy/<direction>/<procedure> —
 * so a page elsewhere whose slug happens to match one is not taken for it.
 */
const isProcedurePath = (path: string | null) => {
  const parts = path?.split("/") ?? []

  return parts.length === 4 && parts[0] === "" && parts[1] === "poslugy"
}

/** Tells the site to refetch the pages: the writes here bypass it. */
async function revalidatePages(strapi: Core.Strapi) {
  try {
    await strapi
      .service("api::revalidate.revalidate")
      .run({ uid: "api::page.page" })
  } catch (error) {
    logError(error, "Revalidating the pages after the price list failed")
  }
}

/**
 * The price list's lines by key, each with its row id, as the editors left
 * them; null where the list has not been made yet.
 */
async function readCatalog(strapi: Core.Strapi) {
  if ((await strapi.documents(CATEGORY).count({})) === 0) {
    return null
  }

  const ids = new Map<string, number>()
  const categories = (await strapi.documents(CATEGORY).findMany({
    fields: ["name"],
    populate: {
      direction: { populate: { page: { fields: ["slug"] } } },
      prices: { fields: ["name"] },
    },
  } as never)) as unknown as {
    name: string
    direction?: Linked | null
    prices?: (Entry & { name: string })[]
  }[]

  for (const category of categories) {
    for (const price of category.prices ?? []) {
      ids.set(
        key(category.direction?.page?.slug ?? null, category.name, price.name),
        Number(price.id)
      )
    }
  }

  return ids
}

/**
 * Makes the list from the clinic's into the empty collections: the lines by
 * key, each with its row id.
 */
async function makeCatalog(strapi: Core.Strapi, directions: Linked[]) {
  const ids = new Map<string, number>()
  const subdirections = (await strapi.documents(SUBDIRECTION).findMany({
    fields: ["name"],
    populate: { page: { fields: ["slug"] } },
  } as never)) as unknown as Linked[]
  const bySlug = (entries: Linked[], slug?: string | null) =>
    slug
      ? entries.find((entry) => entry.page?.slug === slug)?.documentId
      : undefined

  // A direction the list names but whose page is not found (renamed, say)
  // would have its categories filed under none — shown as the shared ones,
  // for good once this is done. So nothing is made until every one is found.
  const missing = [
    ...new Set(
      CATALOG.flatMap((category) =>
        category.direction && !bySlug(directions, category.direction)
          ? [category.direction]
          : []
      )
    ),
  ]

  if (missing.length > 0) {
    throw new Error(
      `No direction has a page with the slug the price list names: ${missing.join(", ")}`
    )
  }

  await strapi.db.transaction(async () => {
    for (const [position, category] of CATALOG.entries()) {
      const direction = bySlug(directions, category.direction)
      // Keyed by the direction the category got, as the list is read back
      // (readCatalog): one whose direction is missing is filed under none.
      const filed = direction ? category.direction : null
      const created = await strapi.documents(CATEGORY).create({
        data: {
          name: category.name,
          direction,
          subdirection: bySlug(subdirections, category.subdirection),
          linkLabel: category.linkLabel,
          order: position + 1,
          ...QUIET,
        },
      } as never)

      for (const [
        index,
        [name, amount, amountTo],
      ] of category.prices.entries()) {
        const price = await strapi.documents(PRICE).create({
          data: {
            name,
            amount,
            amountTo,
            order: index + 1,
            category: created.documentId,
            ...QUIET,
          },
        } as never)

        ids.set(key(filed, category.name, name), Number(price.id))
      }
    }

    // In the same transaction: the list and the mark that it was made go
    // in together, or neither does.
    await strapi.store.set({ ...MADE, value: true })
  })

  return ids
}

/** Gives each direction without one the heading of its prices. */
async function titleDirections(
  strapi: Core.Strapi,
  directions: (Linked & { pricesTitle?: string | null })[]
) {
  for (const direction of directions) {
    const title = PRICES_TITLES[direction.page?.slug ?? ""]

    if (title && !direction.pricesTitle) {
      await strapi.documents(DIRECTION).update({
        documentId: direction.documentId,
        data: { pricesTitle: title, ...QUIET },
      } as never)
    }
  }
}

/** A price table on a page: the block's row id and the page's path. */
type Placed = { block: number; path: string | null }

/** A table in the app's schema, through the connection or a transaction. */
function tables(strapi: Core.Strapi, knex: Core.Strapi["db"]["connection"]) {
  const schema = strapi.db.getSchemaName()

  return (name: string) => (schema ? knex(name).withSchema(schema) : knex(name))
}

/** Every price table on a page, with the path of the page it stands on. */
async function placedTables(strapi: Core.Strapi): Promise<Placed[]> {
  const table = tables(strapi, strapi.db.connection)
  const page = strapi.db.metadata.get("api::page.page")
  const zone = (page.attributes.content as { joinTable?: MorphJoinTable })
    .joinTable

  if (!zone) {
    throw new Error("The page content has no join table")
  }

  const fullPath =
    (page.attributes.fullPath as { columnName?: string }).columnName ??
    "full_path"

  return table(zone.name)
    .join(
      page.tableName,
      `${page.tableName}.id`,
      `${zone.name}.${zone.joinColumn.name}`
    )
    .where(
      `${zone.name}.${zone.morphColumn.typeColumn.name}`,
      "sections.price-list"
    )
    .select({
      block: `${zone.name}.${zone.morphColumn.idColumn.name}`,
      path: `${page.tableName}.${fullPath}`,
    })
}

/**
 * Has each procedure page's price table pick its lines, where it picks none
 * yet. The tables are components, so the links are written straight into
 * their join table. How many links were written: none where there is no
 * procedure page.
 */
async function pickOnProcedurePages(
  strapi: Core.Strapi,
  priceIds: Map<string, number>,
  placed: Placed[]
) {
  const knex = strapi.db.connection
  const block = strapi.db.metadata.get("sections.price-list")
  const picks = (block.attributes.prices as { joinTable?: JoinTable }).joinTable

  if (!picks) {
    throw new Error("The price table's prices have no join table")
  }

  const owner = picks.joinColumn.name
  const target = picks.inverseJoinColumn.name

  // What is picked already is read in the same transaction the picks are
  // written in: a run that fails halfway leaves no table half-picked, which
  // the next run would take for picked and pass over.
  return knex.transaction(async (trx) => {
    const inTrx = tables(strapi, trx)
    const taken = new Set(
      (await inTrx(picks.name).select(owner)).map((row) => row[owner] as number)
    )
    const rows: Record<string, number>[] = []

    for (const { block: id, path } of placed) {
      const lines = isProcedurePath(path)
        ? PROCEDURE_PRICES[lastPart(path)]
        : undefined

      if (!lines || taken.has(id)) {
        continue
      }

      for (const [index, price] of lineIds(lines, priceIds, path).entries()) {
        rows.push({
          [owner]: id,
          [target]: price,
          ...(picks.orderColumnName && { [picks.orderColumnName]: index + 1 }),
        })
      }
    }

    for (let start = 0; start < rows.length; start += 200) {
      await inTrx(picks.name).insert(rows.slice(start, start + 200))
    }

    return rows.length
  })
}

/** The row ids of a page's lines; one missing from the list is logged. */
function lineIds(
  lines: (typeof PROCEDURE_PRICES)[string],
  priceIds: Map<string, number>,
  path: string | null
) {
  return lines.flatMap((line) => {
    const [direction, category, name] = line
    const former = FORMER_NAMES[name]
    const price =
      priceIds.get(key(direction, category, name)) ??
      (former === undefined
        ? undefined
        : priceIds.get(key(direction, category, former)))

    if (price === undefined) {
      logger.warn("A procedure's price is not in the list", {
        page: path,
        price: line.join(" / "),
      })

      return []
    }

    return [price]
  })
}

type TypedGroup = {
  title?: string | null
  rows?: { label?: string | null; price?: string | null }[] | null
}

/**
 * Writes to the log the rows each page's table held before the list, once
 * per page, so an editor's figure can be found after the move.
 */
async function logTypedTables(
  strapi: Core.Strapi,
  placed: { block: number; path: string | null }[]
) {
  const blocks = (await strapi.db
    .query("sections.price-list" as never)
    .findMany({
      where: { id: { $in: placed.map((entry) => entry.block) } },
      populate: { groups: { populate: { rows: true } } },
    })) as { id: number; groups?: TypedGroup[] | null }[]
  const byId = new Map(blocks.map((block) => [block.id, block.groups ?? []]))
  // A page's draft and published version are blocks of their own, and an
  // editor may have changed one only: each set of rows a page holds is
  // logged, the same set once.
  const logged = new Set<string>()
  const kept: { page: string; block: number; rows: string[] }[] = []

  for (const { block, path } of placed) {
    const groups = byId.get(block) ?? []
    const page = path ?? String(block)
    const rows = groups.flatMap((group) =>
      (group.rows ?? []).map(
        (row) =>
          `${group.title ?? ""} / ${row.label ?? ""} = ${row.price ?? ""}`
      )
    )
    const seen = `${page}\n${rows.join("\n")}`

    if (rows.length === 0 || logged.has(seen)) {
      continue
    }

    logged.add(seen)
    kept.push({ page, block, rows })
    logger.info("A price table's rows before the price list", {
      page,
      block,
      rows,
    })
  }

  // Kept in the database too, as a log is kept only so long: the store's
  // entry outlives the rows, which are cleared next. Added to, never
  // replaced: a run cut off after clearing some tables finds only the rest.
  if (kept.length > 0) {
    const before = ((await strapi.store.get(BEFORE)) ?? []) as typeof kept
    const known = new Set(before.map((entry) => entry.block))

    await strapi.store.set({
      ...BEFORE,
      value: [...before, ...kept.filter((entry) => !known.has(entry.block))],
    })
  }
}

/** A component field's table: the owner, the component, which field. */
type ComponentJoin = {
  name: string
  joinColumn: { name: string }
  inverseJoinColumn: { name: string }
  on: { field: string }
  /** The owner's, the component's, the field's and the type's columns. */
  pivotColumns?: string[]
}

/** The table behind a component field, with its field column. */
function componentJoin(strapi: Core.Strapi, uid: string, attribute: string) {
  const meta = strapi.db.metadata.get(uid as never)
  const join = (meta.attributes[attribute] as { joinTable?: ComponentJoin })
    .joinTable
  const field = join?.pivotColumns?.[2]

  if (!join || !field) {
    throw new Error(`${uid}.${attribute} has no component table`)
  }

  return { ...join, field }
}

/**
 * Empties the tables typed into the blocks the list now fills, once logged:
 * the procedure tables that picked their lines and the direction pages'. From
 * then on such a block shows the lines it picks, and one emptied by an editor
 * shows none — not the old rows the list replaced. Any other
 * block keeps its rows, which the site still draws.
 */
async function clearTypedTables(
  strapi: Core.Strapi,
  placed: Placed[],
  directionPaths: Set<string | null | undefined>
) {
  const picks = (
    strapi.db.metadata.get("sections.price-list").attributes.prices as {
      joinTable?: JoinTable
    }
  ).joinTable

  if (!picks || placed.length === 0) {
    return
  }

  const groups = componentJoin(strapi, "sections.price-list", "groups")
  const rows = componentJoin(strapi, "shared.price-group", "rows")
  const groupTable = strapi.db.metadata.get("shared.price-group" as never)
  const rowTable = strapi.db.metadata.get("shared.price-row" as never)

  await strapi.db.connection.transaction(async (trx) => {
    const table = tables(strapi, trx)
    // The tables the list fills: those picking lines, and the directions'.
    const picked = new Set(
      (
        await table(picks.name)
          .whereIn(
            picks.joinColumn.name,
            placed.map((entry) => entry.block)
          )
          .distinct(picks.joinColumn.name)
      ).map((row) => row[picks.joinColumn.name] as number)
    )
    const blocks = placed
      .filter(
        (entry) => picked.has(entry.block) || directionPaths.has(entry.path)
      )
      .map((entry) => entry.block)

    if (blocks.length === 0) {
      return
    }

    const ofBlocks = () =>
      table(groups.name)
        .whereIn(groups.joinColumn.name, blocks)
        .where(groups.field, groups.on.field)
    const groupIds = (
      await ofBlocks().select(groups.inverseJoinColumn.name)
    ).map((row) => row[groups.inverseJoinColumn.name] as number)

    if (groupIds.length === 0) {
      return
    }

    const ofGroups = () =>
      table(rows.name)
        .whereIn(rows.joinColumn.name, groupIds)
        .where(rows.field, rows.on.field)
    const rowIds = (await ofGroups().select(rows.inverseJoinColumn.name)).map(
      (row) => row[rows.inverseJoinColumn.name] as number
    )

    await ofGroups().delete()
    await table(rowTable.tableName).whereIn("id", rowIds).delete()
    await ofBlocks().delete()
    await table(groupTable.tableName).whereIn("id", groupIds).delete()

    logger.info("The price tables' typed rows are cleared", {
      groups: groupIds.length,
      rows: rowIds.length,
    })
  })
}
