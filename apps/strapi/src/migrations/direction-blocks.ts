import type { Core } from "@strapi/strapi"

import {
  accordions,
  type Block,
  cardPhotos,
  type Entry,
  iconCards,
  type Page,
  rewritePage,
} from "./procedure-pages"
import { logger } from "../utils/logging"

/**
 * What the migrations that extend a direction's page share: its signs to see
 * the doctor and its questions, after its list of procedures, as the seed
 * writes them (seed/baseline/services.mjs), and its title and description in
 * search. Each symptom card gets its photograph from seed/media
 * (card-<slug>-s<n>), uploaded once.
 */

/** A direction page's own blocks and words in search. */
export type DirectionBlocksText = {
  slug: string
  /** The seed's title and description in search, and what they become. */
  metaTitle: { from: string; to: string }
  metaDescription: { from: string; to: string }
  symptomsTitle: string
  symptoms: [title: string, icon: string][]
  /** What the symptom cards' photographs show. */
  photos: string[]
  faqTitle: string
  faq: [question: string, answer: string][]
}

/** The line under a page's questions, as the seed writes it. */
export const FAQ_SUBTITLE =
  "Не знайшли відповіді? Залиште заявку або зателефонуйте — адміністратор підкаже чи з’єднає з лікарем."

/** The button under the signs, as the seed writes it. */
const SIGNS_LINK = {
  type: "external",
  href: "#lead-form-section",
  newTab: false,
  decorations: null,
  label: "Записатися на огляд",
}

/**
 * Adds the direction page's signs and questions after its list of
 * procedures — a kind of block the page has already (an editor's) is not
 * added twice — and gives its title and description in search their new
 * words where they are still the seed's. The button under the signs leads
 * where the template's does, where a template block is given. Whether the
 * page changed.
 */
export async function extendDirectionPage(
  strapi: Core.Strapi,
  page: Page,
  text: DirectionBlocksText,
  template: Block[] = []
) {
  const content = [...(page.content ?? [])]
  const has = (uid: string) => content.some((b) => b.__component === uid)
  const added: Block[] = []

  if (!has("sections.symptoms")) {
    const photos = await cardPhotos(strapi, {
      slug: text.slug,
      symptoms: text.symptoms,
      steps: [],
    })
    const own = (
      template.find((b) => b.__component === "sections.symptoms")
        ?.callToAction as Entry | null | undefined
    )?.link as Entry | null | undefined

    added.push({
      __component: "sections.symptoms",
      title: text.symptomsTitle,
      items: iconCards(text.symptoms, photos.s, text.photos, "icon"),
      callToAction: {
        name: "Впізнали себе? Запишіться на огляд",
        description: "Огляд і план лікування — за 1 візит",
        link: { ...SIGNS_LINK, ...own, label: SIGNS_LINK.label },
      },
    })
  }

  if (!has("sections.faq")) {
    added.push({
      __component: "sections.faq",
      layout: "cards",
      title: text.faqTitle,
      subTitle: FAQ_SUBTITLE,
      accordions: accordions(text.faq),
    })
  }

  // After the list of procedures; at the end where there is none.
  const list = content.findIndex(
    (b) => b.__component === "sections.subservices"
  )

  content.splice(list === -1 ? content.length : list + 1, 0, ...added)

  const seo = retitled(page.seo, {
    metaTitle: text.metaTitle,
    metaDescription: text.metaDescription,
  })

  if (added.length === 0 && seo === page.seo) {
    return false
  }

  await rewritePage(strapi, page, content, seo)
  logger.info("A direction page extended", { fullPath: page.fullPath })

  return true
}

/**
 * The SEO with each field given its new value where it still holds the old,
 * and the structured data's description with the description; the same
 * object where nothing changes.
 */
export function retitled(
  seo: Entry | null | undefined,
  fields: Record<string, { from: string; to: string }>
) {
  if (!seo) {
    return seo
  }

  const changes = Object.entries(fields).filter(
    ([name, { from }]) => seo[name] === from
  )

  if (changes.length === 0) {
    return seo
  }

  const next: Entry = { ...seo }

  for (const [name, { to }] of changes) {
    next[name] = to
  }

  const data = seo.structuredData as Record<string, unknown> | null
  const description = fields.metaDescription

  if (description && data?.description === description.from) {
    next.structuredData = { ...data, description: description.to }
  }

  return next
}
