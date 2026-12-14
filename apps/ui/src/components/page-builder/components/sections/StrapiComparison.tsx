import "server-only"

import type { Data } from "@repo/strapi-types"
import { Check } from "lucide-react"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import { BookPill } from "@/components/elementary/PillLinks"
import { PointerEffects } from "@/components/elementary/PointerEffects"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import Typography from "@/components/typography"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * The usual way against this one: a heading and a line over a card that
 * holds a picture with a label on it, and beside it two columns compared
 * line by line — the usual way greyed, this one in the brand's colour with
 * a tick — with a booking button under them. As the block comes into view
 * its rows slide in from the left one after another and the label pops in;
 * at a desktop the picture moves a little slower than the page.
 */
export function StrapiComparison({
  component,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.comparison">
}) {
  const rows = component.rows ?? []

  return (
    <section>
      <PointerEffects />
      <Container className="flex flex-col gap-8">
        <div className="flex max-w-180 flex-col gap-3">
          <Typography
            tag="h2"
            className="heading-reveal text-brand-ink mb-0! text-[1.75rem]! leading-[1.2]! font-normal! sm:text-[clamp(1.75rem,3.4vw,2.625rem)]!"
          >
            {component.title}
          </Typography>
          {component.description && (
            <p className="m-0 text-base/[1.6] text-pretty text-[#5f6b73]">
              {component.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-stretch overflow-hidden rounded-[28px] bg-white shadow-[0_0_0_1px_#eef0f4,0_24px_60px_-36px_rgba(6,47,58,.35)] lg:rounded-[48px]">
          {component.image?.media && (
            <div className="relative flex min-h-60 min-w-0 flex-[1.15_1_26.25rem] items-center justify-center px-3 pt-12 pb-4 sm:min-h-105 sm:px-8 sm:pb-8">
              <div data-scroll-parallax className="w-full">
                <StrapiBasicImage
                  component={component.image}
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="block h-auto max-h-65 w-full object-contain sm:max-h-110"
                />
              </div>
              {component.imageLabel && (
                <span className="chip-pop text-brand-light pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full bg-[#eef5f7] px-3.5 py-2 text-[0.8125rem] font-semibold sm:top-6 sm:left-6">
                  <span className="bg-brand-teal size-2 rounded-full" />
                  {component.imageLabel}
                </span>
              )}
            </div>
          )}

          <div className="flex min-w-0 flex-[1_1_23.75rem] flex-col bg-[#f2f4f8] px-3.5 pt-6 pb-7 min-[400px]:px-4.5 sm:p-10">
            <div className="grid grid-cols-2 gap-3 pb-4 text-[0.8125rem] font-semibold min-[400px]:gap-4">
              <span className="text-[#8a95a0]">{component.beforeLabel}</span>
              <span className="text-brand-teal flex items-center gap-1.5">
                <span className="bg-brand-teal size-2 rounded-full" />
                {component.afterLabel}
              </span>
            </div>

            <ul className="doctor-from-left m-0 list-none p-0">
              {rows.map((row, index) => (
                <li
                  key={row.id}
                  style={{ "--d": `${200 + index * 110}ms` } as CSSProperties}
                  className="grid grid-cols-2 items-start gap-3 border-t border-[#e3e7ee] py-4 min-[400px]:gap-4"
                >
                  <span className="flex min-w-0 gap-2 text-sm/[1.45] [overflow-wrap:anywhere] text-[#8a95a0] max-[350px]:hyphens-auto max-[350px]:[hyphenate-limit-chars:10_4_4] min-[400px]:gap-2.5 min-[400px]:text-[0.9375rem]/[1.45]">
                    <span
                      aria-hidden
                      className="mt-px flex size-5 flex-none items-center justify-center rounded-full bg-[#e3e7ee] text-[0.8125rem]"
                    >
                      –
                    </span>
                    {row.before}
                  </span>
                  <span className="text-brand-light flex min-w-0 gap-2 text-sm/[1.45] font-semibold [overflow-wrap:anywhere] max-[350px]:hyphens-auto max-[350px]:[hyphenate-limit-chars:10_4_4] min-[400px]:gap-2.5 min-[400px]:text-[0.9375rem]/[1.45]">
                    <span
                      aria-hidden
                      className="bg-brand-teal mt-px flex size-5 flex-none items-center justify-center rounded-full"
                    >
                      <Check className="size-2.5 stroke-4 text-white" />
                    </span>
                    {row.after}
                  </span>
                </li>
              ))}
            </ul>

            {component.bookLabel && (
              <div className="mt-auto pt-6">
                <BookPill
                  label={component.bookLabel}
                  location="comparison"
                  className="h-12.5 max-[400px]:px-4 max-[400px]:text-sm sm:inline-flex"
                />
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  )
}

StrapiComparison.displayName = "StrapiComparison"

export default StrapiComparison
