import type { Core } from "@strapi/strapi"

import { KIDS_PAGES } from "./kids-procedure-pages-data"
import { withMigrationLock } from "./lock"
import { pickProcedurePrices, procedureTablesPicked } from "./price-catalog"
import { addProcedurePages, revalidatePaths } from "./procedure-pages"
import { logError, logger } from "../utils/logging"

/**
 * Gives the children's procedures their pages: «Дружні огляди», «Запобігання
 * карієсу» and «Лікування», under /poslugy/dytiacha-stomatolohiia, as
 * «Виправлення прикусу» has one.
 *
 * The live site was given pages only for the procedures the clinic leads
 * with; in December 2026 it asked for these three too. Each is written
 * around its own copy (./kids-procedure-pages-data.ts) in the blocks of
 * «Виправлення прикусу» as it stands (see ./procedure-pages.ts). The page is
 * published, hung under its direction, linked from its procedure, and its
 * price table picks its lines from the list.
 *
 * Done once that page is published; until then it runs again at each start.
 * A path that holds a page already — the seed's, or an editor's — is left
 * as it is.
 */

const DONE = { type: "strapi", name: "migrations", key: "kids-procedure-pages" }
const LOCK = "migrations:kids-procedure-pages"

const DIRECTION_PATH = "/poslugy/dytiacha-stomatolohiia"

/** Whether it went through: false where it failed, which it has logged. */
export async function addKidsProcedurePages(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => add(strapi))

    return true
  } catch (error) {
    logError(error, "The children's procedure pages could not be added")

    return false
  }
}

async function add(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const result = await addProcedurePages(strapi, {
    directionPath: DIRECTION_PATH,
    directionName: "Дитяча стоматологія",
    templatePath: `${DIRECTION_PATH}/vypravlennia-prykusu`,
    pages: KIDS_PAGES,
  })

  if (!result) {
    logger.info("The children's procedure pages wait for their direction")

    return
  }

  // The pages written here have tables without lines: they pick them from
  // the list — also where a run that stopped after writing a page left its
  // table empty. The seed's and editors' pages are left as they are. Not
  // done while a table has none: the next start picks again.
  const slugs = result.own.map((text) => text.slug)

  if (slugs.length > 0) {
    const tried = await pickProcedurePrices(strapi, slugs)

    if (!tried || !(await procedureTablesPicked(strapi, slugs))) {
      logger.warn("The children's procedure pages' prices are not picked yet")

      return
    }
  }

  await strapi.store.set({ ...DONE, value: true })

  if (result.added.length > 0) {
    await revalidatePaths(strapi, [
      "/poslugy",
      DIRECTION_PATH,
      ...result.added.map((text) => `${DIRECTION_PATH}/${text.slug}`),
    ])
  }
}
