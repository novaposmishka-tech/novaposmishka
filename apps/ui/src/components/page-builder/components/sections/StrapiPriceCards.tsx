import "server-only"

import type { Data } from "@repo/strapi-types"
import { ArrowRight } from "lucide-react"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import { LeadFormLink } from "@/components/elementary/LeadFormLink"
import { withoutArrow } from "@/components/elementary/PillLinks"
import { PointerEffects } from "@/components/elementary/PointerEffects"
import StrapiLink from "@/components/page-builder/components/utilities/StrapiLink"
import Typography from "@/components/typography"
import { LEAD_FORM_ANCHOR } from "@/lib/analytics"
import { formatAmount } from "@/lib/prices"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * Studies as cards: a tag, the study's name and price — both read from the
 * line of the price list the card picks, so a price changed there is
 * changed here — a line about it, and a button to book. A card whose line
 * is gone from the list is left out. A link to all the prices sits by the
 * heading.
 *
 * The cards rise one after another as the block comes into view, and then
 * their prices pop. Under a mouse a card leans toward the pointer with a
 * glow under it (`PointerEffects`).
 */
export function StrapiPriceCards({
  component,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.price-cards">
}) {
  const cards = (component.cards ?? []).filter((card) => card.price)
  if (cards.length === 0) {
    return <div hidden />
  }

  const bookLabel = withoutArrow(component.bookLabel || "Записатися")

  return (
    <section>
      <PointerEffects />
      <Container className="flex flex-col gap-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Typography
            tag="h2"
            className="heading-reveal text-brand-ink mb-0! text-[1.75rem]! leading-[1.2]! font-normal! sm:text-[clamp(1.75rem,3.4vw,2.625rem)]!"
          >
            {component.title}
          </Typography>
          {component.link && (
            <StrapiLink
              component={component.link}
              className="border-brand-teal text-brand-ink hover:bg-brand-gradient rounded-full border px-6 py-2.75 text-[0.9375rem] font-semibold transition-colors duration-250 hover:border-transparent hover:text-white"
            />
          )}
        </div>

        <ul
          data-stagger
          className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,22.5rem),1fr))] gap-4 p-0"
        >
          {cards.map((card, index) => (
            <li
              key={card.id}
              data-tilt
              data-spotlight
              className="lift relative flex flex-col gap-2.5 overflow-hidden rounded-3xl bg-white p-6 shadow-[0_0_0_1px_#eef0f4,0_6px_24px_-14px_rgba(20,40,60,.18)] hover:shadow-[0_0_0_1px_#e3e7ee,0_22px_40px_-22px_rgba(6,47,58,.45)] sm:min-h-57.5"
            >
              {card.tag && (
                <span className="text-brand-teal relative self-start rounded-full bg-[#eef5f7] px-2.5 py-1.25 text-xs font-bold tracking-[0.04em]">
                  {card.tag}
                </span>
              )}
              <span className="text-brand-ink relative text-lg/[1.35] font-semibold text-pretty">
                {card.price?.name}
              </span>
              {card.description && (
                <span className="relative text-sm/[1.5] text-pretty text-[#5f6b73]">
                  {card.description}
                </span>
              )}
              <div className="relative mt-auto flex items-center justify-between gap-3 border-t border-[#eef0f4] pt-2.5">
                <span className="whitespace-nowrap">
                  <span
                    className="price-pop text-brand-teal text-2xl font-semibold"
                    style={{ "--d": `${1450 + index * 80}ms` } as CSSProperties}
                  >
                    {card.price &&
                      formatAmount(card.price.amount ?? 0, card.price.amountTo)}
                  </span>{" "}
                  <span className="text-[0.9375rem] text-[#5f6b73]">грн</span>
                </span>
                <LeadFormLink
                  href={LEAD_FORM_ANCHOR}
                  data-analytics-location="price-cards"
                  className="border-brand-teal text-brand-light hover:bg-brand-gradient flex h-10.5 items-center gap-2 rounded-full border bg-white px-4.5 text-sm font-semibold whitespace-nowrap transition-colors duration-250 hover:border-transparent hover:text-white"
                >
                  {bookLabel}
                  <ArrowRight aria-hidden className="size-4" />
                </LeadFormLink>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

StrapiPriceCards.displayName = "StrapiPriceCards"

export default StrapiPriceCards
