import "server-only"

import type { Data } from "@repo/strapi-types"
import type { Locale } from "next-intl"
import { getTranslations } from "next-intl/server"

import { CaseGallery, type CaseLink } from "@/components/elementary/CaseGallery"
import { Container } from "@/components/elementary/Container"
import StrapiLink from "@/components/page-builder/components/utilities/StrapiLink"
import Typography from "@/components/typography"
import { caseStudyId } from "@/lib/case-studies"
import { isDoctorPage } from "@/lib/doctor-page"
import { logError } from "@/lib/logging"
import {
  fetchDirections,
  fetchDoctors,
  fetchPage,
  fetchWorks,
} from "@/lib/strapi-api/content/server"
import { galleryGroups } from "@/lib/works"
import type { PageBuilderComponentProps } from "@/types/general"

type Page = PageBuilderComponentProps["page"]

export async function StrapiResults({
  component,
  page,
  pageParams,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.results">
}) {
  const { title, subtitle, link, display } = component

  // The works are entries of their own; which of them stand here depends on
  // the page — a procedure's, a direction's, or any other (lib/works.ts).
  // On a doctor's own page, theirs (lib/works.ts).
  // The doctors only matter on a doctor's page: elsewhere they are not read.
  const doctorPage = isDoctorPage(page)
  const [directions, works, doctors] = await Promise.all([
    fetchDirections(),
    fetchWorks(),
    doctorPage ? readDoctors() : [],
  ])
  // A doctor's page that cannot tell whose it is — the doctors unread, or no
  // doctor linked to it — shows no works rather than the clinic's under the
  // doctor's heading.
  if (
    doctorPage &&
    !doctors?.some((doctor) => doctor.page?.documentId === page?.documentId)
  ) {
    return <div hidden />
  }

  const groups = galleryGroups(
    page?.documentId,
    directions,
    works,
    doctors ?? []
  )

  // Nothing to show: the block would be a heading over an empty band.
  // Hidden, not nothing, so the page drops its spacing too.
  if (groups.length === 0) {
    return <div hidden />
  }

  const isCarousel = display !== "grid"
  const [t, caseLinks] = await Promise.all([
    getTranslations("results"),
    // Only where the editor asked for them.
    component.showCaseStudies
      ? caseStudyLinks(page, link, pageParams?.locale)
      : [],
  ])

  return (
    <section id="results" className="scroll-mt-15 lg:scroll-mt-26.5">
      {/* On a desktop the cases sit on the same rounded dark card as the
          why-us section, inset on the 1320 grid. The phone frame runs the
          same teal from edge to edge instead, square and with the page's own
          15px gutters. */}
      <Wrapper isCarousel={isCarousel}>
        {(title || subtitle) &&
          (isCarousel ? (
            <div className="flex max-w-3xl flex-col gap-4">
              {title && (
                <Typography tag="h2" className="text-brand-inverted mb-0!">
                  {title}
                </Typography>
              )}
              {subtitle && (
                <Typography className="text-brand-on-dark">
                  {subtitle}
                </Typography>
              )}
            </div>
          ) : (
            // The listing page opens on its own title rather than a hero above
            // it: the frame sets the words, the filters and the cards as one
            // block, and a section between them would double the gap.
            // Centred on both frames — the phone's too, unlike the rest of
            // its headings.
            <div className="mx-auto flex flex-col items-center gap-2.5 text-center lg:max-w-187.5 lg:gap-5">
              {title && (
                <Typography
                  tag="h1"
                  className="lg:bg-brand-gradient mb-0! text-[1.625rem]/7.75! font-normal! lg:bg-clip-text lg:text-[4.5rem]/19.75! lg:font-semibold lg:text-transparent"
                >
                  {title}
                </Typography>
              )}
              {subtitle && (
                <Typography className="text-brand-body mb-0! text-sm/5! lg:text-xl/7.5!">
                  {subtitle}
                </Typography>
              )}
            </div>
          ))}

        <CaseGallery
          display={display ?? "carousel"}
          groups={groups}
          caseLinks={caseLinks}
          labels={{
            before: t("before"),
            after: t("after"),
            list: t("list"),
            more: t("more"),
            compare: t("compare"),
          }}
        />

        {link && (
          <StrapiLink
            component={link}
            // White on the teal, and the full width of the phone frame where
            // the desktop one hugs its words.
            className="text-brand-ink hover:bg-brand-teal hover:text-brand-inverted h-10 w-full justify-center gap-2 rounded-[30px] bg-white px-5 text-base/5.5 font-semibold lg:mx-auto lg:h-12.5 lg:w-fit lg:px-7.5"
          >
            {/* No arrow: the frame's button here carries the layer switched
                off, the same way the services block's own button does. */}
            {link.label}
          </StrapiLink>
        )}
      </Wrapper>
    </section>
  )
}

/**
 * The dentists, to tell a doctor's page. Null where they cannot be read,
 * which costs a doctor's page its works and no other page anything.
 */
async function readDoctors() {
  try {
    return await fetchDoctors()
  } catch (error) {
    logError(error, "The doctors could not be read for the works")

    return null
  }
}

/**
 * The chips for the cases told end to end, which the frame sets after the tabs.
 *
 * They are not content of their own: a case study is a section, and the chip
 * is found by looking for one. On the listing page that is the page itself,
 * and the chip jumps down to it. On the homepage there is none, so the page
 * the section's own link points at — the listing — is read instead, and the
 * chip goes there. Either way an editor adds a case study and its chip
 * appears, with nothing to type twice.
 */
async function caseStudyLinks(
  page: Page,
  link: Data.Component<"sections.results">["link"],
  locale: Locale | undefined
): Promise<CaseLink[]> {
  const own = caseStudiesOn(page)
  if (own.length > 0) {
    return own.map((title) => ({
      label: title,
      href: "#" + caseStudyId(title),
    }))
  }

  const target = link?.type === "page" ? link.page?.fullPath : undefined
  if (!target || !locale) {
    return []
  }

  const response = await fetchPage(target, locale)

  return caseStudiesOn(response?.data).map((title) => ({
    label: title,
    href: target + "#" + caseStudyId(title),
  }))
}

/** The titles of the case studies on a page, in the order they stand. */
function caseStudiesOn(page: Page): string[] {
  return (page?.content ?? []).flatMap((section) =>
    section?.__component === "sections.case-study" && section.title
      ? [section.title]
      : []
  )
}

/**
 * The band the cases sit on. The frame draws it two different ways: a rounded
 * card inset on the 1320 grid at desktop, and a square full-bleed strip on a
 * phone. The grid listing keeps the ordinary container.
 */
function Wrapper({
  isCarousel,
  children,
}: {
  readonly isCarousel: boolean
  readonly children: React.ReactNode
}) {
  if (!isCarousel) {
    return (
      <Container className="flex flex-col gap-7.5 lg:gap-12.5">
        {children}
      </Container>
    )
  }

  return (
    <div className="bg-brand-gradient text-brand-inverted flex flex-col gap-7.5 px-3.75 pt-7.5 pb-10 lg:mx-auto lg:w-full lg:max-w-330 lg:gap-12.5 lg:rounded-[50px] lg:p-12.5">
      {children}
    </div>
  )
}

StrapiResults.displayName = "StrapiResults"

export default StrapiResults
