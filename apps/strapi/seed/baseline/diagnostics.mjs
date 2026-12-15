/**
 * The digital diagnostics page (/poslugy/tsyfrova-diahnostyka): a landing
 * page for the clinic's Axeos tomograph, under the services index.
 *
 * The copy is the designer's handoff, to be checked with a doctor before the
 * page is opened to search engines — the medical wording and the doses
 * above all. Until then it is published kept out of search. The photographs
 * of the device, its screen and the room are the handoff's too, taken from
 * other sites, and are to be replaced with the clinic's own.
 *
 * The studies and their prices are lines of the price list, picked by name
 * (priceRef): a price changed there is changed here.
 */

import { CLINIC_NAME, image, pageLink, priceRef } from "./shared.mjs"

const PANORAMA = "Панорамний знімок зубів (ОПТГ), 2 щелепи"
const JAW = "КТ (комп'ютерна томографія) 1 щелепи"
const JAWS = "КТ (комп'ютерна томографія) 2 щелеп"
const JAWS_JOINTS = "КТ 2 щелеп та скронево-нижньощелепних суглобів"
const JOINT = "КТ скронево-нижньощелепного суглобу (1 сторона)"
const CANALS = "КТ кореневих каналів 2-3 зубів"
const TRG_SIDE = "Телерентгенографія (ТРГ) у боковій проекції"
const TRG_FRONT = "ТРГ у прямій проекції"

/** A study a scan-guide tab may call for, with its mark: 2D, 3D or ТРГ. */
const study = (tag, name) => ({ tag, name })

const STUDY = {
  jaw: study("3D", "КТ щелепи"),
  canals: study("3D", "КТ кореневих каналів"),
  joint: study("3D", "КТ суглобу (СНЩС)"),
  panorama: study("2D", "Панорамний знімок (ОПТГ)"),
  trgSide: study("ТРГ", "ТРГ у боковій проекції"),
  trgFront: study("ТРГ", "ТРГ у прямій проекції"),
}

// A tab names the studies it may call for, not one: the doctor picks which
// after an examination.
const tab = (name, icon, photo, kicker, headline, points, studies) => ({
  name,
  icon: image(icon, ""),
  photo: image(photo, ""),
  kicker,
  headline,
  points: points.join("\n"),
  studies,
})

export const diagnosticsPage = {
  slug: "tsyfrova-diahnostyka",
  fullPath: "/poslugy/tsyfrova-diahnostyka",
  __parentSlug: "poslugy",
  title: "Цифрова діагностика в Житомирі",
  breadcrumbTitle: "Цифрова діагностика",
  seo: {
    metaTitle: "3D-діагностика зубів у Житомирі — «Нова Посмішка»",
    metaDescription:
      "КТ, панорамний знімок і ТРГ на томографі Axeos від Dentsply Sirona: точний діагноз за 20 секунд з мінімальною дозою. Дослідження — від 500 грн.",
    applicationName: CLINIC_NAME,
    // Kept out of search until the clinic approves the page; the editor
    // then sets it to "all".
    metaRobots: "noindex,nofollow",
    canonicalUrl: "/poslugy/tsyfrova-diahnostyka",
  },
  content: [
    {
      __component: "sections.device-hero",
      tag: "Цифрова 3D-діагностика",
      title: "Бачимо більше,\nніж звичайний\nзнімок",
      lead: "Діагностика на німецькому томографі Axeos від Dentsply Sirona: точний діагноз за 20 секунд з мінімальною дозою опромінення.",
      bookLabel: "Записатися на знімок →",
      priceNote: "Дослідження — від",
      // The panoramic study, the first most patients take, at the lowest
      // price a study has: the note says "from".
      price: priceRef(PANORAMA),
      image: image("diagnostyka-device", "Томограф Axeos від Dentsply Sirona"),
      chips: [
        {
          mark: "DE",
          label: "Dentsply Sirona",
          value: "Зроблено в Німеччині",
          dark: false,
        },
        { mark: "HD", label: "Деталізація", value: "до 0,08 мм", dark: false },
        {
          mark: "⏱",
          label: "Тривалість знімка",
          value: "14–20 секунд",
          dark: true,
        },
      ],
      facts: [
        { value: "0,08 мм", note: "деталізація 3D у HD-режимі" },
        { value: "14–20 с", note: "триває сама зйомка" },
        { value: "≈ 2D", note: "доза 3D-знімка в режимі Low Dose" },
        { value: "6 видів", note: "досліджень в одному апараті" },
      ],
    },
    {
      __component: "sections.scan-counter",
      kicker: "Як це працює",
      title: "Один оберт — до 1400 знімків",
      text: "Апарат обертається навколо голови й робить сотні знімків під різними кутами. Програма збирає з них точну 3D-модель ваших зубів, кісток і суглобів — лікар може «повернути» її будь-яким боком і зробити зріз у будь-якому місці.",
      stats: [
        { value: "1 оберт", note: "навколо голови" },
        { value: "до 20 с", note: "весь процес" },
        { value: "3D", note: "модель одразу" },
      ],
      count: 1400,
      countLabel: "знімків за оберт",
    },
    {
      __component: "sections.comparison",
      title: "Звичайний знімок проти 3D",
      description:
        "На плоскому знімку деталі ховаються одна за одною. 3D-модель показує зуби й кістку з будь-якого боку — без спотворень.",
      image: image("diagnostyka-monitor", "3D-знімок Axeos на моніторі лікаря"),
      imageLabel: "Так бачить лікар",
      beforeLabel: "Звичайний 2D",
      afterLabel: "3D на Axeos",
      rows: [
        {
          before: "Одна площина — деталі перекриваються",
          after: "Зуби й кістка з будь-якого боку",
        },
        {
          before: "Можливі спотворення розмірів",
          after: "Точні виміри без спотворень",
        },
        {
          before: "Тріщини й додаткові канали часто не видно",
          after: "Видно тріщини, канали й приховані запалення",
        },
        {
          before: "Немає об’єму кістки",
          after: "Об’єм і щільність кістки під імплант",
        },
      ],
      bookLabel: "Записатися на 3D-знімок →",
    },
    {
      __component: "sections.scan-guide",
      title: "Що покаже 3D-знімок",
      description:
        "Оберіть напрямок лікування — покажемо, що лікар побачить на знімку. Вид дослідження підбирає лікар після огляду.",
      note: "Яке саме дослідження потрібне — визначить лікар після огляду. Іноді достатньо одного знімка, іноді потрібно поєднати кілька.",
      priceNote: "Дослідження — від",
      // The lowest price a study has, the panoramic one's: "from".
      price: priceRef(PANORAMA),
      bookLabel: "Записатися →",
      tabs: [
        tab(
          "Імплантація",
          "services-3",
          "service-hero-khirurhiia",
          "Перед імплантацією",
          "Точно виміряємо кістку й сплануємо імплант до міліметра — ще до операції.",
          [
            "Висота, ширина та щільність кістки",
            "Відстань до нерва й гайморових пазух",
            "Чи потрібна кісткова пластика або синус-ліфтинг",
            "Позиція й кут імпланта з точністю до 0,5 мм",
          ],
          [STUDY.jaw, STUDY.panorama]
        ),
        tab(
          "Лікування каналів",
          "services-1",
          "service-hero-terapiia",
          "Ендодонтія",
          "Знайдемо всі канали й приховані запалення, яких не видно на плоскому знімку.",
          [
            "Додаткові та вигнуті канали",
            "Вертикальні тріщини кореня",
            "Кісти та гранульоми з точним розміром",
            "Якість попереднього пломбування",
          ],
          [STUDY.canals, STUDY.panorama]
        ),
        tab(
          "Ортодонтія",
          "services-4",
          "service-hero-ortodontiia",
          "Перед брекетами та елайнерами",
          "Повна картина прикусу, щелеп і суглобів — для точного плану лікування.",
          [
            "Положення всіх зубів, зокрема непрорізаних",
            "Форма й розміри щелеп",
            "Симетрія обличчя та суглобів",
            "Об’єм дихальних шляхів",
          ],
          [STUDY.trgSide, STUDY.trgFront, STUDY.panorama]
        ),
        tab(
          "Протезування",
          "services-2",
          "service-hero-ortopediia",
          "Перед коронками та мостами",
          "Перевіримо корені й кістку, щоб конструкція служила довго.",
          [
            "Стан коренів опорних зубів",
            "Приховані вогнища запалення",
            "Якість кістки під імпланти",
            "Співвідношення щелеп і висота прикусу",
          ],
          [STUDY.panorama, STUDY.jaw, STUDY.canals]
        ),
        tab(
          "Суглоби та ЛОР",
          "services-7",
          "service-hero-hnatolohiia",
          "Скронево-нижньощелепний суглоб",
          "Знайдемо причину клацання, болю чи обмеженого відкривання рота.",
          [
            "Форма та положення суглобових голівок",
            "Симетрія лівого й правого суглоба",
            "Стан гайморових пазух",
            "Запалення пазух зубного походження",
          ],
          [STUDY.joint, STUDY.trgFront, STUDY.panorama]
        ),
      ],
    },
    {
      __component: "sections.dose-comparison",
      kicker: "Безпека",
      title: "3D-знімок з дозою звичайного рентгену",
      text: "Режим Intelligent Low Dose зі спеціальним мідним фільтром зберігає чіткість кісток і зубів при значно меншій дозі. Апарат працює за міжнародним принципом ALARA — доза настільки низька, наскільки це можливо.",
      points: [
        { text: "Окремі програми та знижена доза для дітей" },
        { text: "Зона знімка — лише потрібна ділянка" },
        { text: "Захисний фартух під час дослідження" },
      ],
      chartTitle: "Порівняння доз опромінення, мкЗв",
      bars: [
        {
          label: "Axeos 3D, режим Low Dose",
          value: "≈ доза 2D-знімка",
          share: 2,
          ours: true,
        },
        { label: "КТ на Axeos", value: "35–120", share: 12, ours: true },
        { label: "Переліт 5 годин", value: "35–50", share: 5, ours: false },
        {
          label: "Лікарняна (спіральна) КТ голови",
          value: "400–1000",
          share: 100,
          ours: false,
        },
        {
          label: "Природний фон за рік",
          value: "≈ 1000",
          share: 100,
          ours: false,
        },
      ],
      note: "Значення орієнтовні та залежать від зони знімка й режиму зйомки.",
    },
    {
      __component: "sections.device-features",
      kicker: "Чому Axeos",
      title: "Обладнання експертного класу від світового лідера",
      badges: [{ text: "Dentsply Sirona" }, { text: "Red Dot Design Award" }],
      image: image(
        "diagnostyka-axeos",
        "Томограф Axeos з підсвічуванням Ambient Light"
      ),
      imageNote: "Dentsply Sirona · Німеччина",
      imageTitle: "Axeos 2D/3D",
      features: [
        {
          icon: "search",
          title: "Автопозиціонування",
          text: "Апарат запам’ятовує ваші налаштування й точно виставляє положення — без повторних знімків.",
        },
        {
          icon: "heart",
          title: "М’яке підсвічування",
          text: "Спокійне світло Ambient Light знімає напругу — особливо важливо для дітей.",
        },
        {
          icon: "shield",
          title: "Чітко навіть біля металу",
          text: "Технологія MARS прибирає завади від пломб, коронок, брекетів та імплантів.",
        },
        {
          icon: "spark",
          title: "Автофокус",
          text: "Апарат сам обирає найчіткіші ділянки й збирає з них ідеальний знімок.",
        },
      ],
    },
    {
      __component: "sections.timeline",
      title: "Як проходить діагностика",
      steps: [
        {
          time: "1 хв",
          title: "Запис",
          text: "Телефонуєте або залишаєте заявку. Підготовка не потрібна — лише зняти прикраси й окуляри.",
        },
        {
          time: "2 хв",
          title: "Позиціонування",
          text: "Апарат сам підлаштовується під ваш зріст і підказує правильне положення голови.",
        },
        {
          time: "14–20 с",
          title: "Знімок",
          text: "Ви стоїте або сидите — без тунелю й лежання. Апарат робить один оберт навколо голови.",
        },
        {
          time: "одразу",
          title: "Результат",
          text: "Лікар покаже 3D-модель на екрані та пояснить, що бачить і що робити далі.",
        },
      ],
    },
    {
      __component: "sections.price-cards",
      title: "Види досліджень і ціни",
      link: pageLink("Усі ціни →", "tsiny"),
      bookLabel: "Записатися →",
      cards: [
        {
          tag: "2D",
          price: priceRef(PANORAMA),
          description:
            "Загальна картина всіх зубів — перший крок більшості планів лікування.",
        },
        {
          tag: "3D",
          price: priceRef(JAW),
          description:
            "3D-модель щелепи: кістка під імплант, зуби мудрості, кісти.",
        },
        {
          tag: "3D",
          price: priceRef(JAWS),
          description:
            "Обидві щелепи в 3D: план імплантації, ортодонтії чи протезування всього рота.",
        },
        {
          tag: "3D",
          price: priceRef(JAWS_JOINTS),
          description:
            "Щелепи й суглоби одним знімком — для гнатолога та складних планів лікування.",
        },
        {
          tag: "3D",
          price: priceRef(JOINT),
          description: "Клацання, біль у суглобі, обмежене відкривання рота.",
        },
        {
          tag: "3D",
          price: priceRef(CANALS),
          description:
            "Канали, тріщини та приховані запалення — локально й з мінімальною дозою.",
        },
        {
          tag: "ТРГ",
          price: priceRef(TRG_SIDE),
          description:
            "Знімок черепа збоку для ортодонта: розрахунок брекетів та елайнерів.",
        },
        {
          tag: "ТРГ",
          price: priceRef(TRG_FRONT),
          description:
            "Симетрія обличчя та щелеп — для ортодонтії та хірургії.",
        },
      ],
    },
    {
      __component: "sections.gallery",
      title: "Як виглядає діагностика",
      images: [
        {
          image: image(
            "diagnostyka-cabinet-1",
            "Пацієнт під час знімка на Axeos"
          ),
          caption: "Доступно й для пацієнтів на візку",
        },
        {
          image: image(
            "diagnostyka-cabinet-2",
            "Пацієнт під час знімка з м’яким підсвічуванням"
          ),
          caption: "М’яке підсвічування",
        },
        {
          image: image("diagnostyka-cabinet-3", "Сенсорна панель Axeos"),
          caption: "Автоматичне позиціонування",
        },
      ],
    },
    {
      __component: "sections.faq",
      layout: "cards",
      title: "Часті запитання",
      subTitle:
        "Не знайшли відповіді? Зателефонуйте — адміністратор підкаже, яке дослідження вам потрібне.",
      accordions: [
        [
          "Чи безпечно це для дітей?",
          "Так. Для дітей апарат має окремі програми та режим низької дози, а зона знімка обмежується лише потрібною ділянкою. Під час дослідження використовуємо захисний фартух.",
        ],
        [
          "Чи потрібна підготовка?",
          "Ні. Достатньо зняти металеві прикраси, окуляри та знімні конструкції. Сама зйомка триває 14–20 секунд.",
        ],
        [
          "Коли буде результат?",
          "Одразу після знімка. Лікар покаже 3D-модель на екрані й пояснить, що бачить. За потреби надамо файл для консультації з іншим спеціалістом.",
        ],
        [
          "Чим 3D-знімок кращий за звичайний?",
          "Звичайний знімок показує зуби в одній площині, і частина деталей ховається одна за одною. 3D дозволяє розглянути кожен зуб і кістку з будь-якого боку, виміряти їх без спотворень і побачити те, що на плоскому знімку не видно.",
        ],
      ].map(([question, answer]) => ({ question, answer })),
    },
  ],
}
