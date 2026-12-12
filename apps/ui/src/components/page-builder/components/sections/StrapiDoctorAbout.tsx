import "server-only"

import type { Data } from "@repo/strapi-types"
import { ArrowDown, ArrowRight, Phone } from "lucide-react"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import { LeadFormLink } from "@/components/elementary/LeadFormLink"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import StrapiLink from "@/components/page-builder/components/utilities/StrapiLink"
import { LEAD_FORM_ANCHOR } from "@/lib/analytics"
import { readClinicPhone, readPageDoctor } from "@/lib/doctor-page"
import { doctorServices } from "@/lib/doctors"
import { Link } from "@/lib/navigation"
import { cn } from "@/lib/styles"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * When a column's line comes in: a beat after the one above it, the right
 * column a little behind the left.
 */
function stagger(column: number) {
  let index = 0

  return () =>
    ({ "--d": `${180 + index++ * 90 + column * 60}ms` }) as CSSProperties
}

/** A training row's label, without the colon the doctors' entries end on. */
const label = (text: string) => text.trim().replace(/:$/u, "")

/**
 * «Про лікаря» on a doctor's page: on the left their words — a line they
 * stand by, a paragraph about how they work — and their training; on the
 * right the procedures they do, each a card leading to its page, and at the
 * foot of the column a card to call or book them.
 *
 * The words are the doctor's, read from the doctor whose page this is; the
 * block holds only the headings. On a page no doctor links to it draws
 * nothing. The columns come in from either side when the reader reaches the
 * block — see `.doctor-from-left` in globals.css.
 */
export async function StrapiDoctorAbout({
  component,
  page,
  pageParams,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.doctor-about">
}) {
  const [doctor, phone] = await Promise.all([
    readPageDoctor(page?.documentId),
    readClinicPhone(pageParams?.locale),
  ])

  if (!doctor) {
    return <div hidden />
  }

  const services = doctorServices(doctor)
  // A row without a label is kept, as the team page keeps it: only one
  // with nothing to say is left out.
  const credentials = (doctor.credentials ?? []).filter((entry) =>
    entry.value?.trim()
  )
  const portrait = [doctor.avatar, doctor.photo].find((image) => image?.media)
  // «Запис до» takes the genitive; without it the card does without the name
  // rather than read «Запис до Сергій Шевчук».
  const genitive = doctor.nameGenitive?.trim()
  const booking = genitive ? `Запис до ${genitive}` : "Запис до лікаря"
  const left = stagger(0)
  const right = stagger(1)

  return (
    <section>
      <Container>
        <div className="bg-brand-mist flex flex-col gap-10 rounded-[1.75rem] px-5 py-7 lg:flex-row lg:gap-14 lg:rounded-[3rem] lg:p-14">
          <div className="doctor-from-left flex min-w-0 flex-col gap-5 lg:flex-[1_1_26.25rem]">
            <span className="text-sm text-[#8a95a0]" style={left()}>
              {component.title || "Про лікаря"}
            </span>

            {doctor.quote && (
              <blockquote
                className="text-brand-light m-0 text-[1.3125rem]/[1.4] text-pretty lg:text-2xl/[1.4]"
                style={left()}
              >
                {doctor.quote}
              </blockquote>
            )}

            {doctor.about && (
              <p
                className="m-0 text-base/[1.65] text-pretty text-[#3d4850]"
                style={left()}
              >
                {doctor.about}
              </p>
            )}

            {credentials.length > 0 && (
              <div
                className="mt-1.5 flex flex-col rounded-[1.25rem] bg-white px-5.5 py-4.5 lg:mt-auto"
                style={left()}
              >
                <span className="mb-1.5 text-sm text-[#8a95a0]">
                  {component.educationTitle || "Освіта та кваліфікація"}
                </span>
                <ul className="m-0 flex list-none flex-col p-0">
                  {credentials.map((entry, index) => (
                    <li
                      key={entry.id}
                      className={cn(
                        "flex gap-3.5 py-2.5",
                        index > 0 && "border-t border-[#eef0f4]"
                      )}
                    >
                      <span
                        aria-hidden
                        className="doctor-dot bg-brand-teal mt-1.75 size-2 flex-none rounded-full"
                        style={
                          { "--d": `${520 + index * 90}ms` } as CSSProperties
                        }
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        {entry.label?.trim() && (
                          <span className="text-[0.8125rem] text-[#8a95a0]">
                            {label(entry.label)}
                          </span>
                        )}
                        <span className="text-brand-ink text-[0.9375rem]/[1.5] font-semibold">
                          {entry.value}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="doctor-from-right flex min-w-0 flex-col gap-3 lg:flex-[1_1_23.75rem]">
            {services.length > 0 && (
              <div
                className="flex items-center justify-between gap-3"
                style={right()}
              >
                <span className="text-sm text-[#8a95a0]">
                  {component.servicesTitle || "Напрямки лікаря"}
                </span>
                {component.servicesLink && (
                  <StrapiLink
                    component={component.servicesLink}
                    className="text-brand-teal hover:text-brand-light h-auto gap-1 bg-transparent p-0 text-sm font-semibold shadow-none transition-colors hover:bg-transparent"
                  >
                    {component.servicesLink.label}
                    <ArrowRight aria-hidden className="size-3.5" />
                  </StrapiLink>
                )}
              </div>
            )}

            {services.map((service) => (
              <Link
                key={service.key}
                href={service.href}
                className="text-brand-ink flex items-center gap-4 rounded-[1.25rem] bg-white py-3 pr-4.5 pl-3 transition-[translate,box-shadow] duration-300 ease-(--ease-doctor) hover:translate-x-1 hover:shadow-[0_14px_30px_-18px_rgba(6,47,58,0.45)]"
                style={right()}
              >
                <span className="bg-brand-mist flex size-16 flex-none items-center justify-center rounded-2xl">
                  {service.image && (
                    <StrapiBasicImage
                      component={{ ...service.image, alt: "" }}
                      width={116}
                      height={116}
                      sizes="58px"
                      className="size-14.5 object-contain"
                    />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.75">
                  <span className="text-[1.0625rem]/[1.3] font-semibold">
                    {service.name}
                  </span>
                  {service.description && (
                    <span className="line-clamp-2 text-sm/[1.4] text-[#5f6b73]">
                      {service.description}
                    </span>
                  )}
                </span>
                <span
                  aria-hidden
                  className="text-brand-teal flex size-9 flex-none items-center justify-center rounded-full border border-[#d5dbe3]"
                >
                  <ArrowRight className="size-4" />
                </span>
              </Link>
            ))}

            <div className="mt-auto pt-3" style={right()}>
              <div className="flex flex-col gap-3.5 rounded-[1.25rem] bg-white p-4.5">
                <div className="flex items-center gap-3.5">
                  {portrait?.media && (
                    <span className="relative size-13 flex-none overflow-hidden rounded-full bg-[#eef5f7]">
                      <StrapiBasicImage
                        component={{ ...portrait, alt: "" }}
                        width={176}
                        sizes="88px"
                        className={cn(
                          "absolute left-1/2 h-auto max-w-none -translate-x-1/2",
                          // The round portrait fills its circle; the team
                          // photograph is a whole figure, so the circle
                          // frames its head, as the design crops it.
                          doctor.avatar?.media
                            ? "top-0 w-full"
                            : "top-[6%] w-[170%]"
                        )}
                      />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-brand-ink text-base font-semibold">
                      {booking}
                    </span>
                    {component.bookingNote && (
                      <span className="text-sm/[1.4] text-[#5f6b73]">
                        {component.bookingNote}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(9.375rem,1fr))] gap-2">
                  {phone && (
                    <a
                      href={phone.href}
                      aria-label={`Зателефонувати ${phone.text}`}
                      className="border-brand-teal text-brand-light hover:bg-brand-surface flex h-11 items-center justify-center gap-2 rounded-full border bg-white text-sm font-semibold whitespace-nowrap transition-colors duration-250"
                    >
                      <Phone
                        aria-hidden
                        className="text-brand-teal size-3.5 fill-current"
                      />
                      {phone.text}
                    </a>
                  )}
                  <LeadFormLink
                    href={LEAD_FORM_ANCHOR}
                    className="bg-brand-teal before:bg-brand-gradient shadow-brand-button text-brand-inverted relative flex h-11 items-center justify-center overflow-hidden rounded-full text-sm font-semibold whitespace-nowrap before:absolute before:inset-0 before:transition-opacity before:duration-250 hover:before:opacity-0"
                  >
                    <span className="relative flex items-center gap-1.5">
                      Записатися
                      <ArrowDown aria-hidden className="size-4" />
                    </span>
                  </LeadFormLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}

StrapiDoctorAbout.displayName = "StrapiDoctorAbout"

export default StrapiDoctorAbout
