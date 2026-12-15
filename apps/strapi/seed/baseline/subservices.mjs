/**
 * The services index (/poslugy) and the sub-service pages under each of the
 * seven directions (/poslugy/terapiia/likuvannia-kariiesu and the rest).
 *
 * Every sub-service page is the same run of sections around its own copy,
 * which lives in ./subservices.data.mjs: the hero, the signs that bring a
 * patient in, the steps of the procedure, the works where the clinic has any
 * to show, the dentists who do it (./doctor-links.mjs), the questions, the
 * clinic's promises, and a short price table that points back at the
 * direction's full one: its lines are picked from the Price collection.
 * The dentists came off these pages in November on the clinic's instruction
 * and went back on in December 2026 at its request.
 *
 * The design leaves a frame for a photograph on every symptom and every
 * step. The procedures the clinic leads with have them (./card-photos.mjs);
 * on the rest they are an editor's to add, card by card, and a card without
 * one is drawn as the icon and the words. The hero is the one photograph a
 * page cannot do without, so it opens on its direction's.
 */

import { CARD_PHOTOS } from "./card-photos.mjs"
import { works } from "./cases.mjs"
import { doctorsBlock, PROCEDURE_DOCTORS } from "./doctor-links.mjs"
import { HERO_IMAGES, SERVICE_SLUGS } from "./services.mjs"
import {
  advantageSetRef,
  anchor,
  BUTTON,
  BUTTON_ON_DARK,
  CLINIC_NAME,
  image,
  pageLink,
  PHONES,
} from "./shared.mjs"
import { SUBSERVICES } from "./subservices.data.mjs"

const LEAD_FORM = "#lead-form-section"

/** A direction's name, by its slug: "terapiia" is "Терапія". */
const DIRECTION_NAME = Object.fromEntries(
  SERVICE_SLUGS.map(({ card, slug }) => [slug, card])
)

/** Why patients choose the clinic: the block picks the set "Основний". */
const ADVANTAGES = {
  __component: "sections.advantages",
  set: advantageSetRef("Основний"),
}

/**
 * The procedure's examples. The block finds its works by itself — those the
 * Work collection files under this procedure — so it is only placed where
 * there are some: the design's empty "before / after" frames are not seeded.
 */
function worksOf(name) {
  if (works.every((work) => work.subdirection !== name)) {
    return []
  }

  return [
    {
      __component: "sections.results",
      title: "Приклади робіт",
      display: "carousel",
      showCaseStudies: true,
      link: pageLink("Дивитись усі роботи", "nashi-roboty", BUTTON_ON_DARK),
    },
  ]
}

/** The photograph of a symptom (s) or step (k) card, where there is one. */
function cardPhoto(slug, part, index) {
  const alt = CARD_PHOTOS[slug]?.[part]?.[index]

  return alt ? { image: image(`card-${slug}-${part}${index + 1}`, alt) } : {}
}

function subservicePage({
  name,
  slug,
  direction,
  metaTitle,
  intro,
  symptoms,
  steps,
  faq,
}) {
  const fullPath = `/poslugy/${direction}/${slug}`
  const directionName = DIRECTION_NAME[direction]

  return {
    slug,
    fullPath,
    __parentSlug: direction,
    title: `${name} в Житомирі`,
    breadcrumbTitle: name,
    seo: {
      metaTitle: metaTitle ?? `${name} в Житомирі — «${CLINIC_NAME}»`,
      metaDescription: intro,
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: fullPath,
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name,
        description: intro,
        provider: {
          "@type": "Dentist",
          name: CLINIC_NAME,
          telephone: PHONES[0],
        },
      },
    },
    content: [
      {
        __component: "sections.hero",
        ...HERO_IMAGES[direction],
        title: `<h1>${name}<br><strong>в Житомирі</strong></h1>`,
        description: `<p>${intro}</p>`,
        links: [anchor("Записатися на прийом", LEAD_FORM, BUTTON_ON_DARK)],
        showContacts: true,
      },
      {
        __component: "sections.symptoms",
        title: "Коли варто звернутися до лікаря",
        items: symptoms.map(([title, icon], index) => ({
          title,
          icon,
          ...cardPhoto(slug, "s", index),
        })),
        callToAction: {
          name: "Впізнали себе? Запишіться на огляд",
          description: "Огляд і план лікування — за 1 візит",
          link: anchor("Записатися на огляд", LEAD_FORM),
        },
      },
      {
        __component: "sections.steps",
        title: "Як проходить процедура",
        steps: steps.map(([title, text], index) => ({
          title,
          text,
          ...cardPhoto(slug, "k", index),
        })),
      },
      ...worksOf(name),
      doctorsBlock(PROCEDURE_DOCTORS),
      {
        __component: "sections.faq",
        layout: "cards",
        title: "Часті запитання",
        subTitle:
          "Не знайшли відповіді? Залиште заявку або зателефонуйте — адміністратор підкаже чи з’єднає з лікарем.",
        accordions: faq.map(([question, answer]) => ({ question, answer })),
      },
      ADVANTAGES,
      {
        __component: "sections.price-list",
        title: `Ціни: ${name.toLowerCase()}`,
        // The lines are Price entries the block picks — see the migration
        // src/migrations/price-catalog.ts, which has each page's table pick
        // the ones it showed once the list exists.
        note: "Точну вартість лікар визначає після огляду.",
        link: pageLink(`Усі ціни розділу «${directionName}»`, direction),
      },
    ],
  }
}

export const subservicePages = SUBSERVICES.map(subservicePage)

const INDEX_DESCRIPTION =
  "Сучасна стоматологія для всієї родини — від профілактики та лікування карієсу до імплантації й виправлення прикусу. Оберіть напрямок, щоб дізнатися більше та переглянути ціни."

export const servicesIndexPage = {
  slug: "poslugy",
  fullPath: "/poslugy",
  title: "Наші послуги",
  breadcrumbTitle: "Послуги",
  seo: {
    metaTitle: `Послуги — стоматологія «${CLINIC_NAME}» в Житомирі`,
    // Its own sentence: the one on the page runs past the 160 characters a
    // description is allowed.
    metaDescription:
      "Послуги стоматології «Нова Посмішка» в Житомирі: терапія, ортопедія, хірургія, ортодонтія, пародонтологія, дитяча стоматологія та гнатологія.",
    applicationName: CLINIC_NAME,
    metaRobots: "index,follow",
    canonicalUrl: "/poslugy",
  },
  content: [
    {
      __component: "sections.hero",
      title: "<h1>Наші Послуги</h1>",
      description: `<p>${INDEX_DESCRIPTION}</p>`,
    },
    {
      __component: "sections.service-explorer",
      title: "Оберіть напрямок",
      // The list is the directions and their procedures (directions.mjs).
      callToAction: {
        name: "Не знаєте, з чого почати?",
        description:
          "Запишіться на консультацію — лікар визначить, яка допомога вам потрібна.",
        icon: image("services-8", ""),
        link: anchor("Записатися на консультацію", LEAD_FORM, BUTTON),
      },
      urgentTitle: "Терміново болить зуб?",
      urgentDescription: "Зателефонуйте — підберемо найближчий вільний час.",
    },
  ],
}
