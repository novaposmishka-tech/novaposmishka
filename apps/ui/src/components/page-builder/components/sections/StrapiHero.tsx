import "server-only"

import type { Data } from "@repo/strapi-types"
import { ArrowRight, Clock, PhoneIcon } from "lucide-react"
import { type Locale, useTranslations } from "next-intl"
import { use } from "react"

import { BackgroundVideo } from "@/components/elementary/BackgroundVideo"
import {
  Breadcrumbs,
  hasBreadcrumbTrail,
} from "@/components/elementary/Breadcrumbs"
import CkEditorRenderer from "@/components/elementary/ck-editor"
import { Container } from "@/components/elementary/Container"
import { PhotoHeroFrame } from "@/components/elementary/PhotoHeroFrame"
import { RatingStars } from "@/components/elementary/RatingBadge"
import { GoogleMark } from "@/components/icons/GoogleMark"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import StrapiLink from "@/components/page-builder/components/utilities/StrapiLink"
import { clinicHours, clinicPhones, contactHref } from "@/lib/contacts"
import { fetchFooter, fetchNavbar } from "@/lib/strapi-api/content/server"
import { formatStrapiMediaUrl } from "@/lib/strapi-helpers"
import { cn } from "@/lib/styles"
import type { PageBuilderComponentProps } from "@/types/general"

export function StrapiHero({
  component,
  breadcrumbs,
  pageParams,
}: PageBuilderComponentProps & { component: Data.Component<"sections.hero"> }) {
  const {
    title,
    description,
    links,
    tag,
    note,
    images,
    serviceTags,
    backgroundImage,
    backgroundImagePhone,
    backgroundFocusX,
    backgroundFocusY,
    backgroundVideo,
    figures,
    showContacts,
  } = component

  // The design has several hero treatments, so the layout follows the content:
  //  - a background image  → a rounded dark card with the copy over it
  //  - images              → a two-column split, copy left and collage right
  //  - neither             → the original centered layout, so hero content
  //                          authored before either field existed still renders
  //                          the way it was written.
  const hasBackground = Boolean(backgroundImage || backgroundVideo)
  const hasImages = !hasBackground && Boolean(images?.length)
  const isCentered = !hasBackground && !hasImages
  // Service pages use the photo hero with copy alone. Without a bottom row to
  // push away, stretching the card just leaves a tall empty half.
  const hasFigures = hasBackground && Boolean(figures?.length)
  const hasBottomRow =
    hasBackground && (Boolean(serviceTags?.length) || hasFigures)
  // The team page opens on the photograph alone. With nothing to give it
  // height, a phone would be left with a 160px strip where the frame draws 450.
  const isBarePhoto = hasBackground && !title && !description && !tag
  // The frame runs the trail under the header, inside the hero, and starts the
  // copy a measured distance below it — so whether it is there changes where
  // the hero's first line lands.
  // Whether the trail is drawn is asked of the data, not of the element: a
  // page that carries only itself renders nothing, and the hero has to know
  // that before it sets its own padding.
  const hasTrail = Boolean(pageParams) && hasBreadcrumbTrail(breadcrumbs)
  // A sub-service's hero is a place to act from: it carries the number
  // beside its button, as the homepage does, and the clinic's rating and
  // hours on glass at its foot.
  const withContacts = Boolean(showContacts)
  const phone = useHeroPhone({
    hasBackground,
    hasTrail,
    links,
    pageParams,
    withContacts,
  })

  return (
    <section>
      {/* The phone frame of a hero that is a photograph alone keeps its header
          light and draws the trail on white above the picture; only the
          desktop lays both over it. So on a phone the trail stands here, ahead
          of the frame, and the one inside is for the desktop. */}
      {hasTrail && pageParams && isBarePhoto && (
        <Container className="lg:hidden">
          <Breadcrumbs
            breadcrumbs={breadcrumbs}
            locale={pageParams.locale}
            withStructuredData={false}
          />
        </Container>
      )}

      <Wrapper
        hasBackground={hasBackground}
        hasBottomRow={hasBottomRow && !hasFigures}
        hasTrail={hasTrail}
        isBarePhoto={isBarePhoto}
        backdrop={
          hasBackground && (
            <Backdrop
              image={backgroundImage}
              phoneImage={backgroundImagePhone}
              video={backgroundVideo}
              focus={[backgroundFocusX ?? 50, backgroundFocusY ?? 50]}
              fade={isBarePhoto}
            />
          )
        }
      >
        {hasTrail && pageParams && (
          <Breadcrumbs
            breadcrumbs={breadcrumbs}
            locale={pageParams.locale}
            onPhoto={hasBackground}
            className={isBarePhoto ? "max-lg:hidden" : undefined}
          />
        )}

        <div
          className={layoutClass({
            hasBackground,
            hasFigures,
            hasImages,
            hasTrail,
          })}
        >
          <div
            className={copyClass({
              hasBackground,
              isCentered,
              entrance: withContacts,
            })}
          >
            <HeroTag tag={tag} hasBackground={hasBackground} />

            <CkEditorRenderer
              htmlContent={title}
              className={cn(
                hasBackground &&
                  cn(
                    // The frame sets what the page is about in the muted
                    // tone and the place — "в Житомирі" — in white beside it.
                    // What an editor marks as strong is the white half; a
                    // title that is strong throughout, as the home page's is,
                    // stays white throughout.
                    "[&_h1]:text-brand-on-dark! [&_h1_strong]:text-brand-inverted",
                    "[&_h1]:pl-7.5 [&_h1]:-indent-7.5 lg:[&_h1]:pl-17.5 lg:[&_h1]:-indent-17.5",
                    // The frame runs the stepped line past the column rather
                    // than folding it: on a phone it ends 14px off the edge of
                    // the screen, which the grid's own margin cannot give it.
                    "[&_h1]:-mr-4 lg:[&_h1]:mr-0",
                    // The frames' own leadings at their widths; between them
                    // the type is already 60px, and the phone's 43px leading
                    // stacked the lines through one another.
                    "[&_h1]:leading-[43px] md:[&_h1]:leading-[66px] lg:[&_h1]:leading-[79px]",
                    // Under 360 the stepped second line — "Ви усміхаєтесь."
                    // after its 30px indent — no longer fits at 36px and
                    // broke in two; a size down keeps the frame's two lines.
                    "max-[359px]:[&_h1]:text-[2rem]! max-[359px]:[&_h1]:leading-[38px]",
                    "[&_h1]:mb-2.5! lg:[&_h1]:mb-5!",
                    "[&_h1]:first-line:text-brand-on-dark"
                  )
              )}
            />

            {description && (
              <CkEditorRenderer
                htmlContent={description}
                className={cn(
                  isCentered && "mx-auto max-w-168.75",
                  hasBackground &&
                    // The frame holds the sentence under the heading to a 632
                    // column; the heading itself is allowed past it. On a phone
                    // it sets the sentence 14/20 on every page but the
                    // homepage, which is the one page with no trail above it.
                    cn(
                      "mb-10 lg:max-w-158 [&_p]:mb-0 [&_p]:text-inherit! lg:[&_p]:text-xl/7.5!",
                      hasTrail ? "[&_p]:text-sm/5!" : "[&_p]:text-lg/6.25!"
                    )
                )}
              />
            )}

            {links && (
              <div
                className={cn(
                  "flex w-full flex-col gap-2 lg:flex-row lg:items-center lg:gap-4",
                  // On a phone the button sits on the hero's floor, under the
                  // words and the air the frame leaves below them. It can,
                  // because the hero is never taller than the screen there —
                  // see the frame's height — so it no longer falls below the
                  // fold on a phone whose browser keeps a bar at the bottom,
                  // which is the "ховається" of the design review. A pill as
                  // wide as the screen read as a bar; held to 290 it reads as
                  // a button, and on a phone it stands centred under the
                  // words rather than against their left edge.
                  hasBackground &&
                    "max-lg:mt-auto max-lg:max-w-72.5 max-sm:mx-auto",
                  isCentered ? "mx-auto md:w-fit" : "lg:w-auto"
                )}
              >
                {links.map((link) => (
                  <StrapiLink
                    key={link.id}
                    component={link}
                    // The frame leaves 12px between the words and the arrow. It
                    // spends 6 of them on the icon's own 24px box, which sits
                    // around a 12x9 glyph; ours is a 20px box drawn nearly to
                    // its edges, so the button has to give back the difference.
                    className="h-10 w-full gap-2 rounded-[30px] px-5 text-sm font-semibold lg:h-12.5 lg:w-fit lg:px-7.5 lg:text-base"
                  >
                    {link.label}
                    {/* The arrow points on through the site. The one hero
                        button the frame draws without it is the reviews
                        page's, which leaves for Google — so a link that goes
                        off the site carries none. The booking buttons are
                        "external" too, but to an anchor on the page. */}
                    {!leavesSite(link) && (
                      <ArrowRight aria-hidden className="size-5" />
                    )}
                  </StrapiLink>
                ))}

                <HeroPhone phone={phone} />
              </div>
            )}

            {!hasBackground && (
              <ServiceTags
                serviceTags={serviceTags}
                isCentered={isCentered}
                onPhoto={false}
                className="pt-6"
              />
            )}

            <CkEditorRenderer htmlContent={note} className="pt-6" />
          </div>

          <HeroBadges
            show={withContacts}
            onPhoto={hasBackground}
            locale={pageParams?.locale}
          />

          {hasFigures ? (
            <FiguresRow figures={figures} />
          ) : (
            hasBottomRow && <BottomRow serviceTags={serviceTags} />
          )}

          {hasImages && (
            <div className="grid flex-1 grid-cols-2 gap-4">
              {images?.map((image, index) => (
                <StrapiBasicImage
                  key={image.id}
                  component={image}
                  // The collage alternates tall and short tiles, as in the design.
                  className={cn(
                    "w-full rounded-3xl object-cover",
                    index % 2 === 0 ? "aspect-3/4" : "mt-8 aspect-square"
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </Wrapper>
    </section>
  )
}

/**
 * The pill above the heading: a dot, then a line of type, on a hairline that
 * holds whatever is behind it.
 */
function HeroTag({
  tag,
  hasBackground,
}: {
  readonly tag: Data.Component<"sections.hero">["tag"]
  readonly hasBackground: boolean
}) {
  if (!tag) {
    return null
  }

  return (
    <div
      className={cn(
        "mb-5 flex h-7.25 items-center justify-center gap-2.5 rounded-full border px-2.5 shadow-sm backdrop-blur-md lg:mb-7.5 lg:h-9.5 lg:px-5",
        hasBackground
          ? "border-white/40 [&_p]:text-inherit!"
          : "border-brand-border bg-brand-surface/60"
      )}
    >
      {/* The design marks the line with a dot before the words. */}
      <span
        aria-hidden
        className={cn(
          "size-1.5 shrink-0 rounded-full lg:size-2.5",
          hasBackground ? "bg-brand-on-dark" : "bg-brand-accent"
        )}
      />
      <CkEditorRenderer
        htmlContent={tag}
        className="mb-0 [&_p]:text-xs! lg:[&_p]:text-base!"
      />
    </div>
  )
}

/**
 * The number the homepage's hero offers beside its button, for a visitor who
 * would rather call than fill in the form: the one the header lists first. The
 * navbar is asked for it with the same request the header makes, which Next
 * answers from its cache. The homepage carries it — a photo hero with a
 * button and no trail above it — and so does any hero an editor has asked to
 * show the clinic's contacts.
 */
function useHeroPhone({
  hasBackground,
  hasTrail,
  links,
  pageParams,
  withContacts,
}: {
  readonly hasBackground: boolean
  readonly hasTrail: boolean
  readonly links: Data.Component<"sections.hero">["links"]
  readonly pageParams: PageBuilderComponentProps["pageParams"]
  readonly withContacts: boolean
}) {
  if (!hasBackground || !links?.length || !pageParams) {
    return
  }

  // A page under the homepage carries the number only where it was asked to.
  if (hasTrail && !withContacts) {
    return
  }

  return clinicPhones(use(fetchNavbar(pageParams.locale))?.data).find(Boolean)
}

/**
 * The clinic's number on the photo hero, a tap away from a call. On a desktop
 * it stands beside the button; on a phone, where the button sits on the hero's
 * floor, it stands over it, centred like the button is.
 */
function HeroPhone({ phone }: { readonly phone?: string | null }) {
  const t = useTranslations("clinic")
  const href = phone ? contactHref("phone", phone) : undefined

  if (!phone || !href) {
    return null
  }

  return (
    <a
      href={href}
      aria-label={`${t("callUs")}: ${phone}`}
      data-analytics-location="hero"
      className="group/phone text-brand-inverted flex h-10 items-center justify-center gap-2.5 text-lg/6 font-semibold max-lg:order-first max-lg:mb-4 lg:ml-3.5 lg:h-12.5 lg:text-xl/7"
    >
      {/* The ring is the header's call button over a photograph: a hairline
          on glass, filling white on hover. */}
      <span className="group-hover/phone:text-brand-teal flex size-10 shrink-0 items-center justify-center rounded-full border border-white/40 backdrop-blur-md transition-colors group-hover/phone:border-white group-hover/phone:bg-white lg:size-12.5">
        <PhoneIcon aria-hidden className="size-5" />
      </span>
      {phone}
    </a>
  )
}

const GLASS_BADGE =
  "flex items-center gap-3.5 rounded-[20px] border border-white/25 bg-white/15 py-3.5 pr-5.5 pl-3.5 backdrop-blur-md"

/**
 * The clinic's Google rating and its hours, on two panes of glass at the
 * foot of the photograph, drifting a little out of step with one another.
 * Both are the footer's own — the score an editor keeps there and the
 * schedule as it is printed there — so neither is written a second time.
 * Only where there is room beside the copy: the phone frame and the narrow
 * desktop have none.
 */
async function HeroBadges({
  show,
  onPhoto,
  locale,
}: {
  readonly show: boolean
  /** The panes are glass, so they are drawn only over a photograph. */
  readonly onPhoto: boolean
  readonly locale?: Locale
}) {
  if (!show || !onPhoto || !locale) {
    return null
  }

  const footer = (await fetchFooter(locale))?.data
  // A score of nothing is no rating to show, whether it was left empty or
  // set to zero.
  const rating = footer?.rating?.score ? footer.rating : undefined
  const [hours, ...moreHours] = clinicHours(footer)

  if (!rating && !hours) {
    return null
  }

  return (
    // They arrive last, after the copy's lines have come in.
    <div className="pointer-events-none absolute right-3.75 bottom-14 hidden flex-col gap-3 motion-safe:animate-[rise_0.9s_var(--ease-out)_0.5s_backwards] md:right-15 xl:flex">
      {rating && (
        <div
          className={cn(
            GLASS_BADGE,
            "motion-safe:animate-[float-y_5s_ease-in-out_infinite]"
          )}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
            <GoogleMark className="size-6" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-[0.9375rem] font-semibold">
              {rating.label} {rating.score?.toFixed(1)}
            </span>
            {/* The footer's own stars, counted the way it counts them. */}
            <RatingStars
              score={rating.score ?? 0}
              className="gap-0.5"
              starClassName="size-3.5"
              emptyClassName="text-white/40"
            />
          </span>
        </div>
      )}

      {hours && (
        <div
          className={cn(
            GLASS_BADGE,
            "ml-10 motion-safe:animate-[float-y_5s_ease-in-out_1.2s_infinite]"
          )}
        >
          <span className="text-brand-light flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
            <Clock aria-hidden className="size-5" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-[0.9375rem] font-semibold">{hours}</span>
            {moreHours.length > 0 && (
              <span className="text-[0.8125rem] opacity-85">
                {moreHours.join(", ")}
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  )
}

/** True of a link to another site — an absolute URL, not a page or an anchor. */
const leavesSite = (link: Data.Component<"utilities.link">) =>
  link.type === "external" && /^https?:\/\//i.test(link.href ?? "")

/** How the hero stacks: the photo frame's measurements, or the older layouts. */
const layoutClass = ({
  hasBackground,
  hasFigures,
  hasImages,
  hasTrail,
}: {
  hasBackground: boolean
  hasFigures: boolean
  hasImages: boolean
  hasTrail: boolean
}) =>
  cn(
    "flex flex-1 flex-col gap-10",
    hasBackground
      ? cn(
          "gap-24.25 pb-15 lg:gap-17.5 lg:pb-7.5",
          // Where the trail is drawn it has already cleared the header and set
          // its own margin, so all that is left is the frame's gap under it —
          // 70, or 20 and 30 on a hero that has cards to fit in as well.
          hasTrail
            ? hasFigures
              ? "pt-5 lg:pt-7.5"
              : "pt-17.5"
            : "pt-25 lg:pt-[167px]",
          // The cards stand off the floor of the frame rather than on it: 92
          // on a phone, 95 on a desktop, where the pills sit 30 up.
          hasFigures && "pb-23 max-lg:gap-17.5 lg:pb-23.75"
        )
      : cn("py-8 lg:py-12", hasTrail && "pt-7.5! pb-0! lg:pt-2.5!"),
    hasImages && "lg:flex-row lg:items-center lg:gap-16"
  )

/**
 * The column holding the words. On the phone a photo hero is this column alone,
 * the full height of the frame, so it takes all of it and the button can sit on
 * the floor. The desktop frame stacks a second row underneath and measures
 * every gap itself, so it is left alone.
 */
const copyClass = ({
  hasBackground,
  isCentered,
  entrance,
}: {
  hasBackground: boolean
  isCentered: boolean
  /**
   * True where the design brings the copy in line by line as the page
   * opens: the heading, the sentence, then the buttons. It is the words
   * that move, over a photograph that is simply there, so the page's
   * largest paint does not wait on it.
   */
  entrance: boolean
}) =>
  cn(
    "flex flex-col",
    entrance && "cascade",
    hasBackground ? "gap-0 max-lg:flex-1" : "gap-4",
    isCentered
      ? "mx-auto items-center justify-center text-center md:w-2/4"
      : cn("items-start text-left", !hasBackground && "flex-1")
  )

/**
 * The clinic's numbers along the foot of a photo hero, on glass.
 *
 * The frame lays them out differently on each width: a single row of cards cut
 * to their own contents on a desktop, each figure beside its words; a 2+1 grid
 * on a phone, with the words under the figure. It holds the desktop labels to a
 * 230px column, which is what folds the longest of them onto a second line and
 * what keeps the three cards spanning the grid exactly.
 */
function FiguresRow({
  figures,
}: {
  readonly figures: Data.Component<"sections.hero">["figures"]
}) {
  if (!figures?.length) {
    return null
  }

  return (
    <ul className="mt-auto grid list-none grid-cols-2 gap-2.5 lg:flex lg:justify-between lg:gap-7.5">
      {figures.map((figure, index) => (
        <li
          key={figure.id}
          className={cn(
            "flex flex-col justify-center gap-2.5 overflow-hidden rounded-[20px] bg-white/20 px-5 py-4 backdrop-blur-md",
            "lg:h-34.25 lg:flex-row lg:items-center lg:gap-5 lg:rounded-[26px] lg:p-7.5",
            // The frame gives the last card the full width of the phone.
            index === figures.length - 1 && "max-lg:col-span-2"
          )}
        >
          <p className="text-brand-inverted shrink-0 text-[1.875rem]/[2.0625rem] font-semibold lg:text-[4.375rem]/[4.8125rem]">
            {figure.prefix}
            {figure.number}
            {figure.suffix}
          </p>
          <CkEditorRenderer
            htmlContent={figure.description}
            // The rich-text styles carry their own size and colour, so the
            // frame's have to be stated over them. The frame also sets each of
            // these labels on a single line and cuts the card to it, so on a
            // phone the label is held to one rather than folded.
            className="mb-0 lg:max-w-57.5 [&_p]:mb-0! [&_p]:text-base/5.5! [&_p]:text-inherit! max-lg:[&_p]:whitespace-nowrap lg:[&_p]:text-xl/7.5!"
          />
        </li>
      ))}
    </ul>
  )
}

/**
 * The row that closes a photo hero: the specialties, ranged right against the
 * grid. It keeps the 200px the frame gives the row, which the clinic snapshot
 * used to set before that card was dropped. The phone frame carries no pills at
 * all, so on a phone the row is not there to hold a gap open.
 */
function BottomRow({
  serviceTags,
}: {
  readonly serviceTags: Data.Component<"sections.hero">["serviceTags"]
}) {
  return (
    <div className="hidden lg:flex lg:min-h-50 lg:items-center lg:justify-end">
      <ServiceTags
        serviceTags={serviceTags}
        isCentered={false}
        className="lg:max-w-156"
      />
    </div>
  )
}

/**
 * What lies behind the copy on a photo hero: the photograph, or the clip where
 * an editor uploaded one, and the wash that keeps the words legible whatever
 * picture they chose. Black at 40%, as in the design.
 *
 * Under a clip the photograph is its still: the editor uploads the clip's own
 * first frame, and it stands in until the clip plays and for anyone it never
 * reaches. The clip carries no poster of its own — the browser swapped the
 * photograph for the poster and the poster for the clip, three pictures in the
 * first second, each in its own crop. One picture, then the clip that starts
 * from it, and nothing shifts. Black under both, for the moment before either.
 */
function Backdrop({
  image,
  phoneImage,
  video,
  focus,
  fade,
}: {
  readonly image: Data.Component<"sections.hero">["backgroundImage"]
  /**
   * An upright photograph for the phone frame, which is taller than it is
   * wide below the desktop breakpoint, so a wide photograph shows a third of
   * itself there. Where an editor uploaded one, the phone shows it instead
   * of the wide one; where they did not, the wide one is cropped around its
   * focus as before.
   */
  readonly phoneImage: Data.Component<"sections.hero">["backgroundImagePhone"]
  readonly video: Data.Component<"sections.hero">["backgroundVideo"]
  /**
   * The point of the wide photograph to hold on screen, as percentages
   * across and down, where the frame cannot show all of it — from 1024 to
   * 1279 the desktop frame is nearly square, and on a phone with no upright
   * photograph of its own it is taller than it is wide. The editor sets this
   * on the hero, and the picture is cropped around it instead of its middle.
   */
  readonly focus: readonly [number, number]
  /** True where the picture is the subject and carries no copy of its own. */
  readonly fade?: boolean
}) {
  const objectPosition = `${focus[0]}% ${focus[1]}%`

  return (
    // One positioned layer for the whole backdrop, the frame's size, with the
    // wash and the clip stacked inside it in source order. It stands ahead of
    // the copy's container in the frame and the container is raised above it
    // — not the backdrop sunk below with a negative z-index. iOS Safari draws
    // a playing clip in a layer of its own, and with the copy left as plain
    // flow content it painted that layer over the words until the first
    // scroll redrew the page; copy in a positioned layer of its own, ordered
    // above the clip, is what it respects.
    <div className={cn("absolute inset-0", video && "bg-black")}>
      {/* Where there are two photographs, each frame hides the other's. Both
          load lazily, and a lazy image with no box never crosses the
          viewport, so the hidden one is not fetched: a phone pays for its
          own photograph alone. */}
      {image && (
        <StrapiBasicImage
          component={image}
          fill
          sizes="100vw"
          className={cn("object-cover", phoneImage && "max-lg:hidden")}
          style={{ objectPosition }}
        />
      )}
      {phoneImage && (
        <StrapiBasicImage
          component={phoneImage}
          fill
          sizes="100vw"
          className="object-cover lg:hidden"
        />
      )}
      {video && (
        <BackgroundVideo
          src={formatStrapiMediaUrl(video.url)}
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition }}
        />
      )}
      <div
        className={cn(
          "absolute inset-0",
          // Flat where words sit on the photograph, and a top-down fade where
          // the photograph is the subject — the frame draws both.
          fade
            ? "bg-[linear-gradient(to_bottom,rgba(0,0,0,0.4),transparent)]"
            : "bg-black/40"
        )}
      />
    </div>
  )
}

/**
 * A photo hero runs edge to edge, as the design draws it — the copy still sits
 * on the 1320 grid, so the container moves inside, and the backdrop lies
 * directly in the frame behind it. Every other hero is the container itself.
 */
function Wrapper({
  hasBackground,
  hasBottomRow,
  hasTrail,
  isBarePhoto,
  backdrop,
  children,
}: {
  readonly hasBackground: boolean
  readonly hasBottomRow: boolean
  readonly hasTrail: boolean
  readonly isBarePhoto: boolean
  /** What lies behind the copy on a photo hero; see `Backdrop`. */
  readonly backdrop?: React.ReactNode
  readonly children: React.ReactNode
}) {
  if (!hasBackground) {
    return <Container className="flex flex-col">{children}</Container>
  }

  return (
    <PhotoHeroFrame headerOverFromLg={isBarePhoto}>
      {backdrop}

      {/* The frame's own height, and — where a trail is drawn under it — the
          room the header takes out of that, since the header floats over the
          photograph rather than standing above it. Not on the phone frame of a
          bare photograph, which starts under the header instead. */}
      <Container
        className={cn(
          // Raised above the backdrop as its own layer; see `Backdrop`.
          "relative z-10 flex flex-col lg:min-h-217.5",
          hasTrail && (isBarePhoto ? "lg:pt-26.5" : "pt-15 lg:pt-26.5"),
          // Every subpage's photo hero is the same height on a phone, whether
          // or not its copy fills it — the frame's 746, and the homepage's
          // 800 — but never more than the screen shows at once, since the
          // button stands on the hero's floor and has to be seen there.
          // --screen-h is the screen as the reader arrives, held still while
          // they scroll (see the root layout); `svh` stands in until it is set.
          hasTrail &&
            !isBarePhoto &&
            "max-lg:min-h-[min(46.625rem,var(--screen-h,100svh))]",
          hasBottomRow &&
            "min-h-[min(50rem,var(--screen-h,100svh))] lg:min-h-200",
          isBarePhoto && "max-lg:min-h-112.5"
        )}
      >
        {children}
      </Container>
    </PhotoHeroFrame>
  )
}

/**
 * The clinic's specialties, as pills. On a photo they are translucent white,
 * as in the design; on the light layouts they take the surface tokens.
 */
function ServiceTags({
  serviceTags,
  isCentered,
  onPhoto = true,
  className,
}: {
  readonly serviceTags: Data.Component<"sections.hero">["serviceTags"]
  readonly isCentered: boolean
  readonly onPhoto?: boolean
  readonly className?: string
}) {
  if (!serviceTags || serviceTags.length === 0) {
    return null
  }

  return (
    <ul
      className={cn(
        "flex list-none flex-wrap gap-5",
        isCentered && "justify-center",
        className
      )}
    >
      {serviceTags.map((serviceTag) => (
        <li
          key={serviceTag.id}
          className={cn(
            "flex h-11.25 items-center rounded-full px-5 text-base backdrop-blur-sm",
            onPhoto
              ? "bg-white/20"
              : "bg-brand-surface border-brand-border border text-sm"
          )}
        >
          {serviceTag.text}
        </li>
      ))}
    </ul>
  )
}

StrapiHero.displayName = "StrapiHero"

export default StrapiHero
