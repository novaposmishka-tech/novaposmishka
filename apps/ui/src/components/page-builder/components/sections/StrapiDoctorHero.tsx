import "server-only"

import type { Data } from "@repo/strapi-types"
import { ArrowRight, Phone } from "lucide-react"
import Image from "next/image"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import { CountUp } from "@/components/elementary/CountUp"
import { LeadFormLink } from "@/components/elementary/LeadFormLink"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import { LEAD_FORM_ANCHOR } from "@/lib/analytics"
import { readClinicPhone, readPageDoctor } from "@/lib/doctor-page"
import { nameLines } from "@/lib/doctors"
import { cn } from "@/lib/styles"
import type { PageBuilderComponentProps } from "@/types/general"

/** When each of the text column's lines comes up, after the one before. */
const delay = (index: number): CSSProperties =>
  ({ "--d": `${index === 0 ? 0 : 200 + index * 90}ms` }) as CSSProperties

/**
 * The top of a doctor's page: what they do, their name, a line about them,
 * the buttons to book or call, the clinic's rating beside two facts of
 * theirs, and their photograph standing in a pale frame with the clinic's
 * tooth behind them.
 *
 * Everything but the rating and the button's words is the doctor's, read
 * from the doctor whose page this is; on a page no doctor links to the block
 * draws nothing. It plays in as the page loads — see `.doctor-in` and the
 * rest in globals.css.
 */
export async function StrapiDoctorHero({
  component,
  page,
  pageParams,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.doctor-hero">
}) {
  const [doctor, phone] = await Promise.all([
    readPageDoctor(page?.documentId),
    readClinicPhone(pageParams?.locale),
  ])

  if (!doctor) {
    return <div hidden />
  }

  const role = doctor.role?.trim() || doctor.specialty?.trim()
  const badge = doctor.directions?.find((entry) => entry.icon?.media)?.icon
  const lines = nameLines(doctor.name ?? "")
  const rating = component.rating
  const facts = [
    ...(rating
      ? [
          {
            key: "rating",
            value: (
              <>
                <CountUp value={Number(rating.score)} />
                <Star />
              </>
            ),
            note: rating.label,
          },
        ]
      : []),
    ...(doctor.facts ?? []).map((fact) => ({
      key: String(fact.id),
      value: fact.value,
      note: fact.note,
    })),
  ]

  return (
    <section>
      <Container className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,32.5rem)] lg:gap-14">
        <div className="flex min-w-0 flex-col gap-6">
          {role && (
            <span
              className="doctor-in text-brand-light bg-brand-mist flex items-center gap-2.5 self-start rounded-full py-1.5 pr-4.5 pl-1.5 text-[0.9375rem] font-semibold"
              style={delay(0)}
            >
              {badge && (
                <span className="flex size-9 flex-none items-center justify-center rounded-full bg-white">
                  <StrapiBasicImage
                    component={{ ...badge, alt: "" }}
                    width={60}
                    height={60}
                    sizes="30px"
                    className="size-7.5 object-contain"
                  />
                </span>
              )}
              {role}
            </span>
          )}

          <h1 className="m-0! text-[2.5rem]! leading-[1.08]! font-semibold tracking-[-0.01em] lg:text-[clamp(3rem,5.6vw,4.5rem)]!">
            {lines.map((line, index) => (
              <span
                // Lines of one text field: two may read the same, and they
                // never move.
                // eslint-disable-next-line react/no-array-index-key
                key={`${index}-${line}`}
                className={cn(
                  "doctor-line block",
                  index === 0
                    ? "text-brand-light"
                    : "text-brand-teal pl-6 lg:pl-14"
                )}
                style={{ "--d": `${120 + index * 140}ms` } as CSSProperties}
              >
                {line}
              </span>
            ))}
          </h1>

          {doctor.lead && (
            <p
              className="doctor-in m-0 max-w-130 text-base/[1.55] text-pretty text-[#5f6b73] lg:text-lg/[1.55]"
              style={delay(2)}
            >
              {doctor.lead}
            </p>
          )}

          <div
            className="doctor-in grid max-w-130 grid-cols-[repeat(auto-fit,minmax(13.75rem,1fr))] gap-3"
            style={delay(3)}
          >
            <LeadFormLink
              href={LEAD_FORM_ANCHOR}
              className="bg-brand-teal before:bg-brand-gradient shadow-brand-button text-brand-inverted relative flex h-13.5 items-center justify-center overflow-hidden rounded-full px-6 text-[0.9375rem] font-semibold whitespace-nowrap before:absolute before:inset-0 before:transition-opacity before:duration-250 hover:before:opacity-0"
            >
              <span className="relative flex items-center gap-2">
                {component.bookLabel || "Записатися до лікаря"}
                <ArrowRight aria-hidden className="size-4.5" />
              </span>
            </LeadFormLink>

            {phone && (
              <a
                href={phone.href}
                className="border-brand-teal text-brand-ink hover:bg-brand-surface flex h-13.5 items-center justify-center gap-2.5 rounded-full border bg-white px-6 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors duration-250"
              >
                <Phone
                  aria-hidden
                  className="text-brand-teal size-4 fill-current"
                />
                {phone.text}
              </a>
            )}
          </div>

          {facts.length > 0 && (
            <dl
              className="mt-2 grid border-t border-[#eef0f4] pt-6"
              style={{
                gridTemplateColumns: `repeat(${facts.length}, minmax(0, 1fr))`,
              }}
            >
              {facts.map((fact, index) => (
                <div
                  key={fact.key}
                  className={cn(
                    "doctor-in flex flex-col-reverse justify-end gap-1 px-3 lg:px-6",
                    index === 0 && "pl-0 lg:pl-0",
                    index === facts.length - 1 && "pr-0 lg:pr-0",
                    index > 0 && "border-l border-[#eef0f4]"
                  )}
                  style={{ "--d": `${680 + index * 110}ms` } as CSSProperties}
                >
                  <dt className="text-[0.8125rem]/[1.35] text-[#8a95a0]">
                    {fact.note}
                  </dt>
                  <dd className="text-brand-light m-0 flex items-center gap-1.5 text-lg font-semibold sm:text-[1.375rem] lg:text-[1.625rem]">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {doctor.photo?.media && (
          <div className="doctor-photo relative mx-auto flex aspect-[1/1.02] w-full max-w-130 items-end justify-center overflow-hidden rounded-(--photo-radius) bg-[linear-gradient(160deg,#eef5f7_0%,#f2f4f8_60%,#e6edf3_100%)] [--photo-radius:1.75rem] lg:[--photo-radius:2.5rem]">
            <span className="pointer-events-none absolute top-[46%] left-1/2 h-[88%] -translate-x-1/2 -translate-y-1/2 opacity-[0.07]">
              <Image
                src="/images/tooth-watermark.svg"
                alt=""
                width={519}
                height={504}
                aria-hidden
                className="doctor-watermark h-full w-auto max-w-none"
              />
            </span>
            <StrapiBasicImage
              component={{
                ...doctor.photo,
                alt:
                  doctor.photo.alt ||
                  [doctor.name, role].filter(Boolean).join(", "),
              }}
              priority
              sizes="(min-width: 1024px) 520px, 100vw"
              className="doctor-figure relative h-[96%] w-auto max-w-full object-contain object-bottom"
            />
          </div>
        )}
      </Container>
    </section>
  )
}

/** The star after the rating, in the gold the design draws it. */
function Star() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-4.5 flex-none fill-[#f5b43c]"
    >
      <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" />
    </svg>
  )
}

StrapiDoctorHero.displayName = "StrapiDoctorHero"

export default StrapiDoctorHero
