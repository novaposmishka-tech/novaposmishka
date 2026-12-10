/**
 * The prices page (/tsiny): the hero, and the whole price list under it.
 *
 * It holds no price either. The list is the Price category and Price entries,
 * and the catalog block draws all of it; the block's own fields only name the
 * section of the categories no direction owns.
 */

import { HERO_IMAGES } from "./services.mjs"
import {
  anchor,
  BUTTON_ON_DARK,
  CLINIC_NAME,
  image,
  pageLink,
} from "./shared.mjs"

const DESCRIPTION =
  "Повний прайс клініки за напрямками. Остаточну вартість лікар визначить після огляду та діагностики."

export const pricesPage = {
  slug: "tsiny",
  fullPath: "/tsiny",
  title: "Ціни на послуги в Житомирі",
  breadcrumbTitle: "Ціни",
  seo: {
    metaTitle: "Ціни на стоматологічні послуги в Житомирі — «Нова Посмішка»",
    metaDescription:
      "Прайс стоматології «Нова Посмішка» в Житомирі: терапія, ортопедія, хірургія, ортодонтія, пародонтологія, дитяча стоматологія та гнатологія.",
    applicationName: CLINIC_NAME,
    metaRobots: "index,follow",
    canonicalUrl: "/tsiny",
  },
  content: [
    {
      __component: "sections.hero",
      ...HERO_IMAGES.terapiia,
      title: "<h1>Ціни на послуги<br><strong>в Житомирі</strong></h1>",
      description: `<p>${DESCRIPTION}</p>`,
      links: [
        anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
      ],
    },
    {
      __component: "sections.price-catalog",
      commonName: "Діагностика",
      commonTitle: "Діагностика та анестезія",
      commonDescription:
        "Консультації, знімки та анестезія — спільні для всіх напрямків.",
      commonIcon: image("services-8", ""),
      commonLink: pageLink("Усі послуги", "poslugy"),
    },
  ],
}
