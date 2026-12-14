import "server-only"

import type { Data } from "@repo/strapi-types"

import { Container } from "@/components/elementary/Container"
import { CountUpText } from "@/components/elementary/CountUpText"
import { PointerEffects } from "@/components/elementary/PointerEffects"
import Typography from "@/components/typography"
import type { PageBuilderComponentProps } from "@/types/general"

/** The length of the inner ring's line: 2π × its radius of 96. */
const RING = 603

/**
 * A dark block about how the device works: a kicker, a title and a
 * paragraph, with up to three small figures under them, beside a ring of
 * ticks. As the block comes into view the number in the ring counts up, a
 * line draws round it and a beam sweeps it (`.scan-*` in globals.css). Under
 * a mouse a glow follows the pointer over the block.
 */
export function StrapiScanCounter({
  component,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.scan-counter">
}) {
  const stats = component.stats ?? []
  // One per block: two counters on a page must not share the gradient.
  const ringId = `scan-ring-${component.id}`

  return (
    <section>
      <PointerEffects />
      <Container>
        <div
          data-spotlight="dark"
          className="relative flex flex-wrap items-center gap-5 overflow-hidden rounded-[28px] bg-[radial-gradient(120%_140%_at_85%_50%,#0f5a6c_0%,#073542_55%,#052a34_100%)] px-5 py-8 text-white lg:gap-10 lg:rounded-[48px] lg:p-16"
        >
          <div className="relative flex min-w-0 flex-[1_1_23.75rem] flex-col gap-4.5">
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
              <p className="m-0 max-w-125 text-base/[1.6] text-pretty text-white/85">
                {component.text}
              </p>
            )}

            {stats.length > 0 && (
              <dl
                data-stagger
                className="mt-2 grid grid-cols-3 gap-2 min-[400px]:gap-3"
              >
                {stats.map((stat) => (
                  <div
                    key={stat.id}
                    className="flex min-w-0 flex-col-reverse justify-end gap-1 rounded-[18px] border border-white/12 bg-white/7 px-2 py-3 min-[400px]:px-2.5 sm:p-4"
                  >
                    <dt className="text-xs/[1.35] text-white/72 sm:text-[0.8125rem]/[1.35]">
                      {stat.note}
                    </dt>
                    <dd className="m-0 text-[clamp(0.875rem,4.4vw,1rem)] font-semibold whitespace-nowrap sm:text-[1.375rem]">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div className="relative flex min-w-0 flex-[1_1_20rem] justify-center">
            <div className="relative aspect-square w-60 sm:w-75 lg:w-90">
              <svg
                aria-hidden
                viewBox="0 0 300 300"
                className="absolute inset-0 size-full overflow-visible"
              >
                <defs>
                  <linearGradient id={ringId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#6fd6e6" />
                    <stop offset="1" stopColor="#ffffff" />
                  </linearGradient>
                </defs>
                <circle
                  cx="150"
                  cy="150"
                  r="138"
                  fill="none"
                  stroke="rgba(255,255,255,.1)"
                />
                <circle
                  cx="150"
                  cy="150"
                  r="120"
                  fill="none"
                  stroke="#6fd6e6"
                  strokeOpacity=".95"
                  strokeWidth="10"
                  strokeDasharray="1.5 8.9"
                />
                <circle
                  className="scan-ring-line"
                  transform="rotate(-90 150 150)"
                  cx="150"
                  cy="150"
                  r="96"
                  fill="none"
                  stroke={`url(#${ringId})`}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={RING}
                />
              </svg>
              <div className="scan-sweep absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(111,214,230,0)_0deg,rgba(111,214,230,0)_300deg,rgba(111,214,230,.35)_360deg)] [mask:radial-gradient(circle,transparent_52%,#000_53%,#000_72%,transparent_73%)]" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                <span className="text-5xl leading-none font-semibold tabular-nums lg:text-[4rem]">
                  <CountUpText
                    text={(component.count ?? 0).toLocaleString("uk-UA")}
                    duration={2200}
                    threshold={0.4}
                  />
                </span>
                {component.countLabel && (
                  <span className="text-sm text-white/72">
                    {component.countLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}

StrapiScanCounter.displayName = "StrapiScanCounter"

export default StrapiScanCounter
