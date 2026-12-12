import type { Data } from "@repo/strapi-types"

type Doctor = Data.ContentType<"api::doctor.doctor">

/**
 * How a piece of work or a treatment stage is signed: the dentist's shorter
 * name with their small round portrait beside it, and under the name what
 * they practise ("Лікар-хірург"), so a reader knows whose field the work is.
 *
 * All are kept on the doctor once. The short form ("Сергій Шевчук"), the
 * round portrait and the specialty are optional; the full name and the team
 * photograph stand in for the first two, and a missing specialty is left out.
 */
export function doctorSignature(
  doctor:
    | (Pick<Doctor, "name" | "shortName" | "avatar" | "photo"> & {
        specialty?: string | null
      })
    | null
    | undefined
) {
  if (!doctor?.name) {
    return null
  }

  return {
    name: doctor.shortName?.trim() || doctor.name,
    specialty: doctor.specialty?.trim() || null,
    portrait: doctor.avatar ?? doctor.photo ?? null,
  }
}

/** A dentist as the «Лікарі» block reads them. */
export type TeamDoctor = Data.Component<"sections.doctors">["doctors"] extends
  | (infer D)[]
  | null
  | undefined
  ? D
  : never

type PageRef = null | { documentId: string }

/** A direction with its dentists, and its procedures with theirs. */
export type DoctorTeamEntry = {
  page?: PageRef
  doctors?: TeamDoctor[] | null
  subdirections?:
    | {
        page?: PageRef
        doctors?: TeamDoctor[] | null
      }[]
    | null
}

/**
 * The dentists linked to the direction or the procedure whose page this is;
 * a procedure with none of its own has its direction's. None on any other
 * page.
 */
export function pageDoctors(
  teams: readonly DoctorTeamEntry[],
  pageDocumentId: string | null | undefined
): TeamDoctor[] {
  if (!pageDocumentId) {
    return []
  }

  for (const direction of teams) {
    const own = direction.doctors ?? []

    if (direction.page?.documentId === pageDocumentId) {
      return own
    }

    const procedure = direction.subdirections?.find(
      (entry) => entry.page?.documentId === pageDocumentId
    )

    if (procedure) {
      return procedure.doctors?.length ? procedure.doctors : own
    }
  }

  return []
}

/**
 * Where a dentist's card leads: their page, once it is open to search
 * engines. A page still kept out of search (robots "noindex" in any
 * spelling, or "none") is waiting for the clinic's approval, so the card
 * stays a plain box and the page is reached by its address alone. The
 * editor opens it by setting the page's robots back to "all".
 */
export function doctorPageHref(doctor: {
  page?: null | {
    fullPath?: string | null
    seo?: null | { metaRobots?: string | null }
  }
}): string | null {
  const href = doctor.page?.fullPath
  const robots = doctor.page?.seo?.metaRobots?.trim().toLowerCase() ?? ""

  if (!href || robots.includes("noindex") || robots === "none") {
    return null
  }

  return href
}

type Image = Data.Component<"utilities.basic-image">
type PageLink = null | { documentId?: string; fullPath?: string | null }

type DoctorProcedure = {
  id?: number
  documentId: string
  name: string
  description?: string | null
  image?: Image | null
  page?: PageLink
}

/**
 * On a doctor's own page, the clinic's other dentists, in the order given;
 * none on any other page.
 */
export function otherDoctors(
  doctors: readonly TeamDoctor[],
  pageDocumentId: string | null | undefined
): TeamDoctor[] {
  const isDoctorPage =
    Boolean(pageDocumentId) &&
    doctors.some((doctor) => doctor.page?.documentId === pageDocumentId)

  return isDoctorPage
    ? doctors.filter((doctor) => doctor.page?.documentId !== pageDocumentId)
    : []
}

/** The dentist whose page this is, as the page's blocks read them. */
export type PageDoctor = Pick<
  Doctor,
  | "name"
  | "shortName"
  | "specialty"
  | "role"
  | "nameGenitive"
  | "lead"
  | "quote"
  | "about"
  | "photo"
  | "avatar"
  | "credentials"
  | "facts"
> & {
  documentId: string
  directions?:
    | {
        documentId: string
        name: string
        icon?: Image | null
        subdirections?: DoctorProcedure[] | null
      }[]
    | null
  subdirections?:
    | (DoctorProcedure & {
        direction?: null | { name: string; icon?: Image | null }
      })[]
    | null
}

/** A procedure card on a doctor's page. */
export type DoctorService = {
  key: string
  name: string
  description: string | null
  href: string
  image: Image | null
}

/**
 * The procedures a doctor's page lists, the most it shows: those linked to
 * the doctor, or, with none linked, their directions' — a few of each
 * direction in turn, so a doctor of two is not shown as working in one. A procedure
 * without a page is left out, as a card has to lead somewhere. Each card has
 * the procedure's picture, or its direction's icon without one.
 */
export function doctorServices(
  doctor: Pick<PageDoctor, "directions" | "subdirections">,
  max = 3
): DoctorService[] {
  const directions = doctor.directions ?? []
  const card = (
    procedure: DoctorProcedure,
    icon: Image | null | undefined
  ): DoctorService | null => {
    const href = procedure.page?.fullPath

    return href
      ? {
          key: procedure.documentId,
          name: procedure.name,
          description: procedure.description?.trim() || null,
          href,
          image: procedure.image?.media ? procedure.image : (icon ?? null),
        }
      : null
  }

  // Linked to procedures of their own, a doctor is shown with those alone —
  // none, while none of them has a page yet — never with their directions'.
  if ((doctor.subdirections?.length ?? 0) > 0) {
    return (doctor.subdirections ?? [])
      .flatMap((procedure) => {
        const entry = card(procedure, procedure.direction?.icon)

        return entry ? [entry] : []
      })
      .slice(0, max)
  }

  const lists = directions.map((direction) =>
    (direction.subdirections ?? []).flatMap((procedure) => {
      const entry = card(procedure, direction.icon)

      return entry ? [entry] : []
    })
  )
  const services: DoctorService[] = []
  const longest = Math.max(0, ...lists.map((list) => list.length))

  for (let index = 0; index < longest && services.length < max; index++) {
    for (const list of lists) {
      const entry = list[index]

      if (entry && services.length < max) {
        services.push(entry)
      }
    }
  }

  return services
}

/**
 * The doctor's name in the hero's two lines: the surname and first name,
 * then the patronymic. A name of fewer than three words stays on one line.
 */
export function nameLines(name: string): [string] | [string, string] {
  const words = name.trim().split(/\s+/u)

  return words.length < 3
    ? [words.join(" ")]
    : [words.slice(0, -1).join(" "), words.at(-1) ?? ""]
}
