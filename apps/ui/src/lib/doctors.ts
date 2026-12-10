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
