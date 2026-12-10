/**
 * The «Лікарі» block the direction and procedure pages carry.
 *
 * It names no dentist. Which ones work in a direction, or do a procedure, is
 * said on the Direction and Subdirection entries, linked once by the
 * migration src/migrations/doctor-links.ts; a block with none picked shows
 * the ones linked to its page.
 */

import { BUTTON, pageLink } from "./shared.mjs"

/** The block under the given heading, with the way through to the team. */
export const doctorsBlock = (title) => ({
  __component: "sections.doctors",
  title,
  display: "row",
  link: pageLink("Усі лікарі", "likari", BUTTON),
})

export const DIRECTION_DOCTORS = "Лікарі напрямку"
export const PROCEDURE_DOCTORS = "Лікарі, які виконують цю процедуру"
