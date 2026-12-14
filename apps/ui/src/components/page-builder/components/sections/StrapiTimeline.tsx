import "server-only"

import type { Data } from "@repo/strapi-types"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import Typography from "@/components/typography"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * How a visit goes: numbered steps in a row, joined at a desktop by a line
 * that fills in as the block comes into view (`.timeline-fill` in
 * globals.css) while the steps come up one after another and their numbers
 * pop in (`.timeline-step`, `.timeline-dot`). Each is a pale
 * card with how long it takes, what it is and a line about it. On a phone
 * and a tablet the steps stack, without the line.
 */
export function StrapiTimeline({
  component,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.timeline">
}) {
  const steps = component.steps ?? []

  if (steps.length === 0) {
    return <div hidden />
  }

  return (
    <section>
      <Container className="flex flex-col gap-8">
        <Typography
          tag="h2"
          className="heading-reveal text-brand-ink mb-0! text-[1.75rem]! leading-[1.2]! font-normal! sm:text-[clamp(1.75rem,3.4vw,2.625rem)]!"
        >
          {component.title}
        </Typography>

        <div className="relative">
          <div
            aria-hidden
            className="absolute inset-x-5 top-5 hidden h-0.5 rounded-sm bg-[#eef0f4] lg:block"
          >
            <div className="timeline-fill h-full rounded-sm bg-[linear-gradient(90deg,#1e7f96,#6fd6e6)]" />
          </div>

          <ol
            className="relative m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-[repeat(var(--steps),minmax(0,1fr))] lg:gap-6"
            style={{ "--steps": steps.length } as CSSProperties}
          >
            {steps.map((step, index) => (
              <li
                key={step.id}
                className="timeline-step flex flex-col gap-3.5"
                style={
                  {
                    "--d": `${index * 280}ms`,
                    "--dot": `${200 + index * 380}ms`,
                  } as CSSProperties
                }
              >
                {/* On the line at a desktop; without the line, inside the
                    card, so the number does not hang apart from its step. */}
                <span className="timeline-dot bg-brand-gradient hidden size-10.5 items-center justify-center rounded-full text-sm font-semibold text-white shadow-[0_0_0_6px_#fff] lg:flex">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="flex flex-1 flex-col gap-2.5 rounded-[20px] bg-[#f2f4f8] p-5.5">
                  <div className="flex items-center gap-3 lg:contents">
                    <span className="timeline-dot bg-brand-gradient flex size-9 flex-none items-center justify-center rounded-full text-[0.8125rem] font-semibold text-white lg:hidden">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {step.time && (
                      <span className="text-brand-teal self-start rounded-full bg-white px-2.5 py-1 text-[0.8125rem] font-semibold max-lg:self-center">
                        {step.time}
                      </span>
                    )}
                  </div>
                  <span className="text-brand-ink text-lg font-semibold">
                    {step.title}
                  </span>
                  {step.text && (
                    <span className="text-[0.9375rem]/[1.5] text-pretty text-[#5f6b73]">
                      {step.text}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  )
}

StrapiTimeline.displayName = "StrapiTimeline"

export default StrapiTimeline
