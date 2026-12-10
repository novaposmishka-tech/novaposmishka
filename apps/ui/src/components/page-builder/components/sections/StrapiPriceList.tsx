import "server-only"

import type { Data } from "@repo/strapi-types"
import { ArrowRight } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { Container } from "@/components/elementary/Container"
import { PriceTable } from "@/components/elementary/PriceTable"
import StrapiLink, {
  strapiLinkResolves,
} from "@/components/page-builder/components/utilities/StrapiLink"
import Typography from "@/components/typography"
import { logError } from "@/lib/logging"
import {
  categoryTable,
  directionPageCategories,
  pickedTables,
  type PriceEntry,
  type PriceTable as Table,
  typedTables,
  type TypedPriceGroup,
} from "@/lib/prices"
import { fetchPriceCatalog } from "@/lib/strapi-api/content/server"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * A page's price tables, from the price list kept in Strapi.
 *
 * A procedure's block picks the lines it shows, and they are drawn under
 * their categories' headings. A direction's block picks none: it shows every
 * category of the direction whose page it stands on, so a line added to the
 * list appears there without the page being touched.
 */
export async function StrapiPriceList({
  component,
  page,
  tables: given,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.price-list">
  /** The tables to draw, where they are not to be read from Strapi. */
  tables?: readonly Table[]
}) {
  const { title, note } = component
  const t = await getTranslations("prices")
  const tables = given ?? (await tablesOf(component, page, t("details")))

  if (tables.every((table) => table.lines.length === 0)) {
    // Hidden, not nothing: the page drops the spacing of a section that
    // hides itself, and would keep it around a section that is not there.
    return <div hidden />
  }

  // A link whose page is gone would be an arrow to nowhere.
  const link = strapiLinkResolves(component.link) ? component.link : null

  return (
    <section id="prices" className="scroll-mt-15 lg:scroll-mt-26.5">
      <Container className="flex flex-col gap-7.5 lg:gap-12.5">
        {title && (
          <Typography tag="h2" className="text-brand-ink">
            {title}
          </Typography>
        )}

        <div data-stagger className="flex flex-col gap-5 lg:gap-7.5">
          {tables.map((table) => (
            <PriceTable key={table.id} table={table} currency={t("currency")} />
          ))}
        </div>

        {/* What a procedure's short table owes the reader: that the figures
            are a starting point, and where the direction's full list is. The
            row sits closer to the table than the table does to its heading,
            so it reads as the table's footnote. */}
        {(note || link) && (
          <div className="-mt-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:-mt-8.5">
            {note && (
              <p className="text-brand-body text-[0.8125rem]/5">{note}</p>
            )}
            {link && (
              <StrapiLink
                component={link}
                className="text-brand-teal hover:text-brand-light h-auto gap-2 p-0 text-[0.9375rem] font-semibold no-underline"
              >
                {link.label}
                <ArrowRight aria-hidden className="size-4" />
              </StrapiLink>
            )}
          </div>
        )}
      </Container>
    </section>
  )
}

/**
 * The tables the block shows, each with at least a line: a category with
 * none yet is not drawn as an empty card.
 */
async function tablesOf(
  component: Data.Component<"sections.price-list">,
  page: PageBuilderComponentProps["page"],
  defaultLinkLabel: string
) {
  const tables = await anyTablesOf(component, page, defaultLinkLabel)

  return tables.filter((table) => table.lines.length > 0)
}

/**
 * The lines the block picked; with none, its direction's whole list; on a
 * page that is no direction's, or where the list cannot be read, the tables
 * typed into the block before the list existed. Those stand only where the
 * move to the list has not reached: it clears them from the tables it fills,
 * the direction pages' among them, so a direction page never shows its old
 * placeholder for its list.
 */
async function anyTablesOf(
  component: Data.Component<"sections.price-list">,
  page: PageBuilderComponentProps["page"],
  defaultLinkLabel: string
) {
  const picked = (component.prices ?? []) as unknown as PriceEntry[]

  if (picked.length > 0) {
    return pickedTables(picked)
  }

  const direction = await directionTables(page, defaultLinkLabel)

  return direction && direction.length > 0
    ? direction
    : typedTables(component.groups as TypedPriceGroup[] | null | undefined)
}

/**
 * Every category of the direction whose page this is, then the ones all
 * directions share; none on another page.
 * The page is known by its document, not its path: a draft being previewed
 * may have a path the published list does not know yet.
 * Null where the list cannot be read, which costs the page its table at most,
 * not the page itself.
 */
async function directionTables(
  page: PageBuilderComponentProps["page"],
  defaultLinkLabel: string
) {
  if (!page?.documentId) {
    return []
  }

  try {
    const categories = await fetchPriceCatalog()
    const direction = categories.find(
      (category) => category.direction?.page?.documentId === page.documentId
    )?.direction

    return direction
      ? directionPageCategories(categories, direction.documentId).map(
          (category) => categoryTable(category, defaultLinkLabel)
        )
      : []
  } catch (error) {
    logError(error, "The price list could not be read for a price table", {
      fullPath: page.fullPath,
    })

    return null
  }
}

StrapiPriceList.displayName = "StrapiPriceList"

export default StrapiPriceList
