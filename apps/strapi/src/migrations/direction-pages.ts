import type { Core } from "@strapi/strapi"

import { extendDirectionPage } from "./direction-blocks"
import { DIRECTION_PAGES } from "./direction-pages-data"
import { withMigrationLock } from "./lock"
import { publishedContent, revalidatePaths } from "./procedure-pages"
import { logError, logger } from "../utils/logging"

/**
 * Gives the six direction pages besides gnathology what its page got in
 * December 2026: the signs to see the doctor and the questions people ask,
 * after the list of procedures, and a title and description in search that
 * name what people look for and what it costs (./direction-pages-data.ts).
 * No new pages.
 *
 * The pages are rewritten from what is published, so an editor's draft not
 * yet published there gives way; a page that has signs or questions already
 * (an editor's) does not get them twice, and a title or description in
 * search is only changed where it is still the seed's.
 *
 * Done once all six are published and extended; until then it runs again at
 * each start, and a page it extended is passed over.
 */

const DONE = { type: "strapi", name: "migrations", key: "direction-pages" }
const LOCK = "migrations:direction-pages"

/** Whether it went through: false where it failed, which it has logged. */
export async function addDirectionBlocks(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => add(strapi))

    return true
  } catch (error) {
    logError(error, "The direction pages could not be extended")

    return false
  }
}

async function add(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const changed: string[] = []
  let waiting = false

  for (const text of DIRECTION_PAGES) {
    const fullPath = `/poslugy/${text.slug}`
    const page = await publishedContent(strapi, fullPath)

    if (!page?.content) {
      logger.info("A direction page waits to be published", { fullPath })
      waiting = true
      continue
    }

    if (await extendDirectionPage(strapi, page, text)) {
      changed.push(fullPath)
    }
  }

  if (changed.length > 0) {
    await revalidatePaths(strapi, changed)
  }

  if (!waiting) {
    await strapi.store.set({ ...DONE, value: true })
    logger.info("The direction pages extended", { pages: changed.length })
  }
}
