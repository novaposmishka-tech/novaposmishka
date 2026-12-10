import "server-only"

import type { Data } from "@repo/strapi-types"
import { getTranslations } from "next-intl/server"

import { PriceCatalog } from "@/components/elementary/price-catalog/PriceCatalog"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import { clinicPhones, contactHref } from "@/lib/contacts"
import { logError } from "@/lib/logging"
import { catalogSections, type PriceSection } from "@/lib/prices"
import { fetchNavbar, fetchPriceCatalog } from "@/lib/strapi-api/content/server"
import type { PageBuilderComponentProps } from "@/types/general"

type Image = Data.Component<"utilities.basic-image">

/**
 * The whole price list, as the prices page shows it: a search over every
 * line, the directions to move between, and each direction's tables.
 *
 * What is drawn is resolved here — the list, the pictures, the clinic's
 * number — and the searching, the menu and the scrolling are the client's.
 */
export async function StrapiPriceCatalog({
  component,
  pageParams,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.price-catalog">
}) {
  const [categories, navbar, t] = await Promise.all([
    readCatalog(),
    pageParams ? readNavbar(pageParams.locale) : null,
    getTranslations("prices"),
  ])

  // The pictures are kept by the section they belong to: a section carries
  // only the key, and the picture is drawn wherever the client asks for it.
  const pictures = new Map<string, Image>()
  const iconKey = (image: Image | null | undefined) => {
    if (!image?.media) return null
    const key = String(pictures.size)
    pictures.set(key, image)

    return key
  }

  const commonIcon = iconKey(component.commonIcon)
  const sections: PriceSection[] = catalogSections(
    categories,
    {
      // Named as a section, never as the menu its chip stands in.
      name: component.commonName || component.commonTitle || t("commonName"),
      title: component.commonTitle || component.commonName || t("commonName"),
      description: component.commonDescription,
      icon: commonIcon,
      href: component.commonLink?.page?.fullPath ?? null,
      // Its link leads to no direction, so it does not say it does.
      linkLabel: component.commonLink?.label || t("moreAboutCommon"),
    },
    iconKey,
    t("details")
  )

  if (sections.length === 0) {
    // Hidden, not nothing: the page drops the spacing of a section that
    // hides itself, and would keep it around a section that is not there.
    return <div hidden />
  }

  // The pictures of the sections drawn — one with no line yet is left out —
  // and the shared section's, which the help box shows whether or not the
  // section is drawn.
  const shownIcons = new Set([
    commonIcon,
    ...sections.map((section) => section.icon),
  ])
  const icons = Object.fromEntries(
    [...pictures]
      .filter(([key]) => shownIcons.has(key))
      .map(([key, image]) => [
        key,
        <StrapiBasicImage
          key={key}
          component={{ ...image, alt: "" }}
          width={96}
          height={96}
          sizes="96px"
          className="size-full object-contain"
        />,
      ])
  )

  const phone = clinicPhones(navbar?.data).find(Boolean) ?? null
  const phoneHref = phone ? contactHref("phone", phone) : undefined

  return (
    <PriceCatalog
      sections={sections}
      icons={icons}
      helpIcon={commonIcon ? icons[commonIcon] : null}
      phone={phone && phoneHref ? { text: phone, href: phoneHref } : null}
    />
  )
}

/**
 * The whole price list. One that cannot be read costs the page its catalog,
 * not the page itself: the hero and the rest still render.
 */
async function readCatalog() {
  try {
    return await fetchPriceCatalog()
  } catch (error) {
    logError(error, "The price list could not be read for the catalog")

    return []
  }
}

/**
 * The navbar, for the clinic's phone. One that cannot be read costs the
 * phone, not the catalog.
 */
async function readNavbar(locale: Parameters<typeof fetchNavbar>[0]) {
  try {
    return await fetchNavbar(locale)
  } catch (error) {
    logError(error, "The navbar could not be read for the prices page")

    return null
  }
}

StrapiPriceCatalog.displayName = "StrapiPriceCatalog"

export default StrapiPriceCatalog
