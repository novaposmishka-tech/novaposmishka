import "server-only"

import type { Data } from "@repo/strapi-types"
import { ArrowRight } from "lucide-react"
import type { ReactNode } from "react"

import { Container } from "@/components/elementary/Container"
import { ScrollRow } from "@/components/elementary/ScrollRow"
import { JsonLd } from "@/components/page-builder/components/seo-utilities/JsonLd"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import StrapiLink from "@/components/page-builder/components/utilities/StrapiLink"
import Typography from "@/components/typography"
import { isDoctorPage } from "@/lib/doctor-page"
import { doctorPageHref, otherDoctors, pageDoctors } from "@/lib/doctors"
import { getEnvVar } from "@/lib/env-vars"
import { logError } from "@/lib/logging"
import { doctorsSchema } from "@/lib/metadata/doctors"
import { Link } from "@/lib/navigation"
import { fetchDoctors, fetchDoctorTeams } from "@/lib/strapi-api/content/server"
import { cn } from "@/lib/styles"
import type { PageBuilderComponentProps } from "@/types/general"

type Doctors = NonNullable<Data.Component<"sections.doctors">["doctors"]>

/**
 * The portrait panel both layouts stand a dentist in: a pale box with the
 * person on the floor of it and their head clear of the top edge.
 */
function Portrait({
  photo,
  className,
}: {
  readonly photo: NonNullable<Doctors[number]["photo"]>
  readonly className?: string
}) {
  return (
    <div
      className={cn("flex items-end justify-center overflow-hidden", className)}
    >
      <StrapiBasicImage
        component={photo}
        className="h-full w-auto object-contain object-bottom"
      />
    </div>
  )
}

/**
 * A dentist's card. Where their page is open (`doctorPageHref`) the whole
 * card leads there, the way the design draws it, through the link on their
 * name stretched over the card (`DoctorLink`): the link is named by the name
 * alone, and the rest of the card — the team page's training — is read as
 * what it is, not as the link's name. Any other card is a plain box.
 */
function DoctorCard({
  doctor,
  className,
  linkClassName,
  children,
}: {
  readonly doctor: Doctors[number]
  readonly className?: string
  /** What only a card that links has: a lift under the pointer, say. */
  readonly linkClassName?: string
  readonly children: ReactNode
}) {
  return (
    <div
      // The hover group only where the card leads somewhere: a card
      // without a page does not answer the pointer as if it did.
      className={cn(
        "relative",
        className,
        doctorPageHref(doctor) && ["group/doctor", linkClassName]
      )}
    >
      {children}
    </div>
  )
}

/**
 * The doctor's name, as the link to their page where it is open. Its
 * box is stretched over the card it stands in, so the card is pressed
 * anywhere, and the ring a keyboard shows goes round the card.
 */
function DoctorLink({
  doctor,
  children,
  radius = "after:rounded-[20px] lg:after:rounded-[30px]",
}: {
  readonly doctor: Doctors[number]
  readonly children: ReactNode
  /** The card's corners, for the ring to follow them. */
  readonly radius?: string
}) {
  const href = doctorPageHref(doctor)

  if (!href) {
    return children
  }

  return (
    <Link
      href={href}
      className={cn(
        "focus-visible:after:ring-brand-accent outline-none after:absolute after:inset-0 focus-visible:after:ring-2",
        radius
      )}
    >
      {children}
    </Link>
  )
}

export async function StrapiDoctors({
  component,
  page,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.doctors">
}) {
  const { title, subtitle, link, display } = component
  const doctors = component.doctors?.length
    ? component.doctors
    : await linkedDoctors(page)

  // Hidden, not nothing: the page drops the spacing of a section that hides
  // itself, and would keep it around one that is not there.
  if (!doctors?.length) {
    return <div hidden />
  }

  // The team page is a different page, not a wider version of the row: every
  // dentist's training is listed, and the frame sets the lot on a pane of
  // frosted glass that laps over the photograph above it. The editor picks it:
  // every doctor carries their training, so its presence no longer tells the
  // two apart.
  if (display === "team") {
    return (
      <>
        <DoctorsStructuredData doctors={doctors} />
        <DoctorsPage title={title} doctors={doctors} />
      </>
    )
  }

  return (
    <section id="doctors" className="scroll-mt-15 lg:scroll-mt-26.5">
      {/* The frame sets the link beside the heading on a desktop and under the
          carousel on a phone, so the grid moves it rather than a second copy of
          it in the markup. */}
      <Container className="flex flex-col gap-7.5 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-x-5 lg:gap-y-12.5">
        {(title || subtitle) && (
          <div className="flex max-w-2xl flex-col gap-4 lg:col-start-1 lg:row-start-1">
            {title && (
              <Typography tag="h2" className="text-brand-ink mb-0!">
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography className="text-brand-body">{subtitle}</Typography>
            )}
          </div>
        )}

        <div className="lg:col-span-2 lg:row-start-2">
          <ScrollRow label={title} className="gap-6.25">
            {doctors.map((doctor) => (
              <li
                key={doctor.id}
                className="flex w-full shrink-0 snap-start sm:w-[calc(50%-0.78125rem)] lg:w-[calc(33.333%-1.04166rem)]"
              >
                <DoctorCard
                  doctor={doctor}
                  className="flex w-full flex-col gap-4 lg:gap-5"
                >
                  {doctor.photo && (
                    <Portrait
                      photo={doctor.photo}
                      className="shadow-brand-card bg-brand-inverted group-hover/doctor:bg-brand-mist h-66.75 rounded-[20px] px-7 pt-9.75 transition-[translate,background-color] duration-300 ease-(--ease-out) motion-safe:group-hover/doctor:-translate-y-1 lg:h-92.25 lg:rounded-[30px]"
                    />
                  )}

                  <div className="flex flex-col gap-2.5 text-center">
                    <Typography
                      tag="h3"
                      className="text-brand-ink group-hover/doctor:text-brand-teal mb-0! text-lg/6.25! font-semibold transition-colors lg:text-xl/7!"
                    >
                      <DoctorLink doctor={doctor}>{doctor.name}</DoctorLink>
                    </Typography>
                    {doctor.specialty && (
                      <span className="text-brand-body text-sm/5 lg:text-base/5.5">
                        {doctor.specialty}
                      </span>
                    )}
                  </div>
                </DoctorCard>
              </li>
            ))}
          </ScrollRow>
        </div>

        {link && (
          <StrapiLink
            component={link}
            // Outlined in teal, the full width of the phone frame and hugging
            // its words on a desktop — the frame's second button again.
            className="border-brand-teal text-brand-ink hover:bg-brand-gradient! hover:shadow-brand-button hover:text-brand-inverted h-10 w-full justify-center gap-2 rounded-[30px] border bg-transparent bg-none px-5 text-sm/5 font-semibold shadow-none hover:border-transparent lg:col-start-2 lg:row-start-1 lg:h-12.5 lg:w-fit lg:px-7.5 lg:text-base/5.5"
          >
            {/* The frame draws this one both ways across its frames — on in
                one, off in two — and the call is that it is on, like the
                reviews block's. */}
            {link.label}
            <ArrowRight aria-hidden className="size-5" />
          </StrapiLink>
        )}
      </Container>
    </section>
  )
}

/**
 * The dentists linked to the direction or procedure this page is about, for a
 * block that picks none, and on a doctor's own page the clinic's other
 * doctors. None where the links cannot be read: that costs the page the
 * block, not the page itself.
 */
async function linkedDoctors(page: PageBuilderComponentProps["page"]) {
  if (!page?.documentId) {
    return []
  }

  try {
    const linked = pageDoctors(await fetchDoctorTeams(), page.documentId)

    // The clinic's other doctors only on a doctor's page: elsewhere the
    // whole list is not read for nothing.
    if (linked.length > 0 || !isDoctorPage(page)) {
      return linked as Doctors
    }

    return otherDoctors(await fetchDoctors(), page.documentId) as Doctors
  } catch (error) {
    logError(error, "The doctors of a page could not be read", {
      fullPath: page.fullPath,
    })

    return []
  }
}

/**
 * The team page.
 *
 * The frame pulls the whole list up over the photograph above it — 60px on a
 * phone, 200 on a desktop — onto a pane of the page's own mist at a fifth,
 * blurred. The page title sits at the top of that pane, over the picture, which
 * is why it is white and why it belongs here rather than to the hero.
 */
function DoctorsPage({
  title,
  doctors,
}: {
  readonly title?: string | null
  readonly doctors: Doctors
}) {
  return (
    <section id="doctors" className="scroll-mt-15 lg:scroll-mt-26.5">
      {/* The frame laps the pane 60 over the photograph on a phone and 200 on
          a desktop. The page-builder already sets the sections 80 and 90 apart,
          so the pull has to swallow that gap as well as the overlap. */}
      <Container className="group-has-data-photo-hero:-mt-35 lg:group-has-data-photo-hero:-mt-72.5">
        <div className="bg-brand-mist/20 flex flex-col gap-7.5 rounded-[20px] p-2.5 backdrop-blur-md lg:gap-12.5 lg:rounded-[50px] lg:px-12.5 lg:py-7.5">
          {title && (
            <Typography
              tag="h1"
              className="text-brand-inverted mb-0! text-center text-[1.625rem]/7.75! font-normal lg:text-[4.5rem]/19.75! lg:font-semibold"
            >
              {title}
            </Typography>
          )}

          <ul
            data-stagger
            className="grid list-none grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-7.5"
          >
            {doctors.map((doctor) => (
              <li key={doctor.id} className="flex">
                <DoctorCard
                  doctor={doctor}
                  className="shadow-brand-card flex w-full flex-col gap-5 rounded-[20px] bg-white p-5 lg:gap-7.5 lg:rounded-[20px] lg:p-7.5"
                  linkClassName="lift"
                >
                  <div className="flex items-center gap-3.75 lg:gap-5 xl:gap-7.5">
                    {doctor.photo && (
                      <Portrait
                        photo={doctor.photo}
                        // The frame rounds the portrait at 10 on a phone, not 26: measured
                        // off a 1:1 render of the mobile doctors frame, where the
                        // 100-wide photo turns its corner in ten pixels.
                        // From lg two cards share a row, and below about 1360
                        // that row is narrower than any the frame draws: its
                        // 256 photo left the name under a hundred pixels, and
                        // "Миколайович" ran out past the card. So the photo
                        // steps up with the room — 144, then 200 from xl — and
                        // is the frame's own 256 only where the longest
                        // patronymic still fits whole beside it.
                        className="bg-brand-mist h-23.75 w-21.25 shrink-0 rounded-[10px] px-2.5 pt-2.5 lg:h-34.25 lg:w-36 lg:rounded-[26px] lg:pt-3.75 xl:h-47.5 xl:w-50 min-[85rem]:h-60.75 min-[85rem]:w-64 min-[85rem]:pt-5"
                      />
                    )}

                    {/* min-w-0 so the column can be narrower than its longest
                      word, and break-words so such a word breaks inside the
                      card rather than running past it — a last resort the
                      sizes above are chosen to keep from happening. */}
                    <div className="flex min-w-0 flex-col gap-2.5 lg:gap-5">
                      <Typography
                        tag="h2"
                        className="text-brand-ink group-hover/doctor:text-brand-teal mb-0! text-base/5.5! font-semibold break-words transition-colors lg:text-xl/7! xl:text-2xl/8.5!"
                      >
                        <DoctorLink
                          doctor={doctor}
                          radius="after:rounded-[20px]"
                        >
                          {doctor.name}
                        </DoctorLink>
                      </Typography>
                      {doctor.specialty && (
                        // Outlined in teal, as the frame draws it — not filled.
                        // A minimum rather than a fixed height: the frame's roles
                        // are all one line, and a longer one — "Дитячий
                        // стоматолог" on a narrow card — spilled out of the pill
                        // instead of making it taller. The padding keeps a single
                        // line at the frame's 27 and 34.
                        <span className="border-brand-teal text-brand-ink flex min-h-6.75 w-fit items-center rounded-full border px-4 py-1 text-xs/[1.0625rem] lg:min-h-8.5 lg:px-5 lg:py-1.25 lg:text-base/5.5">
                          {doctor.specialty}
                        </span>
                      )}
                    </div>
                  </div>

                  {doctor.credentials && doctor.credentials.length > 0 && (
                    // A hairline above the list and between each pair of entries,
                    // as the frame rules them.
                    <dl className="border-brand-hairline flex flex-col gap-5 border-t pt-5 lg:gap-3.75 lg:pt-5">
                      {doctor.credentials.map((credential, index) => (
                        <div
                          key={credential.id}
                          className={cn(
                            "flex flex-col gap-2.5 lg:gap-2.5",
                            index > 0 &&
                              "border-brand-hairline border-t pt-5 lg:pt-3.75"
                          )}
                        >
                          <dt className="text-brand-ink text-sm/5 font-semibold lg:text-lg/6.25">
                            {credential.label}
                          </dt>
                          <dd className="text-brand-body text-sm/5 lg:text-base/5.5">
                            {credential.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </DoctorCard>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  )
}

/**
 * A photograph's address as anyone may fetch it, or nothing: media kept on
 * the Strapi server itself is served from an address a search engine cannot
 * reach, and that private address must not be published either.
 */
function publicMediaUrl(url: string | null | undefined) {
  return url?.startsWith("https://") ? url : undefined
}

/**
 * The team, described for search engines, on the page that lists all of them
 * with their training.
 */
function DoctorsStructuredData({ doctors }: { readonly doctors: Doctors }) {
  const baseUrl = getEnvVar("APP_PUBLIC_URL")
  const schema =
    baseUrl &&
    doctorsSchema(
      doctors.map((doctor) => ({
        name: doctor.name,
        specialty: doctor.specialty,
        photoUrl: publicMediaUrl(doctor.photo?.media?.url),
        credentials: doctor.credentials ?? [],
      })),
      baseUrl
    )

  if (!schema) {
    return null
  }

  return <JsonLd schema={schema} />
}

StrapiDoctors.displayName = "StrapiDoctors"

export default StrapiDoctors
