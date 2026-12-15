import fs from "node:fs"
import path from "node:path"

import type { Core } from "@strapi/strapi"

import { KIDS_PAGES, type ProcedurePageText } from "./kids-procedure-pages-data"
import { withMigrationLock } from "./lock"
import { pickProcedurePrices } from "./price-catalog"
import { logError, logger } from "../utils/logging"

/**
 * Gives the children's procedures their pages: «Дружні огляди», «Запобігання
 * карієсу» and «Лікування», under /poslugy/dytiacha-stomatolohiia, as
 * «Виправлення прикусу» has one.
 *
 * The live site was given pages only for the procedures the clinic leads
 * with; in December 2026 it asked for these three too. Each is written as
 * the seed writes a procedure page, around its own copy
 * (./kids-procedure-pages-data.ts), and takes the rest from «Виправлення
 * прикусу» as it stands: the hero's photographs, the dentists, the promises,
 * the buttons and the link to the direction's prices, so that what an
 * editor changed there holds here too. Each symptom and step card gets its
 * photograph, from seed/media (uploaded once, or found in the library where
 * it is there already); a card whose file is missing goes without, which the
 * design allows for. The page is published, hung under its direction, linked from its procedure, and its
 * price table picks its lines from the list.
 *
 * Done once that page is published; until then it runs again at each start.
 * A path that holds a page already — the seed's, or an editor's — is left
 * as it is.
 */

const PAGE = "api::page.page"
const SUBDIRECTION = "api::subdirection.subdirection"
const LOCALE = "uk"
const DONE = { type: "strapi", name: "migrations", key: "kids-procedure-pages" }
const LOCK = "migrations:kids-procedure-pages"

const DIRECTION_PATH = "/poslugy/dytiacha-stomatolohiia"
const DIRECTION_NAME = "Дитяча стоматологія"
const TEMPLATE_PATH = `${DIRECTION_PATH}/vypravlennia-prykusu`
const SERVICES_PATH = "/poslugy"

const CLINIC_NAME = "Нова Посмішка"
const PHONE = "093 762 05 00"

type Entry = Record<string, unknown> & { id?: number; documentId?: string }
type Block = Entry & { __component: string }
type PageRef = { documentId: string; fullPath?: string | null }
/** The library ids of a page's card photographs, null where one is missing. */
type Photos = { s: (number | null)[]; k: (number | null)[] }
type Attribute = {
  type: string
  component?: string
  repeatable?: boolean
  multiple?: boolean
  relation?: string
  components?: string[]
}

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

  const direction = await publishedPage(strapi, DIRECTION_PATH)
  const template = direction
    ? ((await strapi.documents(PAGE).findFirst({
        locale: LOCALE,
        status: "published",
        filters: { fullPath: TEMPLATE_PATH },
        populate: { content: { on: zonePopulate(strapi) } },
      } as never)) as unknown as (PageRef & { content?: Block[] }) | null)
    : null

  // A database not seeded yet, or the pages not published: the seed writes
  // these pages itself.
  if (!direction || !template?.content) {
    logger.info("The children's procedure pages wait for their direction")

    return
  }

  const added: ProcedurePageText[] = []

  for (const text of KIDS_PAGES) {
    const fullPath = `${DIRECTION_PATH}/${text.slug}`

    if (await anyPage(strapi, fullPath)) {
      continue
    }

    const photos = await cardPhotos(strapi, text)
    const page = (await strapi.documents(PAGE).create({
      locale: LOCALE,
      data: pageData(
        strapi,
        text,
        photos,
        fullPath,
        direction,
        template.content
      ),
    } as never)) as unknown as PageRef

    await strapi
      .documents(PAGE)
      .publish({ documentId: page.documentId, locale: LOCALE } as never)
    await linkProcedure(strapi, text.name, page)
    added.push(text)
    logger.info("A children's procedure page added", { fullPath })
  }

  await strapi.store.set({ ...DONE, value: true })

  if (added.length === 0) {
    return
  }

  // The tables were written without lines: they pick them from the list.
  await pickProcedurePrices(
    strapi,
    added.map((text) => text.slug)
  )
  await revalidate(strapi, [
    SERVICES_PATH,
    DIRECTION_PATH,
    ...added.map((text) => `${DIRECTION_PATH}/${text.slug}`),
  ])
}

/** The new page: its own copy in the template's blocks. */
function pageData(
  strapi: Core.Strapi,
  text: ProcedurePageText,
  photos: Photos,
  fullPath: string,
  direction: PageRef,
  template: Block[]
) {
  const content = template.flatMap((block): Entry[] => {
    const own = rewrite(block, text, photos)

    return own
      ? [
          {
            __component: block.__component,
            ...input(strapi, block.__component, own),
          },
        ]
      : []
  })

  return {
    slug: text.slug,
    fullPath,
    title: `${text.name} в Житомирі`,
    breadcrumbTitle: text.name,
    parent: direction.documentId,
    seo: {
      metaTitle: `${text.name} в Житомирі — «${CLINIC_NAME}»`,
      metaDescription: text.intro,
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: fullPath,
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: text.name,
        description: text.intro,
        provider: { "@type": "Dentist", name: CLINIC_NAME, telephone: PHONE },
      },
    },
    content,
  }
}

/**
 * A template block with the procedure's own words, or null for a block the
 * page goes without: the works, which a procedure only shows where it has
 * some.
 */
function rewrite(
  block: Block,
  text: ProcedurePageText,
  photos: Photos
): Block | null {
  const photo = (part: "s" | "k", index: number) => {
    const id = photos[part][index]

    return id ? { image: { media: { id }, alt: text.photos[part][index] } } : {}
  }

  switch (block.__component) {
    case "sections.hero":
      return {
        ...block,
        title: `<h1>${text.name}<br><strong>в Житомирі</strong></h1>`,
        description: `<p>${text.intro}</p>`,
      }
    case "sections.symptoms":
      return {
        ...block,
        items: text.symptoms.map(([title, icon], index) => ({
          title,
          icon,
          ...photo("s", index),
        })),
      }
    case "sections.steps":
      return {
        ...block,
        steps: text.steps.map(([title, body], index) => ({
          title,
          text: body,
          ...photo("k", index),
        })),
      }
    case "sections.faq":
      return {
        ...block,
        accordions: text.faq.map(([question, answer]) => ({
          question,
          answer,
        })),
      }
    case "sections.price-list":
      return {
        ...block,
        title: `Ціни: ${text.name.toLowerCase()}`,
        prices: [],
      }
    case "sections.results":
      return null

    default:
      return block
  }
}

/**
 * The populate of every block the page's zone allows, every component in
 * them, every file and every relation: enough to write the block back.
 */
function zonePopulate(strapi: Core.Strapi) {
  const zone = attributesOf(strapi, PAGE).content as Attribute

  return Object.fromEntries(
    (zone.components ?? []).map((uid) => [uid, componentPopulate(strapi, uid)])
  )
}

function componentPopulate(strapi: Core.Strapi, uid: string): object | true {
  const populate: Record<string, unknown> = {}

  for (const [name, attribute] of Object.entries(attributesOf(strapi, uid))) {
    if (attribute.type === "component" && attribute.component) {
      populate[name] = componentPopulate(strapi, attribute.component)
    } else if (attribute.type === "media") {
      populate[name] = { fields: ["id"] }
    } else if (attribute.type === "relation") {
      populate[name] = { fields: ["documentId"] }
    }
  }

  return Object.keys(populate).length > 0 ? { populate } : true
}

/**
 * A component as read, as the document service takes it to write: no ids,
 * files by id, relations by documentId.
 */
function input(strapi: Core.Strapi, uid: string, value: Entry) {
  const data: Record<string, unknown> = {}

  for (const [name, attribute] of Object.entries(attributesOf(strapi, uid))) {
    if (value[name] !== undefined) {
      data[name] = fieldInput(strapi, attribute, value[name])
    }
  }

  return data
}

/** One field of a component, as `input` writes it. */
function fieldInput(strapi: Core.Strapi, attribute: Attribute, field: unknown) {
  const each = (convert: (item: Entry) => unknown) => {
    if (Array.isArray(field)) {
      return field.map((item: Entry) => convert(item))
    }

    return field ? convert(field as Entry) : null
  }

  if (attribute.type === "component" && attribute.component) {
    const component = attribute.component

    return each((item) => input(strapi, component, item))
  }

  if (attribute.type === "media") {
    return each((file) => file.id)
  }

  if (attribute.type === "relation") {
    return each((entry) => entry.documentId)
  }

  return field
}

function attributesOf(strapi: Core.Strapi, uid: string) {
  type Models = Record<string, { attributes: Record<string, Attribute> }>
  const contentTypes = strapi.contentTypes as unknown as Models
  const components = strapi.components as unknown as Models
  const model = uid.startsWith("api::") ? contentTypes[uid] : components[uid]

  return model?.attributes ?? {}
}

/** The page's card photographs, in the order of its symptoms and steps. */
async function cardPhotos(
  strapi: Core.Strapi,
  text: ProcedurePageText
): Promise<Photos> {
  const part = (key: "s" | "k", count: number) =>
    Promise.all(
      Array.from({ length: count }, (_, index) =>
        mediaFile(strapi, `card-${text.slug}-${key}${index + 1}`)
      )
    )

  return {
    s: await part("s", text.symptoms.length),
    k: await part("k", text.steps.length),
  }
}

/**
 * The library's file of that name, as the seed names them, uploaded from
 * seed/media where the library lacks it; null where neither has it.
 */
async function mediaFile(strapi: Core.Strapi, name: string) {
  const existing = (await strapi
    .documents("plugin::upload.file")
    .findFirst({ filters: { name }, fields: ["id"] } as never)) as null | {
    id: number
  }

  if (existing) {
    return existing.id
  }

  const file = `${name}.webp`
  const filepath = path.join(strapi.dirs.app.root, "seed", "media", file)

  if (!fs.existsSync(filepath)) {
    logger.warn("A children's card photograph is missing", { file })

    return null
  }

  const [created] = (await strapi
    .plugin("upload")
    .service("upload")
    .upload({
      data: { fileInfo: { name, folder: null } },
      files: {
        filepath,
        originalFilename: file,
        mimetype: "image/webp",
        size: fs.statSync(filepath).size,
      },
    })) as { id: number }[]

  return created?.id ?? null
}

/** The page at the path, published, or null while it has none. */
async function publishedPage(strapi: Core.Strapi, fullPath: string) {
  return (await strapi.documents(PAGE).findFirst({
    locale: LOCALE,
    status: "published",
    filters: { fullPath },
    fields: ["fullPath"],
  } as never)) as unknown as PageRef | null
}

/** Whether a page is at the path, published or only a draft. */
async function anyPage(strapi: Core.Strapi, fullPath: string) {
  const page = await strapi.documents(PAGE).findFirst({
    locale: LOCALE,
    status: "draft",
    filters: { fullPath },
    fields: ["fullPath"],
  } as never)

  return Boolean(page)
}

/**
 * Links the procedure to its page, where it has none: its card on the
 * direction's and the services' pages then leads there.
 */
async function linkProcedure(strapi: Core.Strapi, name: string, page: PageRef) {
  const procedure = (await strapi.documents(SUBDIRECTION).findFirst({
    filters: { name, direction: { name: DIRECTION_NAME } },
    populate: { page: { fields: ["fullPath"] } },
  } as never)) as unknown as null | {
    documentId: string
    page?: PageRef | null
  }

  if (!procedure) {
    logger.warn("A children's procedure to link is not in the database", {
      name,
    })

    return
  }

  if (procedure.page) {
    return
  }

  await strapi.documents(SUBDIRECTION).update({
    documentId: procedure.documentId,
    data: { page: page.documentId },
  } as never)
}

/**
 * Tells the site to refetch the pages by their paths, as the admin's button
 * does, and then everything tagged a page: the procedure cards link to the
 * new pages wherever they stand.
 */
async function revalidate(strapi: Core.Strapi, fullPaths: string[]) {
  try {
    const service = strapi.service("api::revalidate.revalidate")

    await service.run({ uid: PAGE, fullPaths, locale: LOCALE })
    await service.run({ uid: PAGE })
  } catch (error) {
    logError(error, "Revalidating the pages after the children's pages failed")
  }
}
