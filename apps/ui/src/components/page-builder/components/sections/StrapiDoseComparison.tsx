import "server-only"

import type { Data } from "@repo/strapi-types"
import Image from "next/image"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import { PointerEffects } from "@/components/elementary/PointerEffects"
import Typography from "@/components/typography"
import { cn } from "@/lib/styles"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * A dark block on safety: a kicker, a title, a paragraph and its points,
 * beside a pane of bars comparing doses. The clinic's own bars are bright;
 * the rest, for comparison, are pale. The bars grow from nothing as the
 * block comes into view (`.dose-bar` in globals.css), one after another,
 * and the clinic's own then shimmer. Under a mouse a glow follows the
 * pointer over the block.
 */
export function StrapiDoseComparison({
  component,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.dose-comparison">
}) {
  const points = component.points ?? []
  const bars = component.bars ?? []

  return (
    <section>
      <PointerEffects />
      <Container>
        <div
          data-spotlight="dark"
          className="relative flex flex-wrap gap-5 overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#0b4b5b_0%,#062e38_100%)] px-5 py-8 text-white lg:gap-10 lg:rounded-[48px] lg:p-16"
        >
          <Image
            src="/images/tooth-watermark.svg"
            alt=""
            width={519}
            height={504}
            aria-hidden
            className="doctor-watermark pointer-events-none absolute top-1/2 -right-[6%] h-[120%] w-auto max-w-none -translate-y-1/2 opacity-[0.07]"
          />

          <div className="relative flex min-w-0 flex-[1_1_22.5rem] flex-col gap-4.5">
            {component.kicker && (
              <span className="text-sm text-white/70">{component.kicker}</span>
            )}
            <Typography
              tag="h2"
              className="heading-reveal mb-0! text-[1.75rem]! leading-[1.2]! font-normal! text-white sm:text-[clamp(1.75rem,3.4vw,2.625rem)]!"
            >
              {component.title}
            </Typography>
            {component.text && (
              <p className="m-0 text-base/[1.6] text-pretty text-white/85">
                {component.text}
              </p>
            )}
            {points.length > 0 && (
              <ul
                data-stagger
                className="mt-1 flex list-none flex-col gap-2.5 p-0"
              >
                {points.map((point) => (
                  <li
                    key={point.id}
                    className="flex items-center gap-3 text-[0.9375rem]/[1.45]"
                  >
                    <span className="size-2 flex-none rounded-full bg-[#6fd6e6]" />
                    {point.text}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {bars.length > 0 && (
            <div className="relative flex min-w-0 flex-[1_1_26.25rem] flex-col gap-4.5 rounded-3xl border border-white/12 bg-white/6 p-5 lg:p-7">
              {component.chartTitle && (
                <span className="text-sm text-white/70">
                  {component.chartTitle}
                </span>
              )}
              <dl className="m-0 flex flex-col gap-4.5">
                {bars.map((bar, index) => (
                  // The group holds the term and its value alone, as a `dl`
                  // must; the bar hangs off the value, drawn across the
                  // group's foot.
                  <div
                    key={bar.id}
                    className="relative flex justify-between gap-3 pb-[1.125rem] text-sm"
                  >
                    <dt
                      className={cn(
                        bar.ours ? "font-semibold text-white" : "text-white/80"
                      )}
                    >
                      {bar.label}
                    </dt>
                    <dd
                      className={cn(
                        "m-0 font-semibold whitespace-nowrap",
                        bar.ours ? "text-[#6fd6e6]" : "text-white/80"
                      )}
                    >
                      {bar.value}
                      <span
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-2.5 overflow-hidden rounded-full bg-white/8"
                      >
                        <span
                          className={cn(
                            "dose-bar block h-full rounded-full",
                            bar.ours
                              ? "dose-ours bg-[linear-gradient(90deg,#6fd6e6,#fff)]"
                              : "bg-white/32"
                          )}
                          style={
                            {
                              width: `${Math.min(100, Math.max(2, bar.share ?? 0))}%`,
                              "--d": `${250 + index * 120}ms`,
                            } as CSSProperties
                          }
                        />
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              {component.note && (
                <span className="text-xs/[1.5] text-white/60">
                  {component.note}
                </span>
              )}
            </div>
          )}
        </div>
      </Container>
    </section>
  )
}

StrapiDoseComparison.displayName = "StrapiDoseComparison"

export default StrapiDoseComparison
