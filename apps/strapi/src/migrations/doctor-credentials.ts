import type { Core } from "@strapi/strapi"

import { withMigrationLock } from "./lock"
import { logError, logger } from "../utils/logging"

/**
 * Takes back what the doctors were seeded with but never had.
 *
 * The baseline gave every doctor a «Післядипломна освіта» row, copied from
 * the two who have one (Шевчук and Замятін); the clinic's old site, as the
 * web archive kept it in July 2025, shows it for those two only. And it
 * dropped «пародонтолог» from Бучинська's specialty.
 *
 * A row is only taken out while it still reads as seeded, and the specialty
 * only changed while it is the seeded one: whatever an editor has written
 * since stands. Written through the document service, so the pages that name
 * the doctors are revalidated as on any edit. A no-op once done.
 */

const DOCTOR = "api::doctor.doctor"
const DONE = { type: "strapi", name: "migrations", key: "doctor-credentials" }
const LOCK = "migrations:doctor-credentials"

const POSTGRADUATE = "Післядипломна освіта:"
const ORTHODONTICS = "НМУ ім. О.О. Богомольця – спеціалізація «Ортодонтія»"
const SURGERY =
  "НМАПО ім. П.Л. Шупика спеціалізація з хірургічної стоматології і ЩЛХ"

/** Each doctor's seeded row that is not theirs. */
const NOT_THEIRS: Record<string, string> = {
  "Єгоренкова Тетяна Вікторівна": ORTHODONTICS,
  "Каменчук Михайло Віталійович": ORTHODONTICS,
  "Бучинська Дарина Олександрівна": SURGERY,
  "Гончарук Артур Анатолійович": SURGERY,
  "Острогляд Євгеній Сергійович": SURGERY,
}

const SPECIALTIES: Record<string, { from: string; to: string }> = {
  "Бучинська Дарина Олександрівна": {
    from: "Стоматолог-терапевт",
    to: "Стоматолог-терапевт, пародонтолог",
  },
}

type Credential = { id?: number; label?: string | null; value?: string | null }
type Doctor = {
  documentId: string
  name: string
  specialty?: string | null
  credentials?: Credential[] | null
}

/** Whether it went through: false where it failed, which it has logged. */
export async function fixDoctorCredentials(strapi: Core.Strapi) {
  try {
    await withMigrationLock(strapi, LOCK, () => fix(strapi))

    return true
  } catch (error) {
    logError(error, "The doctors' credentials could not be fixed")

    return false
  }
}

async function fix(strapi: Core.Strapi) {
  if (await strapi.store.get(DONE)) {
    return
  }

  const doctors = (await strapi.documents(DOCTOR).findMany({
    fields: ["name", "specialty"],
    populate: { credentials: true },
  })) as unknown as Doctor[]

  for (const doctor of doctors) {
    const wrong = NOT_THEIRS[doctor.name]
    const specialty = SPECIALTIES[doctor.name]
    const credentials = doctor.credentials ?? []
    const kept = credentials.filter(
      (row) => !(wrong && row.label === POSTGRADUATE && row.value === wrong)
    )
    const respecialised = specialty && doctor.specialty === specialty.from

    if (kept.length === credentials.length && !respecialised) {
      continue
    }

    await strapi.documents(DOCTOR).update({
      documentId: doctor.documentId,
      data: {
        credentials: kept.map(({ label, value }) => ({ label, value })),
        ...(respecialised && { specialty: specialty.to }),
      },
    } as never)

    logger.info("A doctor's credentials fixed", { doctor: doctor.name })
  }

  await strapi.store.set({ ...DONE, value: true })
}
