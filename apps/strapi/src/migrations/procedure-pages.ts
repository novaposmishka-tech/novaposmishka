import fs from "node:fs"
import path from "node:path"

import type { Core } from "@strapi/strapi"

import { logError, logger } from "../utils/logging"

/**
 * What the start-up migrations that give procedures their pages share: a
 * procedure page written as the seed writes one
 * (seed/baseline/subservices.mjs), around its own copy, in the blocks of a
 * published page of the same kind on the live site — so that what an editor
 * changed there (the hero's photographs, the dentists, the promises, the
 * buttons) holds on the new page too. Each symptom and step card gets its
 * photograph from seed/media, uploaded once; a card whose file is missing
 * goes without, which the design allows for.
 *
 * Also the means to write a page's blocks back: read with `zonePopulate`,
 * converted with `input`.
 */

export const PAGE = "api::page.page"
export const SUBDIRECTION = "api::subdirection.subdirection"
export const LOCALE = "uk"

const CLINIC_NAME = "Нова Посмішка"
const PHONE = "093 762 05 00"

export type ProcedurePageText = {
  name: string
  slug: string
  intro: string
  symptoms: [title: string, icon: string][]
  steps: [title: string, text: string][]
  faq: [question: string, answer: string][]
  /** What the photographs show, for the symptom (s) and step (k) cards. */
  photos: { s: string[]; k: string[] }
  /** The page's own title in search, where it is not «<name> в Житомирі». */
  metaTitle?: string
}

export type Entry = Record<string, unknown> & {
  id?: number
  documentId?: string
}
export type Block = Entry & { __component: string }
export type PageRef = { documentId: string; fullPath?: string | null }
/** A page as `publishedContent` reads it. */
export type Page = PageRef & { content?: Block[]; seo?: Entry | null }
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

export type ProcedurePagesPlan = {
  /** The direction's page, which the new pages hang under. */
  directionPath: string
  /** The direction's name, as its procedures are filed under it. */
  directionName: string
  /** A published procedure page of the direction, whose blocks are taken. */
  templatePath: string
  pages: ProcedurePageText[]
}

/**
 * The pages these migrations wrote, by documentId: written down as each is
 * made, so a run that stopped after making one finishes it, and a page at
 * the same path that is the seed's or an editor's is told from it.
 */
const WRITTEN = {
  type: "strapi",
  name: "migrations",
  key: "procedure-pages-written",
}

/** What `addProcedurePages` did. */
export type ProcedurePagesResult = {
  /** The pages written in this run. */
  added: ProcedurePageText[]
  /** The pages these migrations wrote, in this run or an earlier one. */
  own: ProcedurePageText[]
}

/**
 * Writes, publishes and links each page of the plan whose path is free, and
 * finishes one an earlier run wrote but did not publish or link.
 * Null while the direction or the template is not published — a database
 * not seeded yet, whose seed writes these pages itself.
 */
export async function addProcedurePages(
  strapi: Core.Strapi,
  plan: ProcedurePagesPlan
): Promise<ProcedurePagesResult | null> {
  const direction = await publishedPage(strapi, plan.directionPath)
  const template = direction
    ? await publishedContent(strapi, plan.templatePath)
    : null

  if (!direction || !template?.content) {
    return null
  }

  const result: ProcedurePagesResult = { added: [], own: [] }
  const written = new Set(((await strapi.store.get(WRITTEN)) ?? []) as string[])

  for (const text of plan.pages) {
    const fullPath = `${plan.directionPath}/${text.slug}`
    const existing = await draftPage(strapi, fullPath)

    // A page there already: this one's from a run that stopped after writing
    // it, which is finished — published and linked — or the seed's or an
    // editor's, left as it is (an unpublished one may be so on purpose), but
    // for the link of a procedure that has none to a published page.
    if (existing) {
      const own = written.has(existing.documentId)

      if (own) {
        result.own.push(text)
      }

      await finish(strapi, plan, text, existing, own)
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

    written.add(page.documentId)
    await strapi.store.set({ ...WRITTEN, value: [...written] })
    await strapi
      .documents(PAGE)
      .publish({ documentId: page.documentId, locale: LOCALE } as never)
    await linkProcedure(strapi, plan.directionName, text.name, page)
    result.added.push(text)
    result.own.push(text)
    logger.info("A procedure page added", { fullPath })
  }

  return result
}

/** The published page at the path with all its blocks and its SEO, or null. */
export async function publishedContent(strapi: Core.Strapi, fullPath: string) {
  const seo = attributesOf(strapi, PAGE).seo as Attribute

  return (await strapi.documents(PAGE).findFirst({
    locale: LOCALE,
    status: "published",
    filters: { fullPath },
    populate: {
      content: { on: zonePopulate(strapi) },
      seo: componentPopulate(strapi, seo.component ?? ""),
    },
  } as never)) as unknown as Page | null
}

/** A field of a page, as read, as the document service takes it to write. */
export function pageFieldInput(
  strapi: Core.Strapi,
  name: string,
  value: unknown
) {
  return fieldInput(strapi, attributesOf(strapi, PAGE)[name], value)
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

    return own ? [blockInput(strapi, own)] : []
  })

  return {
    slug: text.slug,
    fullPath,
    title: `${text.name} в Житомирі`,
    breadcrumbTitle: text.name,
    parent: direction.documentId,
    seo: {
      metaTitle: text.metaTitle ?? `${text.name} в Житомирі — «${CLINIC_NAME}»`,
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
        items: iconCards(text.symptoms, photos.s, text.photos.s, "icon"),
      }
    case "sections.steps":
      return {
        ...block,
        steps: iconCards(text.steps, photos.k, text.photos.k, "text"),
      }
    case "sections.faq":
      return { ...block, accordions: accordions(text.faq) }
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
 * Cards of a symptom or step block: the title, the second word in the field
 * named (a symptom's icon, a step's text), and the photograph where there is
 * one.
 */
export function iconCards(
  cards: [string, string][],
  ids: (number | null)[],
  alts: string[],
  field: "icon" | "text"
) {
  return cards.map(([title, second], index) => {
    const id = ids[index]

    return {
      title,
      [field]: second,
      ...(id && { image: { media: { id }, alt: alts[index] } }),
    }
  })
}

export function accordions(faq: [string, string][]) {
  return faq.map(([question, answer]) => ({ question, answer }))
}

/** A block as the document service takes it to write. */
export function blockInput(strapi: Core.Strapi, block: Block): Block {
  return {
    __component: block.__component,
    ...input(strapi, block.__component, block),
  }
}

/**
 * The populate of every block the page's zone allows, every component in
 * them, every file and every relation: enough to write the block back.
 */
export function zonePopulate(strapi: Core.Strapi) {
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

/**
 * The photographs of a page's cards, by the slug they are named for, in the
 * order of its symptoms and steps.
 */
export async function cardPhotos(
  strapi: Core.Strapi,
  text: Pick<ProcedurePageText, "slug" | "symptoms" | "steps">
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
    logger.warn("A card photograph is missing", { file })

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
export async function publishedPage(strapi: Core.Strapi, fullPath: string) {
  return (await strapi.documents(PAGE).findFirst({
    locale: LOCALE,
    status: "published",
    filters: { fullPath },
    fields: ["fullPath"],
  } as never)) as unknown as PageRef | null
}

/** The page at the path, published or only a draft, or null. */
async function draftPage(strapi: Core.Strapi, fullPath: string) {
  return (await strapi.documents(PAGE).findFirst({
    locale: LOCALE,
    status: "draft",
    filters: { fullPath },
    fields: ["fullPath"],
  } as never)) as unknown as PageRef | null
}

/**
 * A page found at the procedure's path: published where an earlier run wrote
 * it and did not get to publish it, and linked from the procedure once it is
 * published.
 */
async function finish(
  strapi: Core.Strapi,
  plan: ProcedurePagesPlan,
  text: ProcedurePageText,
  page: PageRef,
  own: boolean
) {
  let published = Boolean(await publishedPage(strapi, page.fullPath ?? ""))

  if (!published && !own) {
    logger.warn("A procedure's path holds an unpublished page, left as it is", {
      fullPath: page.fullPath,
    })
  }

  if (!published && own) {
    await strapi
      .documents(PAGE)
      .publish({ documentId: page.documentId, locale: LOCALE } as never)
    published = true
    logger.info("A procedure page published", { fullPath: page.fullPath })
  }

  if (published) {
    await linkProcedure(strapi, plan.directionName, text.name, page)
  }
}

/**
 * Links the procedure to its page, where it has none: its card on the
 * direction's and the services' pages then leads there.
 */
async function linkProcedure(
  strapi: Core.Strapi,
  directionName: string,
  name: string,
  page: PageRef
) {
  const procedure = (await strapi.documents(SUBDIRECTION).findFirst({
    filters: { name, direction: { name: directionName } },
    populate: { page: { fields: ["fullPath"] } },
  } as never)) as unknown as null | {
    documentId: string
    page?: PageRef | null
  }

  if (!procedure) {
    logger.warn("A procedure to link is not in the database", { name })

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
export async function revalidatePaths(
  strapi: Core.Strapi,
  fullPaths: string[]
) {
  try {
    const service = strapi.service("api::revalidate.revalidate")

    await service.run({ uid: PAGE, fullPaths, locale: LOCALE })
    await service.run({ uid: PAGE })
  } catch (error) {
    logError(error, "Revalidating the pages after a migration failed")
  }
}

/**
 * Writes the page's blocks, and its SEO where given, to its draft from what
 * was read published, and publishes it.
 */
export async function rewritePage(
  strapi: Core.Strapi,
  page: Page,
  content: Block[],
  seo?: Entry | null
) {
  await strapi.documents(PAGE).update({
    documentId: page.documentId,
    locale: LOCALE,
    data: {
      content: content.map((block) => blockInput(strapi, block)),
      ...(seo && { seo: pageFieldInput(strapi, "seo", seo) }),
    },
  } as never)
  await strapi
    .documents(PAGE)
    .publish({ documentId: page.documentId, locale: LOCALE } as never)
}
