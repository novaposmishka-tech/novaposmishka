import "server-only"

import type { Data } from "@repo/strapi-types"
import { Check } from "lucide-react"
import Image from "next/image"
import type { CSSProperties } from "react"

import {
  TabList,
  TabPanel,
  TabRoot,
  TabTrigger,
} from "@/components/elementary/BareTabs"
import { Container } from "@/components/elementary/Container"
import { BookPill } from "@/components/elementary/PillLinks"
import { PointerEffects } from "@/components/elementary/PointerEffects"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import Typography from "@/components/typography"
import { formatAmount } from "@/lib/prices"
import type { PageBuilderComponentProps } from "@/types/general"

type Guide = Data.Component<"sections.scan-guide">
type Tab = NonNullable<Guide["tabs"]>[number]

/**
 * «What a scan shows»: a row of tabs, one for each treatment, and under it a
 * pane with the chosen tab's headline and points beside a card listing the
 * studies it may call for — the doctor picks which, as the note under them
 * says — with the one price any study costs, from the price list, and a
 * booking button. The row scrolls sideways on a phone.
 *
 * Once the block is in view, a tab picked plays in: its icon gives a little
 * bounce, the pane and the card rise, the photograph comes up into its frame
 * and the ticks pop in one by one (`.tab-*` and `.check-pop` in
 * globals.css). The first tab does the same as the block first appears.
 */
export function StrapiScanGuide({
  component,
}: PageBuilderComponentProps & {
  component: Guide
}) {
  const tabs = component.tabs ?? []

  if (tabs.length === 0) {
    return <div hidden />
  }

  return (
    <section>
      <PointerEffects />
      <Container className="flex flex-col">
        <div className="mb-6 flex max-w-180 flex-col gap-3">
          <Typography
            tag="h2"
            className="heading-reveal text-brand-ink mb-0! text-[1.75rem]! leading-[1.2]! font-normal! sm:text-[clamp(1.75rem,3.4vw,2.625rem)]!"
          >
            {component.title}
          </Typography>
          {component.description && (
            <p className="m-0 text-base/[1.6] text-[#5f6b73]">
              {component.description}
            </p>
          )}
        </div>

        <TabRoot defaultValue={String(tabs[0]?.id)}>
          <TabList
            aria-label={component.title ?? undefined}
            className="-mx-3.75 mb-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-3.75 py-0.5 md:-mx-15 md:px-15 lg:mx-0 lg:flex-wrap lg:px-0"
          >
            {tabs.map((tab) => (
              <TabTrigger
                key={tab.id}
                value={String(tab.id)}
                className="group/tab text-brand-ink data-[state=active]:border-brand-light data-[state=active]:bg-brand-light flex h-12 flex-none cursor-pointer items-center gap-2 rounded-full border border-[#d5dbe3] bg-white py-0 pr-5 pl-2 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors duration-250 data-[state=active]:text-white"
              >
                <span className="tab-icon flex size-8.5 flex-none items-center justify-center rounded-full bg-[#f2f4f8] transition-colors group-data-[state=active]/tab:bg-white/14">
                  {tab.icon?.media && (
                    <StrapiBasicImage
                      component={{ ...tab.icon, alt: "" }}
                      width={60}
                      height={60}
                      sizes="30px"
                      className="size-7.5 object-contain"
                    />
                  )}
                </span>
                {tab.name}
              </TabTrigger>
            ))}
          </TabList>

          {tabs.map((tab) => (
            // Every pane is rendered, the closed ones hidden: their text is
            // in the page for search engines, and their pills are there for
            // PointerEffects, which looks them up once. Shown again, a pane
            // replays its entrance, as display: none resets an animation.
            <TabPanel
              key={tab.id}
              value={String(tab.id)}
              forceMount
              className="data-[state=inactive]:hidden"
            >
              <Pane tab={tab} guide={component} />
            </TabPanel>
          ))}
        </TabRoot>
      </Container>
    </section>
  )
}

/** A tab's pane: what the scan shows for it, and the studies to book. */
function Pane({ tab, guide }: { readonly tab: Tab; readonly guide: Guide }) {
  const points = (tab.points ?? "")
    .split("\n")
    .map((point) => point.trim())
    .filter(Boolean)
  const studies = tab.studies ?? []
  const price = guide.price

  return (
    <div className="flex flex-wrap gap-5 rounded-[28px] bg-[#f2f4f8] px-4.5 py-6 lg:gap-10 lg:rounded-[48px] lg:p-12">
      <div className="tab-body flex min-w-0 flex-[1_1_26.25rem] flex-col gap-4.5">
        {tab.kicker && (
          <span className="text-sm text-[#8a95a0]">{tab.kicker}</span>
        )}
        {tab.headline && (
          <p className="text-brand-light m-0 text-[1.3125rem]/[1.35] text-pretty lg:text-[1.625rem]/[1.35]">
            {tab.headline}
          </p>
        )}
        {points.length > 0 && (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-2.5 p-0">
            {points.map((point, index) => (
              <li
                // Lines of one text field: two may read the same, and they
                // never move.
                // eslint-disable-next-line react/no-array-index-key
                key={`${index}-${point}`}
                className="text-brand-ink flex items-start gap-3 rounded-2xl bg-white px-4 py-3.5 text-[0.9375rem]/[1.45]"
              >
                <span
                  className="check-pop mt-px flex size-5.5 flex-none items-center justify-center rounded-full bg-[#eef5f7]"
                  style={{ "--d": `${150 + index * 90}ms` } as CSSProperties}
                >
                  <Check
                    aria-hidden
                    className="text-brand-teal size-2.75 stroke-[3.5]"
                  />
                </span>
                {point}
              </li>
            ))}
          </ul>
        )}
      </div>

      {studies.length > 0 && (
        <div className="flex min-w-0 flex-[1_1_18.75rem] flex-col">
          <div className="tab-card flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_18px_40px_-26px_rgba(6,47,58,.4)]">
            <div className="relative flex h-45 items-end justify-center overflow-hidden bg-[linear-gradient(160deg,#eef5f7_0%,#dcebf0_100%)] lg:h-55">
              <Image
                src="/images/tooth-watermark.svg"
                alt=""
                width={519}
                height={504}
                aria-hidden
                className="doctor-watermark absolute top-1/2 left-1/2 h-[120%] w-auto max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.07]"
              />
              {tab.photo?.media && (
                <StrapiBasicImage
                  component={{ ...tab.photo, alt: "" }}
                  sizes="(min-width: 1024px) 400px, 90vw"
                  className="tab-photo relative h-full w-auto max-w-full object-contain object-bottom"
                />
              )}
            </div>
            <div className="flex flex-1 flex-col gap-3 px-6 pt-5.5 pb-6">
              <span className="text-sm text-[#8a95a0]">Можуть знадобитися</span>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {studies.map((study) => (
                  <li
                    key={study.id}
                    className="text-brand-ink inline-flex items-center gap-2 rounded-full bg-[#f2f4f8] py-1.5 pr-3 pl-1.5 text-sm/[1.3] font-semibold"
                  >
                    <span className="text-brand-teal rounded-full bg-white px-2 py-0.75 text-[0.6875rem] font-bold tracking-[0.04em]">
                      {study.tag}
                    </span>
                    {study.name}
                  </li>
                ))}
              </ul>
              {guide.note && (
                <p className="m-0 text-sm/[1.5] text-pretty text-[#5f6b73]">
                  {guide.note}
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1.5">
                {price && (
                  <span className="flex flex-col gap-0.5">
                    {guide.priceNote && (
                      <span className="text-[0.8125rem] text-[#5f6b73]">
                        {guide.priceNote}
                      </span>
                    )}
                    <span className="flex items-baseline gap-1.5">
                      <span className="text-brand-teal text-[1.875rem] font-semibold">
                        {formatAmount(price.amount ?? 0, price.amountTo)}
                      </span>
                      <span className="text-base text-[#5f6b73]">грн</span>
                    </span>
                  </span>
                )}
                <BookPill
                  label={guide.bookLabel || "Записатися"}
                  location="scan-guide"
                  className="h-12 px-5.5"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

StrapiScanGuide.displayName = "StrapiScanGuide"

export default StrapiScanGuide
