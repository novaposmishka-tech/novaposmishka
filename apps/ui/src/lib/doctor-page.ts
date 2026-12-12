import "server-only"

import { draftMode } from "next/headers"
import type { Locale } from "next-intl"
import { cache } from "react"

import { clinicPhones, contactHref } from "@/lib/contacts"
import { logError } from "@/lib/logging"
import { fetchNavbar, fetchPageDoctor } from "@/lib/strapi-api/content/server"

type PageBlocks =
  | null
  | undefined
  | {
      documentId?: null | string
      content?: null | (null | { __component?: string })[]
    }

/** Whether the page is a doctor's own: it carries their hero. */
export function isDoctorPage(page: PageBlocks) {
  return (
    page?.content?.some(
      (block) => block?.__component === "sections.doctor-hero"
    ) ?? false
  )
}

/** The page's doctor as read, or `failed` where they could not be read. */
const loadPageDoctor = cache(async (pageDocumentId: string) => {
  try {
    return { doctor: await fetchPageDoctor(pageDocumentId) }
  } catch (error) {
    logError(error, "The doctor of a page could not be read", {
      pageDocumentId,
    })

    return { failed: true } as const
  }
})

/**
 * The dentist whose page this is, read once for both of the page's blocks.
 * None where no doctor links to the page or the doctor cannot be read: that
 * costs the page its blocks, not the page itself.
 */
export const readPageDoctor = cache(async (pageDocumentId?: string | null) => {
  if (!pageDocumentId) {
    return null
  }

  const read = await loadPageDoctor(pageDocumentId)

  return "doctor" in read ? (read.doctor ?? null) : null
})

/**
 * Whether the page is a doctor's page no doctor has any more — the doctor
 * deleted, or given another page — which the site answers as not found
 * rather than show a page with nothing on it; it is back once a doctor is
 * given it. Not where the doctors cannot be read, which is the reading's
 * fault, nor in a preview, where an editor looks at a page still in the
 * making.
 */
export async function isLeftWithoutDoctor(page: PageBlocks) {
  if (!isDoctorPage(page) || !page?.documentId) {
    return false
  }

  if ((await draftMode()).isEnabled) {
    return false
  }

  const read = await loadPageDoctor(page.documentId)

  return "doctor" in read && read.doctor == null
}

/**
 * The clinic's first number as the header lists it, with its tel: link, for
 * the page's phone buttons. None where the navbar cannot be read.
 */
export const readClinicPhone = cache(async (locale?: Locale) => {
  if (!locale) {
    return null
  }

  try {
    const navbar = await fetchNavbar(locale)
    const text = clinicPhones(navbar?.data).find(Boolean)
    const href = text ? contactHref("phone", text) : undefined

    return text && href ? { text, href } : null
  } catch (error) {
    logError(error, "The navbar could not be read for a doctor's page")

    return null
  }
})
