/**
 * What a phone number may look like in the lead form, checked the same way in
 * the browser and on the server.
 *
 * People write a number every way there is — "093 762 05 00",
 * "+38 (093) 762-05-00", "0937620500" — and the clinic calls it back by hand,
 * so the shape is left alone: digits, a "+" in front only, and the brackets,
 * dashes and spaces between them. What is checked is the count of digits:
 * from 9, a Ukrainian number typed without its leading 0, to 15, the most any
 * number in the world has. And no longer than the 30 characters the lead
 * route takes, so the form never passes what the server would refuse.
 */
const PHONE_SHAPE = /^\+?[\d\s()-]+$/

export const PHONE_DIGITS = { min: 9, max: 15 } as const

const PHONE_MAX_LENGTH = 30

export function isPhoneNumber(value: string) {
  const trimmed = value.trim()

  if (trimmed.length > PHONE_MAX_LENGTH || !PHONE_SHAPE.test(trimmed)) {
    return false
  }

  const digits = trimmed.replaceAll(/\D/g, "").length

  return digits >= PHONE_DIGITS.min && digits <= PHONE_DIGITS.max
}

/**
 * Drops, as it is typed or pasted, anything a phone number cannot hold — a
 * letter, a dot, a slash — so the field never shows what it would refuse.
 */
export function keepPhoneCharacters(value: string) {
  return value.replaceAll(/[^\d\s()+-]/g, "")
}
