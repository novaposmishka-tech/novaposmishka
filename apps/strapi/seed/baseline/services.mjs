/**
 * The seven service pages, one per card in the homepage's services grid.
 *
 * The copy comes from the Figma file: the hero, and the heading and the
 * paragraph over the list of what the service covers. The list itself is the
 * direction's sub-services, each with the sentence its own page opens on and
 * a link to that page — see ./subservices.data.mjs.
 *
 * The price table each page ends with holds no lines of its own: it shows the
 * direction's categories of the Price collection — see ./prices.mjs.
 *
 * Each page hangs under the services index (/poslugy, in ./subservices.mjs),
 * which is what puts "Послуги" in its breadcrumb trail, and carries the
 * sub-service pages of its direction under itself.
 */

import { CARD_PHOTOS } from "./card-photos.mjs"
import { DIRECTION_PAGES } from "./direction-blocks.data.mjs"
import { DIRECTION_DOCTORS, doctorsBlock } from "./doctor-links.mjs"
import { priceList } from "./prices.mjs"
import {
  anchor,
  BUTTON_ON_DARK,
  CLINIC_NAME,
  image,
  PHONES,
} from "./shared.mjs"

/**
 * The photographs each page opens on. The design gives all seven a frame of
 * their own and a different picture in each, chosen for what that speciality
 * actually does, so they are named by the page rather than shared.
 *
 * The wide photograph is the desktop's. A phone's hero is tall, so a phone
 * would see a third of its width; below the desktop breakpoint the hero shows
 * the upright photograph instead, cut to 3:4 with its subject in the middle,
 * which holds from a 390 phone to a 1023 tablet. Between 1024 and 1279 the
 * wide one still loses its edges, and where its subject is not in the middle
 * — the dentist at the right of the children's room, the face at the left of
 * the facebow, the scans on the screen at the left of the surgeon — the hero
 * is told where to hold it.
 */
export const HERO_IMAGES = {
  terapiia: hero("terapiia", {
    alt: "Лікар оглядає зуб пацієнта через стоматологічний мікроскоп",
    phoneAlt: "Лікарка в масці та шапочці лікує зуб пацієнта",
    x: 45,
  }),
  ortopediia: hero("ortopediia", {
    alt: "Лікар у бінокулярах із підсвіткою під час протезування",
    phoneAlt: "Коронка на імпланті в руці лікаря в рукавичці",
  }),
  khirurhiia: hero("khirurhiia", {
    alt: "Лікар вивчає комп'ютерну томографію щелеп на екрані ноутбука",
    phoneAlt: "Двоє хірургів у халатах і масках під час операції",
    x: 25,
    y: 45,
  }),
  ortodontiia: hero("ortodontiia", {
    alt: "Лікар оглядає пацієнтку в кріслі стоматологічної клініки",
    phoneAlt: "Пацієнтка в кріслі розмовляє з лікарем на консультації",
  }),
  parodontolohiia: hero("parodontolohiia", {
    alt: "Лікарка чистить зуби пацієнтці ультразвуковим скейлером",
    phoneAlt: "Лікарка чистить зуби пацієнтці ультразвуковим скейлером",
    x: 62,
  }),
  "dytiacha-stomatolohiia": hero("dytiacha-stomatolohiia", {
    alt: "Лікарка лікує зуби дівчинці в дитячому кабінеті",
    phoneAlt: "Дівчинка усміхається в стоматологічному кріслі",
    x: 80,
    y: 40,
  }),
  hnatolohiia: hero("hnatolohiia", {
    alt: "Лицьова дуга, встановлена на обличчі пацієнта, для запису положення щелепи",
    phoneAlt: "Лікарі вивчають рентгенівський знімок щелепи на екрані",
    x: 30,
    y: 45,
  }),
}

/**
 * A page's two photographs — wide and upright, named by its slug in
 * seed/media — and the point of the wide one to hold on screen, as
 * percentages, for the widths where it is cropped.
 */
function hero(slug, { alt, phoneAlt, x = 50, y = 50 }) {
  return {
    backgroundImage: image(`service-hero-${slug}`, alt),
    backgroundImagePhone: image(`service-hero-phone-${slug}`, phoneAlt),
    backgroundFocusX: x,
    backgroundFocusY: y,
  }
}

/**
 * What a direction covers. The block holds the heading and the paragraph; the
 * procedures beside them are the direction's entries in the Subdirection
 * collection (directions.mjs), each with the sentence its own page begins
 * with and a link through to it.
 */
function subservices(title, description = null) {
  return {
    __component: "sections.subservices",
    title,
    description,
  }
}

/**
 * The gnathology page's words for search and its blocks below the list of
 * procedures: what people ask about the jaw, December 2026. The start-up
 * migration src/migrations/gnathology-pages.ts gives the live page the same
 * (./gnathology-pages-data.ts there).
 */
const GNATHOLOGY_DESCRIPTION =
  "Болить, клацає чи хрустить щелепа, скрегочете зубами вночі? Гнатолог у Житомирі знайде причину та підбере лікування. Консультація — від 500 грн."

const GNATHOLOGY_SIGNS = [
  ["Болить щелепа при жуванні чи розмові", "pain"],
  ["Щелепа клацає, хрустить або заклинює", "click"],
  ["Часто болить голова, скроні чи вуха", "head"],
  ["Скрегіт зубами вночі, стерті зуби", "tooth"],
]

const GNATHOLOGY_FAQ = [
  [
    "Хто такий гнатолог?",
    "Стоматолог, який лікує скронево-нижньощелепний суглоб (СНЩС), жувальні м’язи та прикус як одну систему. До нього звертаються, коли болить чи клацає щелепа, зуби стираються від скреготу або часто болить голова без видимої причини.",
  ],
  [
    "Чим гнатолог відрізняється від ортодонта?",
    "Ортодонт вирівнює зуби та прикус, а гнатолог відповідає за те, як працюють суглоб і м’язи щелепи. Часто потрібні обидва — тому наш гнатолог також ортодонт і бачить проблему повністю.",
  ],
  [
    "До якого лікаря звернутися, якщо болить щелепа?",
    "Якщо біль не пов’язаний із хворим зубом — до гнатолога. Він перевірить суглоб, м’язи та прикус і знайде причину болю.",
  ],
  [
    "Чому клацає або хрустить щелепа?",
    "Найчастіше через зміщення суглобового диска, перенапругу м’язів або неправильний прикус. Іноді клацання з’являється після брекетів чи протезування. Без лікування воно може перейти в біль та обмеження відкривання рота.",
  ],
  [
    "Скільки триває лікування?",
    "Діагностика займає 1–2 візити, сплінт-терапія — зазвичай від 3 до 12 місяців. Точний план лікар складе після обстеження.",
  ],
  [
    "Скільки коштує консультація гнатолога?",
    "500–700 грн. Ціни на діагностику та сплінт-терапію — у таблиці нижче.",
  ],
]

/**
 * A direction page's signs to see the doctor and its questions, after its
 * list of procedures (./direction-blocks.data.mjs), as the gnathology page
 * has them.
 */
function directionBlocks(slug) {
  const text = DIRECTION_PAGES.find((page) => page.slug === slug)

  return [
    {
      __component: "sections.symptoms",
      title: text.symptomsTitle,
      items: text.symptoms.map(([title, icon], index) => ({
        title,
        icon,
        image: image(`card-${slug}-s${index + 1}`, text.photos[index]),
      })),
      callToAction: {
        name: "Впізнали себе? Запишіться на огляд",
        description: "Огляд і план лікування — за 1 візит",
        link: anchor("Записатися на огляд", "#lead-form-section"),
      },
    },
    {
      __component: "sections.faq",
      layout: "cards",
      title: text.faqTitle,
      subTitle:
        "Не знайшли відповіді? Залиште заявку або зателефонуйте — адміністратор підкаже чи з’єднає з лікарем.",
      accordions: text.faq.map(([question, answer]) => ({ question, answer })),
    },
  ]
}

/** The card on the homepage each page belongs to, and its path. */
export const SERVICE_SLUGS = [
  { card: "Терапія", slug: "terapiia" },
  { card: "Ортопедія", slug: "ortopediia" },
  { card: "Хірургія", slug: "khirurhiia" },
  { card: "Ортодонтія", slug: "ortodontiia" },
  { card: "Пародонтологія", slug: "parodontolohiia" },
  { card: "Дитяча стоматологія", slug: "dytiacha-stomatolohiia" },
  { card: "Гнатологія", slug: "hnatolohiia" },
]

export const servicePages = [
  {
    slug: "terapiia",
    __parentSlug: "poslugy",
    fullPath: "/poslugy/terapiia",
    title: "Стоматолог-терапевт в Житомирі",
    breadcrumbTitle: "Терапія",
    seo: {
      metaTitle: "Стоматолог-терапевт в Житомирі: лікування карієсу, каналів",
      metaDescription:
        "Лікування карієсу та пульпіту, пломби від 800 грн, лікування каналів під мікроскопом. Стоматолог-терапевт у Житомирі — під анестезією, без болю.",
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: "/poslugy/terapiia",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: "Терапія",
        description:
          "Лікування карієсу та пульпіту, пломби від 800 грн, лікування каналів під мікроскопом. Стоматолог-терапевт у Житомирі — під анестезією, без болю.",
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
        ...HERO_IMAGES.terapiia,
        title: "<h1>Стоматолог-терапевт<br><strong>в Житомирі</strong></h1>",
        description:
          "<p>Наша мета – забезпечити Вас здоровими та естетично гарними зубами, дбаючи про Ваш комфорт та безболісність процедур. Довіртеся нашим фахівцям для досягнення найкращих результатів у терапевтичній стоматології.</p>",
        links: [
          anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
        ],
      },
      subservices(
        "Наша стоматологія пропонує широкий спектр послуг, включаючи:",
        "Наша команда готова надати Вам індивідуальну консультацію та розробити план лікування, який відповідає Вашим потребам та бюджету."
      ),
      ...directionBlocks("terapiia"),
      doctorsBlock(DIRECTION_DOCTORS),
      priceList("Ціни на терапевтичні послуги"),
    ],
  },
  {
    slug: "ortopediia",
    __parentSlug: "poslugy",
    fullPath: "/poslugy/ortopediia",
    title: "Протезування зубів в Житомирі",
    breadcrumbTitle: "Ортопедія",
    seo: {
      metaTitle: "Протезування зубів в Житомирі: коронки, вініри, протези",
      metaDescription:
        "Коронки від 3 500 грн, цирконій, керамічні вініри, знімні протези та протезування на імплантах. Протезування зубів у Житомирі — план після огляду.",
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: "/poslugy/ortopediia",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: "Ортопедія",
        description:
          "Коронки від 3 500 грн, цирконій, керамічні вініри, знімні протези та протезування на імплантах. Протезування зубів у Житомирі — план після огляду.",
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
        ...HERO_IMAGES.ortopediia,
        title: "<h1>Протезування зубів<br><strong>в Житомирі</strong></h1>",
        description:
          "<p>Посмішка – це Ваша візитна картка, і ми зробимо все, щоб вона була ідеальною!</p>",
        links: [
          anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
        ],
      },
      subservices(
        "Чому варто обрати протезування зубів?",
        "Оберіть послуги протезування в нашій клініці та насолоджуйтеся здоровою та привабливою посмішкою щодня!"
      ),
      ...directionBlocks("ortopediia"),
      doctorsBlock(DIRECTION_DOCTORS),
      priceList("Ціни на протезування зубів"),
    ],
  },
  {
    slug: "khirurhiia",
    __parentSlug: "poslugy",
    fullPath: "/poslugy/khirurhiia",
    title: "Стоматолог-хірург в Житомирі",
    breadcrumbTitle: "Хірургія",
    seo: {
      metaTitle: "Стоматолог-хірург в Житомирі: імплантація, видалення зубів",
      metaDescription:
        "Імплантація зубів від 14 000 грн, видалення зуба мудрості, синус-ліфтинг і кісткова пластика. Стоматолог-хірург у Житомирі — під анестезією.",
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: "/poslugy/khirurhiia",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: "Хірургія",
        description:
          "Імплантація зубів від 14 000 грн, видалення зуба мудрості, синус-ліфтинг і кісткова пластика. Стоматолог-хірург у Житомирі — під анестезією.",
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
        ...HERO_IMAGES.khirurhiia,
        title: "<h1>Стоматолог-хірург<br><strong>в Житомирі</strong></h1>",
        description:
          "<p>Наша клініка пропонує передові методи хірургічної стоматології для Вас і Вашої сім’ї. Ми розуміємо, що зуби – це важлива частина Вашого життя, і ми готові надати Вам найкращі рішення.</p>",
        links: [
          anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
        ],
      },
      subservices(
        "Наші хірургічні послуги включають:",
        "Запишіться на консультацію до наших хірургів і переконайтеся у високому рівні надання послуг які ми пропонуємо."
      ),
      ...directionBlocks("khirurhiia"),
      doctorsBlock(DIRECTION_DOCTORS),
      priceList("Ціни на хірургічні послуги"),
    ],
  },
  {
    slug: "ortodontiia",
    __parentSlug: "poslugy",
    fullPath: "/poslugy/ortodontiia",
    title: "Ортодонт в Житомирі",
    breadcrumbTitle: "Ортодонтія",
    seo: {
      metaTitle: "Ортодонт в Житомирі: брекети та елайнери, ціни",
      metaDescription:
        "Брекети від 10 000 грн за щелепу, елайнери, апарати для дітей. Ортодонт у Житомирі вирівняє зуби й виправить прикус. Консультація — від 500 грн.",
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: "/poslugy/ortodontiia",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: "Ортодонтія",
        description:
          "Брекети від 10 000 грн за щелепу, елайнери, апарати для дітей. Ортодонт у Житомирі вирівняє зуби й виправить прикус. Консультація — від 500 грн.",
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
        ...HERO_IMAGES.ortodontiia,
        title: "<h1>Ортодонт<br><strong>в Житомирі</strong></h1>",
        description:
          "<p>Ортодонтичне лікування може змінити Вашу посмішку та покращити функцію щелеп. Наші професійні ортодонти допоможуть Вам вибрати найкращий метод для досягнення Ваших цілей.</p>",
        links: [
          anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
        ],
      },
      subservices(
        "Що Ви повинні знати про ортодонтичне лікування:",
        "Не відкладайте свою мрію про прекрасну посмішку - звертайтеся до нас.​"
      ),
      ...directionBlocks("ortodontiia"),
      doctorsBlock(DIRECTION_DOCTORS),
      priceList("Ціни на ортодонтичні послуги"),
    ],
  },
  {
    slug: "parodontolohiia",
    __parentSlug: "poslugy",
    fullPath: "/poslugy/parodontolohiia",
    title: "Пародонтологія в Житомирі",
    breadcrumbTitle: "Пародонтологія",
    seo: {
      metaTitle: "Пародонтолог в Житомирі: лікування ясен, чистка зубів",
      metaDescription:
        "Кровоточать ясна, хитаються зуби, неприємний запах? Пародонтолог у Житомирі: лікування пародонтиту, кюретаж, професійна чистка від 800 грн.",
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: "/poslugy/parodontolohiia",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: "Пародонтологія",
        description:
          "Кровоточать ясна, хитаються зуби, неприємний запах? Пародонтолог у Житомирі: лікування пародонтиту, кюретаж, професійна чистка від 800 грн.",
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
        ...HERO_IMAGES.parodontolohiia,
        title: "<h1>Пародонтологія<br><strong>в Житомирі</strong></h1>",
        description:
          "<p>Захворювання ясен – це не вирок, ваша посмішка знову може стати ідеальною.</p>",
        links: [
          anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
        ],
      },
      subservices(
        "Своєчасний візит до пародонтолога вкрай важливий:​",
        "У нашій клініці ми пропонуємо сучасні методи лікування та профілактики захворювань ясен, щоб забезпечити вам здорову та гарну посмішку."
      ),
      ...directionBlocks("parodontolohiia"),
      doctorsBlock(DIRECTION_DOCTORS),
      priceList("Ціни на пародонтологічні послуги"),
    ],
  },
  {
    slug: "dytiacha-stomatolohiia",
    __parentSlug: "poslugy",
    fullPath: "/poslugy/dytiacha-stomatolohiia",
    title: "Дитячий стоматолог в Житомирі",
    breadcrumbTitle: "Дитяча стоматологія",
    seo: {
      metaTitle: "Дитячий стоматолог в Житомирі: лікування молочних зубів",
      metaDescription:
        "Дитячий стоматолог у Житомирі: перші огляди, лікування молочних зубів, герметизація фісур і виправлення прикусу. Адаптація для дітей, які бояться.",
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: "/poslugy/dytiacha-stomatolohiia",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: "Дитяча стоматологія",
        description:
          "Дитячий стоматолог у Житомирі: перші огляди, лікування молочних зубів, герметизація фісур і виправлення прикусу. Адаптація для дітей, які бояться.",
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
        ...HERO_IMAGES["dytiacha-stomatolohiia"],
        title: "<h1>Дитячий стоматолог<br><strong>в Житомирі</strong></h1>",
        description:
          "<p>У нашій клініці ми розуміємо, що здоров’я зубів Вашої дитини – це справа важлива та відповідальна. Наша команда досвідчених дитячих стоматологів пропонує найкращий догляд для маленьких пацієнтів, роблячи їх перші знайомства зі стоматологією приємними та безболісними.</p>",
        links: [
          anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
        ],
      },
      subservices(
        "Наша дитяча стоматологія включає в себе:",
        "Допоможемо Вашим дітям вирости зі здоровою посмішкою та переконанням, що відвідування стоматолога - це приємна та важлива частина їхнього дорослого життя"
      ),
      ...directionBlocks("dytiacha-stomatolohiia"),
      doctorsBlock(DIRECTION_DOCTORS),
      priceList("Ціни на дитячу стоматологію"),
    ],
  },
  {
    slug: "hnatolohiia",
    __parentSlug: "poslugy",
    fullPath: "/poslugy/hnatolohiia",
    title: "Гнатолог в Житомирі",
    breadcrumbTitle: "Гнатологія",
    seo: {
      // Names the joint, the grinding and the price, as people search for
      // them (src/migrations/gnathology-pages-data.ts).
      metaTitle: "Гнатолог в Житомирі: лікування СНЩС і бруксизму",
      metaDescription: GNATHOLOGY_DESCRIPTION,
      applicationName: CLINIC_NAME,
      metaRobots: "index,follow",
      canonicalUrl: "/poslugy/hnatolohiia",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "MedicalProcedure",
        name: "Гнатологія",
        description: GNATHOLOGY_DESCRIPTION,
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
        ...HERO_IMAGES.hnatolohiia,
        title: "<h1>Гнатолог<br><strong>в Житомирі</strong></h1>",
        description:
          "<p>Гнатологічне лікування може усунути біль та дискомфорт у щелепі, відновивши її правильну функцію. Наш гнатолог допоможе Вам визначити причину проблеми та підібрати оптимальний метод для Вашого одужання.</p>",
        links: [
          anchor("Записатися на прийом", "#lead-form-section", BUTTON_ON_DARK),
        ],
      },
      subservices("Що Ви повинні знати про гнатологію:"),
      {
        __component: "sections.symptoms",
        title: "Коли варто звернутися до гнатолога",
        items: GNATHOLOGY_SIGNS.map(([title, icon], index) => ({
          title,
          icon,
          image: image(
            `card-hnatolohiia-s${index + 1}`,
            CARD_PHOTOS.hnatolohiia.s[index]
          ),
        })),
        callToAction: {
          name: "Впізнали себе? Запишіться на огляд",
          description: "Огляд і план лікування — за 1 візит",
          link: anchor("Записатися на огляд", "#lead-form-section"),
        },
      },
      {
        __component: "sections.faq",
        layout: "cards",
        title: "Часті запитання про гнатологію",
        subTitle:
          "Не знайшли відповіді? Залиште заявку або зателефонуйте — адміністратор підкаже чи з’єднає з лікарем.",
        accordions: GNATHOLOGY_FAQ.map(([question, answer]) => ({
          question,
          answer,
        })),
      },
      doctorsBlock(DIRECTION_DOCTORS),
      priceList("Ціни на гнатологічні послуги"),
    ],
  },
]
