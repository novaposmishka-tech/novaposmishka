import { ROOT_PAGE_PATH } from "@repo/shared-data"
import { notFound } from "next/navigation"
import type { Locale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { use } from "react"

import { Breadcrumbs } from "@/components/elementary/Breadcrumbs"
import { Container } from "@/components/elementary/Container"
import { ErrorBoundary } from "@/components/elementary/ErrorBoundary"
import { Reveal } from "@/components/elementary/Reveal"
import { PageContentComponents } from "@/components/page-builder"
import StrapiStructuredData from "@/components/page-builder/components/seo-utilities/StrapiStructuredData"
import { isLeftWithoutDoctor } from "@/lib/doctor-page"
import { logger } from "@/lib/logging"
import { fetchPage } from "@/lib/strapi-api/content/server"
import { cn } from "@/lib/styles"

interface Props {
  params: {
    locale: string
    rest?: string[]
  }
  searchParams?: Record<string, string | string[] | undefined>
}

export default function StrapiPageView({ params, searchParams }: Props) {
  const locale = params.locale as Locale

  setRequestLocale(locale)

  const fullPath = ROOT_PAGE_PATH + (params.rest ?? []).join("/")
  const response = use(fetchPage(fullPath, locale))

  const data = response?.data
  if (data?.content == null) {
    notFound()
  }

  // A doctor's page no doctor has any more is gone, as far as the reader is
  // concerned: not found rather than empty (lib/doctor-page.ts).
  if (use(isLeftWithoutDoctor(data))) {
    notFound()
  }

  const { content } = data
  const opensOnHero = content[0]?.__component === "sections.hero"

  return (
    <>
      <StrapiStructuredData structuredData={data?.seo?.structuredData} />

      {/* Clipped rather than hidden: a hidden overflow would make the main a
          scroll container, and the menus that stay in view as the page
          scrolls (the prices page's) would stay put with it instead. A
          browser without clip (Safari before 16) still hides it, so nothing
          spills sideways there; only those menus scroll away with the page. */}
      <main
        className={cn(
          "flex w-full flex-col overflow-hidden supports-[overflow:clip]:overflow-clip"
        )}
      >
        {/* The design puts the trail inside the hero, over the photograph, so
            a page that opens on one hands it down instead of drawing it here.
            Anything else keeps it above the content, where it used to be. */}
        {!opensOnHero && (
          <Container>
            <Breadcrumbs
              breadcrumbs={response?.meta?.breadcrumbs}
              locale={locale}
              className="mb-7.5 lg:mb-2.5"
            />
          </Container>
        )}

        {content
          .filter((comp) => comp != null)
          .map((comp, index) => {
            const name = comp.__component
            const id = comp.id
            const key = `${name}-${id}`
            const Component = PageContentComponents[name]
            if (Component == null) {
              logger.warn("Unknown page-builder component", { name, id })

              return (
                <div key={key} className="font-medium text-red-500">
                  Component &quot;{key}&quot; is not implemented on the
                  frontend.
                </div>
              )
            }

            // The design spaces every section 80px apart on a phone and 90 at
            // desktop, not the starter's 160. Every section but the first
            // rises into place as the reader reaches it; the first is what is
            // on screen on arrival, and it is simply there — nothing stands
            // between the reader and the page's largest paint.
            const Spacer = index === 0 ? "div" : Reveal

            return (
              <ErrorBoundary key={key}>
                <Spacer
                  className={cn(
                    "mb-20 lg:mb-22.5",
                    // A section that hides itself — a case study waiting for
                    // its chip — would otherwise leave its spacing behind.
                    "[&:has(>[hidden])]:hidden"
                  )}
                >
                  <Component
                    component={comp}
                    pageParams={params}
                    // The whole page, content included: the works section
                    // reads its neighbours off it to find the case studies
                    // its chips jump to.
                    page={data}
                    searchParams={searchParams}
                    breadcrumbs={
                      index === 0 ? response?.meta?.breadcrumbs : undefined
                    }
                  />
                </Spacer>
              </ErrorBoundary>
            )
          })}
      </main>
    </>
  )
}
