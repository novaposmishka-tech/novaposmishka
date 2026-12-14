/**
 * Pieces every seeded page needs: the clinic's contact details and the small
 * builders that keep the content files readable.
 */

export const locale = "uk"

export const CLINIC_NAME = "Нова Посмішка"

export const PHONES = ["093 762 05 00", "067 762 55 00"]
export const EMAIL = "novaposmishka@gmail.com"

/**
 * The first phone in international form, for the messenger links that address
 * a person by number (wa.me, t.me). "093 762 05 00" becomes "380937620500".
 */
export const PHONE_E164 = "380" + PHONES[0].replaceAll(/\D/g, "").slice(1)

export const ADDRESS = "вулиця Івана Сльоти, 50а, м. Житомир"

/** The same address as the footer sets it: city first, over two lines. */
export const ADDRESS_LINES = ["м. Житомир,", "вулиця Івана Сльоти, 50а"]

/**
 * The postal address the contacts page prints under the map, as the design
 * writes it. The design leaves the quotation mark after "Квартал" unclosed;
 * it is closed here, the rest is untouched.
 */
export const ADDRESS_FULL =
  "ЖК «Набережний Квартал», вулиця Івана Сльоти, 50а, Житомир, Житомирська область, Україна, 10024"
export const OPENING_HOURS = [
  "Пн - Пт: 8:00 - 20:00",
  "Сб: 9:00 - 15:00",
  "Нд: Вихідний",
]

/** Schema.org spelling of the same hours, for the homepage structured data. */
export const OPENING_HOURS_SCHEMA = ["Mo-Fr 08:00-20:00", "Sa 09:00-15:00"]

/** The clinic's Google rating, as the design shows it in the footer. */
export const GOOGLE_RATING = 4.8

export const text = (value) => ({ text: value })

/**
 * A link to a URL — an in-page anchor, or a path on this site.
 *
 * `decorations` is not optional in practice: StrapiLink falls back to the
 * "link" variant, which renders a call to action as plain underlined text.
 */
export const anchor = (label, href, decorations = null) => ({
  type: "external",
  label,
  href,
  newTab: false,
  decorations,
})

/**
 * A doctor, by full name, for a relation to the Doctor collection. The seeder
 * creates the doctors before the pages and swaps the marker for the
 * documentId, so the pages name a dentist rather than copy them out.
 */
export const doctorRef = (name) => ({ __doctor: name.normalize("NFC") })

/**
 * An Advantage set, by name, for a block to pick. The seeder turns it into the
 * set's documentId, or drops it where the set is not there yet — on a fresh
 * database Strapi makes the set at its next start and links the block then.
 */
export const advantageSetRef = (name) => ({ __advantageSet: name })

/**
 * A line of the price list, by its name, for a block to show with its price.
 * The seeder swaps it for the Price entry's documentId, or drops it where the
 * list has no such line yet — on a fresh database the list is made after the
 * pages, so the block's cards are an editor's to pick there.
 */
export const priceRef = (name) => ({ __price: name })

/**
 * A link to another seeded page, by slug. The seeder swaps the marker for the
 * page's documentId once every page exists — a relation, so the link follows
 * the page if its path ever changes.
 */
export const pageLink = (label, slug, decorations = null) => ({
  __pageSlug: slug,
  label,
  newTab: false,
  decorations,
})

/** The filled brand button the design uses for every "Записатися". */
export const BUTTON = { variant: "default", size: "lg", hasIcons: false }

/** Its counterpart on a photo or a dark card: white face, dark label. */
export const BUTTON_ON_DARK = {
  variant: "secondary",
  size: "lg",
  hasIcons: false,
}

/** The quieter link the design puts on a service card. */
export const BUTTON_QUIET = {
  variant: "outline",
  size: "default",
  hasIcons: false,
}

/**
 * A `utilities.basic-image` pointing at a file in `seed/media`, named without
 * its extension. The seeder swaps the marker for the uploaded file's id, which
 * differs per database — see scripts/seed-media.mjs.
 */
export const image = (name, alt) => ({ __media: name, alt })

/**
 * The same file, for a plain `media` field rather than a basic-image
 * component: the seeder swaps this for the uploaded file's id alone.
 */
export const mediaId = (name) => ({ __mediaId: name })

/**
 * The same file again, for a string field that holds a link to a file rather
 * than a relation to one: the seeder swaps this for the uploaded file's path.
 */
export const mediaUrl = (name) => ({ __mediaUrl: name })
