import type { Core } from "@strapi/strapi"

import { withMigrationLock } from "./lock"
import { columnOf } from "./tables"
import { logError, logger } from "../utils/logging"

/**
 * Keeps the case-study chips where they stood when they became a choice.
 *
 * The works block used to follow its tabs with a chip for every treatment told
 * end to end wherever it found one — on its own page or on the page its link
 * leads to. In December 2026 the clinic asked for them to be an editor's
 * choice (`showCaseStudies`), off unless asked for, so that a doctor's works
 * are not followed by the clinic's cases. A block from before has the field
 * empty, and is given the chips it showed; one written since has it set,
 * either way, and is left alone.
 *
 * Done once, the first time there are blocks to look at, so a block left
 * empty later by some other road is not turned on behind an editor's back.
 * The pages are revalidated after: one rendered while the field was empty
 * showed no chips.
 */

const BLOCK = "sections.results"
const FIELD = "showCaseStudies"
const PAGE = "api::page.page"
const DONE = { type: "strapi", name: "migrations", key: "case-study-chips" }
const LOCK = "migrations:case-study-chips"

/** Whether it went through: false where it failed, which it has logged. */
export async function keepCaseStudyChips(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => keep(strapi))

    return true
  } catch (error) {
    logError(error, "The case-study chips could not be kept")

    return false
  }
}

async function keep(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const block = strapi.db.metadata.get(BLOCK as never)
  const column = columnOf(block, FIELD)
  const schema = strapi.db.getSchemaName()
  const table = schema
    ? strapi.db.connection(block.tableName).withSchema(schema)
    : strapi.db.connection(block.tableName)
  // A database not seeded yet: the seed writes its blocks with the field.
  if (!(await table.clone().first("id"))) {
    return
  }

  const filled = await table
    .clone()
    .whereNull(column)
    .update({ [column]: true })

  await strapi.store.set({ ...DONE, value: true })

  if (filled > 0) {
    logger.info("Case-study chips kept on works blocks", { blocks: filled })
    await revalidatePages(strapi)
  }
}

/**
 * Tells the site to refetch the pages. A failure is logged, not thrown: the
 * chips are kept either way, and the day-long cache refreshes them.
 */
async function revalidatePages(strapi: Core.Strapi) {
  try {
    await strapi.service("api::revalidate.revalidate").run({ uid: PAGE })
  } catch (error) {
    logError(error, "Revalidating the pages after the case-study chips failed")
  }
}
