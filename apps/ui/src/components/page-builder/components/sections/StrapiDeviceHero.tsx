import "server-only"

import type { Data } from "@repo/strapi-types"
import { Timer } from "lucide-react"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import { CountUpText } from "@/components/elementary/CountUpText"
import { BookPill, PhonePill } from "@/components/elementary/PillLinks"
import { PointerEffects } from "@/components/elementary/PointerEffects"
import { ScrollProgress } from "@/components/elementary/ScrollProgress"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import { readClinicPhone } from "@/lib/doctor-page"
import { formatAmount } from "@/lib/prices"
import { cn } from "@/lib/styles"
import type { PageBuilderComponentProps } from "@/types/general"

/** When each of the text column's lines comes up, after the one before. */
const delay = (index: number): CSSProperties =>
  ({ "--d": `${index === 0 ? 0 : 260 + index * 90}ms` }) as CSSProperties

/** Where the three cards float beside the device, as the design sets them. */
const CHIP_PLACES = [
  "top-[14%] left-0 sm:-left-[4%]",
  "top-[46%] right-0 sm:-right-[6%]",
  "bottom-[8%] left-[4%] sm:left-[2%]",
]

/**
 * The top of a page about a piece of equipment: a tag, a title of up to
 * three lines (the second set in and coloured), the lead, the buttons to
 * book or call and a note of the price, beside the device in a pale ring
 * with two orbits turning round it, a scan line passing over it and up to
 * three cards floating at its sides. A row of facts closes it.
 *
 * It plays in as the page loads — see `.doctor-in`, `.device-*` and the rest
 * in globals.css — and its facts count up. Under a mouse the device, its
 * orbits and its cards drift against the pointer, each by its own depth
 * (`PointerEffects`). A bar along the top of the window shows how far down
 * the page the reader is. All of it holds still for a reader who asked for
 * less motion.
 */
export async function StrapiDeviceHero({
  component,
  pageParams,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.device-hero">
}) {
  const phone = await readClinicPhone(pageParams?.locale)
  const lines = (component.title ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
  const chips = component.chips ?? []
  const facts = component.facts ?? []
  // A line of the price list, so the note moves with the list.
  const price = component.price

  return (
    <section>
      <ScrollProgress />
      <PointerEffects />
      <Container className="flex flex-col">
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 lg:grid-cols-2 lg:gap-12">
          <div className="flex min-w-0 flex-col gap-6">
            {component.tag && (
              <span
                className="doctor-in border-brand-teal text-brand-light flex items-center gap-2 self-start rounded-full border px-4 py-1.5 text-sm whitespace-nowrap"
                style={delay(0)}
              >
                <span className="device-pulse bg-brand-teal size-1.75 rounded-full" />
                {component.tag}
              </span>
            )}

            <h1 className="m-0! text-[clamp(2rem,9.8vw,2.375rem)]! leading-[1.06]! font-semibold tracking-[-0.01em] sm:text-[3.125rem]! lg:text-[clamp(2.75rem,calc(6.5vw-1.5rem),4.625rem)]!">
              {lines.map((line, index) => (
                <span
                  // Lines of one text field: two may read the same, and they
                  // never move.
                  // eslint-disable-next-line react/no-array-index-key
                  key={`${index}-${line}`}
                  className={cn(
                    "doctor-line block",
                    index === 1
                      ? "text-brand-teal pl-6 sm:pl-16"
                      : "text-brand-light"
                  )}
                  style={{ "--d": `${120 + index * 130}ms` } as CSSProperties}
                >
                  {line}
                </span>
              ))}
            </h1>

            {component.lead && (
              <p
                className="doctor-in m-0 max-w-130 text-base/[1.55] text-pretty text-[#5f6b73] lg:text-lg/[1.55]"
                style={delay(2)}
              >
                {component.lead}
              </p>
            )}

            <div
              className="doctor-in grid max-w-130 grid-cols-[repeat(auto-fit,minmax(13.75rem,1fr))] gap-3"
              style={delay(3)}
            >
              <BookPill
                label={component.bookLabel || "Записатися"}
                location="device-hero"
              />
              {phone && <PhonePill phone={phone} />}
            </div>

            {price?.amount != null && (
              <span
                className="doctor-in flex items-baseline gap-2.5 text-[0.9375rem] text-[#5f6b73]"
                style={delay(4)}
              >
                {component.priceNote}
                <span className="text-brand-teal text-[1.375rem] font-semibold">
                  {formatAmount(price.amount, price.amountTo)}
                </span>
                <span className="-ml-1.5">грн</span>
              </span>
            )}
          </div>

          <DeviceStage image={component.image} chips={chips} />
        </div>

        {facts.length > 0 && (
          <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-[#eef0f4] pt-7 lg:mt-10 lg:grid-cols-4 lg:gap-6">
            {facts.map((fact, index) => (
              <div
                key={fact.id}
                className="doctor-in flex flex-col-reverse justify-end gap-1.5"
                style={{ "--d": `${700 + index * 110}ms` } as CSSProperties}
              >
                <dt className="text-sm/[1.4] text-[#5f6b73]">{fact.note}</dt>
                <dd className="text-brand-light m-0 text-2xl/[1.1] font-semibold sm:text-[1.75rem] lg:text-[2.125rem]">
                  <CountUpText text={fact.value ?? ""} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Container>
    </section>
  )
}

/** The device in its ring, with the orbits, the scan line and the cards. */
function DeviceStage({
  image,
  chips,
}: {
  readonly image: Data.Component<"sections.device-hero">["image"]
  readonly chips: NonNullable<Data.Component<"sections.device-hero">["chips"]>
}) {
  return (
    <div className="relative mx-auto w-full max-w-130 lg:max-w-150">
      <div data-stage className="device-stage relative aspect-square w-full">
        <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_50%_45%,#ffffff_0%,#eef5f7_45%,#dcebf0_100%)]" />
        <div
          data-depth="10"
          className="device-orbit absolute inset-[1%] rounded-full border-[1.5px] border-dashed border-[#1e7f96]/35"
        >
          <span className="bg-brand-teal absolute -top-1.5 left-1/2 -ml-1.5 size-3 rounded-full shadow-[0_0_0_6px_rgba(30,127,150,.15),0_0_18px_rgba(30,127,150,.6)]" />
        </div>
        <div
          data-depth="18"
          className="device-orbit-back absolute inset-[12%] rounded-full border border-[#1e7f96]/20"
        >
          <span className="absolute top-1/2 -left-1 -mt-1 size-2 rounded-full bg-[#6fd6e6]" />
        </div>

        {image?.media && (
          <div
            data-depth="-14"
            className="absolute inset-[14%] flex items-center justify-center"
          >
            <StrapiBasicImage
              component={image}
              priority
              sizes="(min-width: 1024px) 420px, 72vw"
              className="device-float h-full w-full object-contain mix-blend-multiply"
            />
            <span className="device-scan pointer-events-none absolute inset-x-[6%] top-[8%] h-0.5 bg-[linear-gradient(90deg,rgba(30,127,150,0),#1e7f96_30%,#6fd6e6_50%,#1e7f96_70%,rgba(30,127,150,0))] opacity-0 shadow-[0_0_18px_4px_rgba(30,127,150,.35)]" />
          </div>
        )}

        {chips.slice(0, CHIP_PLACES.length).map((chip, index) => (
          // Three layers, each moving its own way: the drift against the
          // pointer, the entrance, the bob. An animated translate outranks a
          // set one, so the drift cannot ride on the entrance's layer.
          <div
            key={chip.id}
            data-depth={22 + index * 8}
            className={cn("absolute", CHIP_PLACES[index])}
          >
            <div
              className="device-chip-in"
              style={{ "--d": `${800 + index * 180}ms` } as CSSProperties}
            >
              <div
                className={cn(
                  "device-chip flex items-center gap-2.5 rounded-[18px] px-4 py-2.5",
                  chip.dark
                    ? "bg-brand-light text-white shadow-[0_18px_40px_-18px_rgba(6,47,58,.6)]"
                    : "bg-white shadow-[0_18px_40px_-18px_rgba(6,47,58,.45)]"
                )}
                style={
                  { "--float": `${2800 + index * 400}ms` } as CSSProperties
                }
              >
                <span
                  className={cn(
                    "flex size-9 flex-none items-center justify-center rounded-xl text-xs font-bold",
                    chip.dark
                      ? "bg-white/12 text-base"
                      : index === 0
                        ? "bg-brand-light text-white"
                        : "text-brand-teal bg-[#eef5f7] text-[0.8125rem]"
                  )}
                >
                  {chip.mark?.trim() || (
                    <Timer aria-hidden className="size-4.5" />
                  )}
                </span>
                <span className="flex flex-col leading-[1.3]">
                  {chip.label && (
                    <span
                      className={cn(
                        "text-xs",
                        chip.dark ? "text-white/70" : "text-[#8a95a0]"
                      )}
                    >
                      {chip.label}
                    </span>
                  )}
                  <span className="text-sm font-semibold whitespace-nowrap">
                    {chip.value}
                  </span>
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

StrapiDeviceHero.displayName = "StrapiDeviceHero"

export default StrapiDeviceHero
