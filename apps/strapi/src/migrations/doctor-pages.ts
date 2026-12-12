import type { Core } from "@strapi/strapi"
import { errors } from "@strapi/utils"

import { DOCTOR_PAGES, type DoctorPageText } from "./doctor-pages-data"
import { withMigrationLock } from "./lock"
import { logError, logger } from "../utils/logging"

/**
 * Gives every dentist a page of their own under /likari, which the doctor
 * cards across the site link to, and fills in what the page says of them.
 *
 * The page opens on two blocks of its own, the hero and «Про лікаря», which
 * take the words from the doctor whose page it is. Below them stand the
 * site's works block, which on a doctor's page shows that doctor's works,
 * and the «Лікарі» block, which shows the clinic's other doctors; the form
 * below them is the footer's, as on every page. A doctor's text the clinic has written already is kept: only
 * an empty field is filled. A doctor who has a page keeps it.
 *
 * Asked for by the clinic in December 2026 with the designer's handoff. It is
 * done once the team page is published and the doctors are in the database;
 * until then it runs again at each start, and what it did already it does not
 * do twice. A doctor named in the data but no longer in the database —
 * renamed or removed by an editor since — is warned of once and left to them.
 */

const DOCTOR = "api::doctor.doctor"
const PAGE = "api::page.page"
const LOCALE = "uk"
const DONE = { type: "strapi", name: "migrations", key: "doctor-pages" }
const LOCK = "migrations:doctor-pages"

const TEAM_PATH = "/likari"
const SERVICES_PATH = "/poslugy"
const SERVICES_LABEL = "Усі послуги"
const WORKS_PATH = "/nashi-roboty"
const WORKS_TITLE = "Роботи лікаря"
const WORKS_LABEL = "Дивитись усі роботи"
const TEAM_TITLE = "Інші лікарі клініки"
const TEAM_LABEL = "Уся команда"

/** The seed's button looks (seed/baseline/shared.mjs), for the links. */
const BUTTON = { variant: "default", size: "lg", hasIcons: false }
const BUTTON_ON_DARK = { variant: "secondary", size: "lg", hasIcons: false }
const CITY = " у Житомирі"
const TITLE_MAX = 60
const DESCRIPTION_MAX = 160

/** The rating the hero puts first, as the home page's hero shows it. */
const RATING = { label: "рейтинг клініки в Google", score: 4.8 }

type Doctor = {
  documentId: string
  name: string
  shortName?: string | null
  role?: string | null
  nameGenitive?: string | null
  lead?: string | null
  quote?: string | null
  about?: string | null
  facts?: unknown[] | null
  page?: null | PageRef
}

type PageRef = {
  documentId: string
  fullPath?: string | null
  publishedAt?: string | null
}

/** Whether it went through: false where it failed, which it has logged. */
export async function addDoctorPages(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => add(strapi))

    return true
  } catch (error) {
    logError(error, "The doctors' pages could not be added")

    return false
  }
}

async function add(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const doctors = (await strapi.documents(DOCTOR).findMany({
    fields: [
      "name",
      "shortName",
      "role",
      "nameGenitive",
      "lead",
      "quote",
      "about",
    ],
    populate: { facts: true, page: { fields: ["fullPath"] } },
  } as never)) as unknown as Doctor[]

  // A database not seeded yet: the seed runs this again once it is.
  if (doctors.length === 0) {
    return
  }

  const team = await publishedPage(strapi, TEAM_PATH)

  if (!team) {
    logger.info("The doctors' pages wait for the team page to be published")

    return
  }

  const links = {
    services: await publishedPage(strapi, SERVICES_PATH),
    works: await publishedPage(strapi, WORKS_PATH),
  }

  // The pages' links lead there: written without them, they would stay
  // without them.
  if (!links.services || !links.works) {
    logger.info("The doctors' pages wait for the services and works pages", {
      services: Boolean(links.services),
      works: Boolean(links.works),
    })

    return
  }

  const byName = new Map(doctors.map((doctor) => [doctor.name, doctor]))
  const touched: string[] = []

  for (const [name, text] of Object.entries(DOCTOR_PAGES)) {
    const doctor = byName.get(name)

    // Renamed or removed in the admin since: theirs is an editor's to give.
    if (!doctor) {
      logger.warn("A doctor to give a page is not in the database", { name })
      continue
    }

    const path = await givePage(strapi, doctor, text, team, links)

    if (path) {
      touched.push(path)
    }
  }

  // Once: a doctor not found is warned of above, not looked for at every
  // start.
  await strapi.store.set({ ...DONE, value: true })

  // The cards link to the pages now: every page showing them changes.
  if (touched.length > 0) {
    await revalidate(strapi, [TEAM_PATH, ...touched])
  }
}

/**
 * Gives the doctor their page — the one they have, the one at their
 * address, or a new one — and fills in their empty text, in one save: each
 * save of a doctor refetches the whole site. The page's path where anything
 * changed, or null where nothing did or no page was theirs to be given: a
 * page an editor keeps at the address, or another doctor's page. Their text
 * is filled in all the same.
 */
async function givePage(
  strapi: Core.Strapi,
  doctor: Doctor,
  text: DoctorPageText,
  team: PageRef,
  links: { services: PageRef; works: PageRef }
) {
  const fullPath = `${TEAM_PATH}/${text.slug}`
  const texts = emptyFields(doctor, text)
  const found = doctor.page ? null : await existingPage(strapi, fullPath)

  if (found === EDITORS_PAGE) {
    logger.warn("A doctor's address holds an editor's page; left to them", {
      name: doctor.name,
      fullPath,
    })
    await saveDoctor(strapi, doctor, texts)

    return null
  }

  const page =
    doctor.page ??
    found ??
    (await createPage(strapi, doctor, text, team, links))

  if (doctor.page) {
    return (await saveDoctor(strapi, doctor, texts))
      ? (page.fullPath ?? fullPath)
      : null
  }

  try {
    await saveDoctor(strapi, doctor, { ...texts, page: page.documentId })

    return page.fullPath ?? fullPath
  } catch (error) {
    // The page at the address is another doctor's: an editor's choice. The
    // guard refuses before anything is written, so the text goes on its own.
    if (!(error instanceof errors.ValidationError)) {
      throw error
    }

    logger.warn("A doctor's page could not be linked", {
      name: doctor.name,
      reason: error.message,
    })
    await saveDoctor(strapi, doctor, texts)

    return null
  }
}

/** Saves the fields on the doctor; false where there were none to save. */
async function saveDoctor(
  strapi: Core.Strapi,
  doctor: Doctor,
  data: Record<string, unknown>
) {
  if (Object.keys(data).length === 0) {
    return false
  }

  await strapi.documents(DOCTOR).update({
    documentId: doctor.documentId,
    data,
  } as never)

  return true
}

/** The doctor's text where theirs is empty. */
function emptyFields(doctor: Doctor, text: DoctorPageText) {
  const data: Record<string, unknown> = {}

  for (const key of [
    "role",
    "nameGenitive",
    "lead",
    "quote",
    "about",
  ] as const) {
    if (!doctor[key]?.trim()) {
      data[key] = text[key]
    }
  }

  if ((doctor.facts?.length ?? 0) === 0) {
    data.facts = text.facts.map(([value, note]) => ({ value, note }))
  }

  return data
}

/** The page at the path, published, or null while it has no published one. */
async function publishedPage(strapi: Core.Strapi, fullPath: string) {
  const page = (await strapi.documents(PAGE).findFirst({
    locale: LOCALE,
    status: "published",
    filters: { fullPath },
    fields: ["fullPath"],
  } as never)) as unknown as PageRef | null

  return page ?? null
}

/** What `existingPage` finds where a page of an editor's is at the address. */
const EDITORS_PAGE = Symbol("an editor's page")

type FoundPage = PageRef & { content?: { __component?: string }[] | null }

/**
 * The page this migration wrote at the path, or null where there is none.
 * A draft of it — a run cut off between creating and publishing it — is
 * published now. A page an editor wrote there, published or not, is theirs:
 * it is neither published nor linked, as the doctor's cards would lead to a
 * page that is not about them, or to none.
 */
async function existingPage(strapi: Core.Strapi, fullPath: string) {
  const find = (status: "draft" | "published") =>
    strapi.documents(PAGE).findFirst({
      locale: LOCALE,
      status,
      filters: { fullPath },
      fields: ["fullPath"],
      populate: { content: true },
    } as never) as unknown as Promise<FoundPage | null>

  const published = await find("published")
  const page = published ?? (await find("draft"))

  if (!page) {
    return null
  }

  if (!isOwnPage(page.content)) {
    return EDITORS_PAGE
  }

  if (!published) {
    await strapi
      .documents(PAGE)
      .publish({ documentId: page.documentId, locale: LOCALE } as never)
  }

  return page
}

/** The blocks this migration writes a doctor's page with, in their order. */
const OWN_BLOCKS = [
  "sections.doctor-hero",
  "sections.doctor-about",
  "sections.results",
  "sections.doctors",
]

/** Whether a page's blocks are the ones this migration writes. */
function isOwnPage(content: null | undefined | { __component?: string }[]) {
  return (
    content?.length === OWN_BLOCKS.length &&
    content.every((block, index) => block.__component === OWN_BLOCKS[index])
  )
}

/**
 * Creates the doctor's page under the team page, and publishes it — kept out
 * of search, and unlinked from the doctors' cards, until the clinic approves
 * it.
 */
async function createPage(
  strapi: Core.Strapi,
  doctor: Doctor,
  text: DoctorPageText,
  team: PageRef,
  links: { services: PageRef | null; works: PageRef | null }
) {
  const shortName = doctor.shortName?.trim() || doctor.name
  const role = lowerFirst(doctor.role?.trim() || text.role)
  const lead = doctor.lead?.trim() || text.lead
  const title = `${shortName} — ${role}`

  const page = (await strapi.documents(PAGE).create({
    locale: LOCALE,
    data: {
      slug: text.slug,
      fullPath: `${TEAM_PATH}/${text.slug}`,
      title: doctor.name,
      breadcrumbTitle: shortName,
      parent: team.documentId,
      seo: {
        metaTitle: clip(
          title.length + CITY.length <= TITLE_MAX ? title + CITY : title,
          TITLE_MAX
        ),
        metaDescription: clip(lead, DESCRIPTION_MAX),
        // Out of search, and out of the doctors' cards, until the clinic
        // approves the page: the editor then sets the robots to "all".
        metaRobots: "noindex,nofollow",
      },
      content: [
        {
          __component: "sections.doctor-hero",
          bookLabel: "Записатися до лікаря",
          rating: RATING,
        },
        {
          __component: "sections.doctor-about",
          ...pageLink("servicesLink", SERVICES_LABEL, links.services),
        },
        {
          __component: "sections.results",
          title: WORKS_TITLE,
          display: "carousel",
          showCaseStudies: false,
          ...pageLink("link", WORKS_LABEL, links.works, BUTTON_ON_DARK),
        },
        {
          __component: "sections.doctors",
          title: TEAM_TITLE,
          display: "row",
          ...pageLink("link", TEAM_LABEL, team, BUTTON),
        },
      ],
    },
  } as never)) as unknown as PageRef

  await strapi
    .documents(PAGE)
    .publish({ documentId: page.documentId, locale: LOCALE } as never)

  logger.info("A doctor's page added", { doctor: doctor.name })

  return page
}

/**
 * A link to the page, under the block's field of the given name, in the
 * look given; nothing where the page is not published, so the block goes
 * without it rather than with a dead link.
 */
function pageLink(
  field: string,
  label: string,
  page: PageRef | null,
  decorations?: Record<string, unknown>
) {
  return page
    ? {
        [field]: {
          type: "page",
          label,
          newTab: false,
          page: page.documentId,
          ...(decorations && { decorations }),
        },
      }
    : {}
}

/** The text with its first letter lowered: «Лікар-ортодонт, член WFO». */
function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

/** The text cut to the length, at a word, with an ellipsis where cut. */
function clip(text: string, max: number) {
  if (text.length <= max) {
    return text
  }

  const cut = text.slice(0, max - 1)

  const space = cut.lastIndexOf(" ")
  // One word longer than the room is cut where the room ends.
  const words = (space === -1 ? cut : cut.slice(0, space)).trimEnd()

  return `${/[,.:;—-]$/u.test(words) ? words.slice(0, -1).trimEnd() : words}…`
}

/**
 * Tells the site to refetch the doctors' pages and the team page by path, as
 * the admin's button does, and every page by tag: the cards on the service
 * pages link to the doctors' pages now.
 */
async function revalidate(strapi: Core.Strapi, fullPaths: string[]) {
  try {
    const service = strapi.service("api::revalidate.revalidate")

    await service.run({ uid: PAGE, fullPaths, locale: LOCALE })
    await service.run({ uid: PAGE })
  } catch (error) {
    logError(error, "Revalidating the pages after the doctors' pages failed")
  }
}
