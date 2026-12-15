import type { Core } from "@strapi/strapi"

// Must stay first so configured telemetry exporters initialize before the rest
// of the server is loaded.
import "./instrumentation"
import { registerDoctorPageMiddleware } from "./documentMiddlewares/doctorPage"
import { registerAutoRevalidateMiddleware } from "./documentMiddlewares/revalidate"
import { registerAdminUserSubscriber } from "./lifeCycles/adminUser"
import { registerUserSubscriber } from "./lifeCycles/user"
import { keepCaseStudyChips } from "./migrations/case-study-chips"
import { updateDiagnosticsPrices } from "./migrations/diagnostics-prices"
import { replaceDirectionLists } from "./migrations/direction-lists"
import { addDirectionBlocks } from "./migrations/direction-pages"
import { fixDoctorCredentials } from "./migrations/doctor-credentials"
import { linkDoctors } from "./migrations/doctor-links"
import { addDoctorPages } from "./migrations/doctor-pages"
import { addGnathologyPages } from "./migrations/gnathology-pages"
import { addKidsProcedurePages } from "./migrations/kids-procedure-pages"
import { fillPriceCatalog } from "./migrations/price-catalog"
import { addPricesMenuLink } from "./migrations/prices-menu"
import { addScanGuideStudies } from "./migrations/scan-guide-studies"
import { logger } from "./utils/logging"

export default {
  /**
   * An asynchronous register function that runs before
   * your app is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register() {},

  /**
   * An asynchronous bootstrap function that runs before
   * your app gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    logger.info("Strapi bootstrap started")

    registerAdminUserSubscriber({ strapi })
    registerUserSubscriber({ strapi })

    // Register automatic frontend revalidation middleware for content changes
    registerAutoRevalidateMiddleware({ strapi })

    // A page belongs to one doctor at most.
    registerDoctorPageMiddleware({ strapi })

    // One-off: the direction pages' hand-typed lists become the Subservices
    // block. A no-op once done.
    await replaceDirectionLists(strapi)

    // One-off: the price tables typed into the pages become the Price
    // collections, and the prices page joins the menu once it exists. Each is
    // a no-op once done. Run once the server listens, not before: the first
    // run takes about a minute, and a server that is not listening by then is
    // taken for dead (Heroku gives it 60 s) and killed mid-run, to start the
    // same run again. And only by a server: a script that loads Strapi and
    // closes it (the seed check) would cut the run off — the seed runs them
    // itself. Each catches its own errors, and holds a lock so no other
    // process runs it alongside. The doctors' credentials are put right the
    // same way, so that the server doing it revalidates the pages naming them.
    strapi.server.httpServer.once("listening", () => {
      setImmediate(runStartupMigrations, strapi)
    })

    logger.info("Strapi bootstrap completed")
  },
}

/** The start-up migrations, one after the other; each catches its own errors. */
async function runStartupMigrations(strapi: Core.Strapi) {
  await fillPriceCatalog(strapi)
  // Before anything that picks the list's lines by name: it renames one.
  await updateDiagnosticsPrices(strapi)
  await addPricesMenuLink(strapi)
  await fixDoctorCredentials(strapi)
  await linkDoctors(strapi)
  // Before the doctors' pages, whose works blocks are written without chips.
  await keepCaseStudyChips(strapi)
  await addDoctorPages(strapi)
  await addScanGuideStudies(strapi)
  // After the price list, whose lines the new pages' tables pick.
  await addKidsProcedurePages(strapi)
  await addGnathologyPages(strapi)
  await addDirectionBlocks(strapi)
}
