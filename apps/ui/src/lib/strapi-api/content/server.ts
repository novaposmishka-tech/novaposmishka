import "server-only"

import { strapiCacheTag } from "@repo/shared-data"
import type { UID } from "@repo/strapi-types"
import { draftMode } from "next/headers"
import type { Locale } from "next-intl"

import type { DirectionEntry } from "@/lib/directions"
import type { DoctorTeamEntry, PageDoctor, TeamDoctor } from "@/lib/doctors"
import { logNonBlockingError } from "@/lib/logging"
import type { PriceCategoryEntry } from "@/lib/prices"
import { PublicStrapiClient } from "@/lib/strapi-api"
import type { CaseItem } from "@/lib/works"
import type { CustomFetchOptions } from "@/types/general"

/**
 * How long Strapi content is trusted before Next fetches it again: a day.
 *
 * The site does not need a timer to pick up edits — Strapi tells it the
 * moment something is published, through the strapi-revalidate route, and
 * that clears every fetch carrying the type's tag. The timer is only a
 * backstop in case a signal is lost. It used to be one to ten minutes, and on
 * Vercel every expiry a crawler ran into rebuilt the page and wrote it to the
 * cache again: some 20,000 cache writes a day for a site that changes a few
 * times a month, which is what took the Hobby plan over its limits.
 *
 * The page route's `revalidate` repeats this number as a literal and has to
 * be changed with it.
 */
const CMS_CACHE_SECONDS = 86_400

/**
 * Redirects are trusted for an hour, not a day. A publish clears them at once,
 * but a signal can be lost or miss a write, and a wrong redirect sends
 * visitors to the wrong page until the list is read again.
 */
const REDIRECTS_CACHE_SECONDS = 3600

const PAGE_TAG = strapiCacheTag("api::page.page")
const REDIRECT_TAG = strapiCacheTag("api::redirect.redirect")

/**
 * The cache policy every public Strapi read shares: the day-long backstop
 * unless the caller asks for something else, and the tags a publish clears,
 * added to any the caller brought. A caller's own `cache` setting is left to
 * the base client, which drops `revalidate` beside it.
 */
function cmsCache(
  requestInit: RequestInit | undefined,
  tags: string[]
): RequestInit {
  return {
    ...requestInit,
    next: {
      ...requestInit?.next,
      revalidate: requestInit?.next?.revalidate ?? CMS_CACHE_SECONDS,
      tags: [...new Set([...(requestInit?.next?.tags ?? []), ...tags])],
    },
  }
}

/**
 * A read that skips the cache whatever the caller passed: draft content, which
 * no publish signal will ever clear.
 */
function uncached(requestInit: RequestInit | undefined): RequestInit {
  const { next: _next, ...rest } = requestInit ?? {}

  return { ...rest, cache: "no-store" }
}

/**
 * Logs a failed Strapi read and throws it on. Returning nothing instead would
 * let Next cache the empty render — a page turned 404, or one without its menu
 * and footer — for the whole day-long window. A thrown error is not cached:
 * visitors keep getting the last good copy until a rebuild succeeds.
 *
 * Content that is simply missing is not an error here: Strapi answers with no
 * data, and the page's 404 is real.
 */
function rethrow(message: string, e: unknown): never {
  logNonBlockingError({
    message,
    error: {
      error: e instanceof Error ? e.message : String(e),
      stack: e instanceof Error ? e.stack : undefined,
    },
  })

  throw e instanceof Error ? e : new Error(String(e))
}

// ------ Page fetching functions
export async function fetchPage(
  fullPath: string,
  locale: Locale,
  requestInit?: RequestInit,
  options?: CustomFetchOptions
) {
  const dm = await draftMode()

  try {
    return await PublicStrapiClient.fetchOneByFullPath(
      "api::page.page",
      fullPath,
      {
        locale,
        status: dm.isEnabled ? "draft" : "published",
        populate: { seo: "smart", content: "smart" },
      },
      // A draft is never cached: saving one sends no signal, so a cached
      // draft would leave the editor's preview a day behind their edits.
      dm.isEnabled ? uncached(requestInit) : cmsCache(requestInit, [PAGE_TAG]),
      options
    )
  } catch (e: unknown) {
    rethrow(`Error fetching page '${fullPath}' for locale '${locale}'`, e)
  }
}

export async function fetchAllPages(
  uid: Extract<UID.ContentType, "api::page.page"> = "api::page.page",
  locale?: Locale,
  params?: Record<string, unknown>,
  requestInit?: RequestInit
) {
  try {
    return await fetchAllPagesOrThrow(uid, locale, params, requestInit)
  } catch (e: unknown) {
    logNonBlockingError({
      message: `Error fetching all pages for locale '${locale}'`,
      error: {
        error: e instanceof Error ? e.message : String(e),
        stack: e instanceof Error ? e.stack : undefined,
      },
    })

    return { data: [] }
  }
}

/**
 * fetchAllPages for a caller that has to tell a failed request from a site
 * with no pages, and so gets the error rather than an empty list.
 */
export async function fetchAllPagesOrThrow(
  uid: Extract<UID.ContentType, "api::page.page"> = "api::page.page",
  locale?: Locale,
  params?: Record<string, unknown>,
  requestInit?: RequestInit
) {
  return PublicStrapiClient.fetchAll(
    uid,
    {
      locale,
      fields: ["fullPath", "locale", "updatedAt", "createdAt", "slug"],
      populate: {},
      status: "published",
      ...params,
    },
    cmsCache(requestInit, [PAGE_TAG])
  )
}

// ------ SEO fetching functions

export async function fetchSeo(
  // eslint-disable-next-line @typescript-eslint/default-param-last
  uid: Extract<UID.ContentType, "api::page.page"> = "api::page.page",
  fullPath: string | null,
  locale: Locale
) {
  try {
    return await PublicStrapiClient.fetchOneByFullPath(
      uid,
      fullPath,
      {
        locale,
        populate: {
          seo: "smart",
          localizations: true,
        },
      },
      cmsCache(undefined, [PAGE_TAG])
    )
  } catch (e: unknown) {
    rethrow(
      `Error fetching SEO for '${uid}' with fullPath '${fullPath}' for locale '${locale}'`,
      e
    )
  }
}

// ------ Navbar fetching functions

export async function fetchNavbar(locale: Locale) {
  try {
    return await PublicStrapiClient.fetchOne(
      "api::navbar.navbar",
      undefined,
      {
        locale,
        populate: {
          logoImage: "smart",
          primaryButtons: "smart",
          navbarItems: "smart",
          phones: "smart",
          bookingForm: "smart",
          menuButton: "smart",
        },
      },
      // The menu links to pages by their path, so a page that is renamed or
      // moved has to clear it too.
      cmsCache(undefined, [strapiCacheTag("api::navbar.navbar"), PAGE_TAG])
    )
  } catch (e: unknown) {
    rethrow(`Error fetching navbar for locale '${locale}'`, e)
  }
}

// ------ Footer fetching functions

export async function fetchFooter(locale: Locale) {
  try {
    return await PublicStrapiClient.fetchOne(
      "api::footer.footer",
      undefined,
      {
        locale,
        populate: {
          sections: "smart",
          logoImage: "smart",
          links: "smart",
          leadForm: "smart",
          contacts: "smart",
          rating: "smart",
          socials: "smart",
        },
      },
      // Its links point at pages too, so it goes stale with them.
      cmsCache(undefined, [strapiCacheTag("api::footer.footer"), PAGE_TAG])
    )
  } catch (e: unknown) {
    rethrow(`Error fetching footer for locale '${locale}'`, e)
  }
}

// ------ Works fetching functions

const IMAGE = { populate: { media: true } }

/**
 * Every piece of work, in the order the editors set, with what a card shows
 * and where the work is filed. Read under the pages' tag: a work is only ever
 * shown on a page, and Strapi sends that tag when one changes.
 */
export async function fetchWorks() {
  try {
    const response = await PublicStrapiClient.fetchAll(
      "api::work.work",
      {
        fields: ["caption", "order"],
        sort: ["order:asc", "id:asc"],
        populate: {
          before: IMAGE,
          after: IMAGE,
          doctor: {
            fields: ["name", "shortName", "specialty"],
            populate: { photo: IMAGE, avatar: IMAGE },
          },
          direction: { fields: ["name"] },
          subdirection: { fields: ["name"] },
        },
      } as never,
      cmsCache(undefined, [PAGE_TAG])
    )

    return response.data as unknown as CaseItem[]
  } catch (e: unknown) {
    rethrow("Error fetching works", e)
  }
}

/**
 * The directions and their procedures in order, each with its words, its
 * pictures and the page it leads to: what the service cards show, and what a
 * results block needs to tell which works belong where it stands.
 */
export async function fetchDirections() {
  try {
    const response = await PublicStrapiClient.fetchAll(
      "api::direction.direction",
      {
        fields: ["name", "summary", "description", "order"],
        sort: ["order:asc", "name:asc"],
        populate: {
          icon: IMAGE,
          illustration: IMAGE,
          page: { fields: ["fullPath"] },
          subdirections: {
            fields: ["name", "description", "order"],
            sort: ["order:asc", "name:asc"],
            populate: { image: IMAGE, page: { fields: ["fullPath"] } },
          },
        },
      } as never,
      cmsCache(undefined, [PAGE_TAG])
    )

    return response.data as unknown as DirectionEntry[]
  } catch (e: unknown) {
    rethrow("Error fetching directions", e)
  }
}

/** A dentist as the «Лікарі» block shows them. */
const TEAM_DOCTOR = {
  fields: ["name", "specialty"],
  // The training too: an editor may set the block to the team's layout,
  // which lists it and describes it to search engines. And the page the
  // card links to, with its robots: only a page open to search is linked.
  populate: {
    photo: IMAGE,
    credentials: true,
    page: {
      fields: ["fullPath"],
      populate: { seo: { fields: ["metaRobots"] } },
    },
  },
}

/**
 * Every direction's dentists and its procedures' — whom the «Лікарі» block
 * on their pages shows. Read under the pages' tag: Strapi sends it when a
 * doctor, a direction or a procedure changes.
 */
export async function fetchDoctorTeams() {
  try {
    const response = await PublicStrapiClient.fetchAll(
      "api::direction.direction",
      {
        fields: ["name"],
        populate: {
          page: { fields: ["fullPath"] },
          doctors: TEAM_DOCTOR,
          subdirections: {
            fields: ["name"],
            populate: { page: { fields: ["fullPath"] }, doctors: TEAM_DOCTOR },
          },
        },
      } as never,
      cmsCache(undefined, [PAGE_TAG])
    )

    return response.data as unknown as DoctorTeamEntry[]
  } catch (e: unknown) {
    rethrow("Error fetching the doctors' directions", e)
  }
}

/**
 * Every dentist, in the order they were added, as the «Лікарі» block shows
 * them: what a doctor's page lists as the clinic's other doctors, and what
 * tells the works block whose page it stands on. Read under the pages' tag.
 */
export async function fetchDoctors() {
  try {
    const response = await PublicStrapiClient.fetchAll(
      "api::doctor.doctor",
      { ...TEAM_DOCTOR, sort: ["id:asc"] } as never,
      cmsCache(undefined, [PAGE_TAG])
    )

    return response.data as unknown as TeamDoctor[]
  } catch (e: unknown) {
    rethrow("Error fetching the doctors", e)
  }
}

/** A procedure as a doctor's page lists it: a card linking to its page. */
const DOCTOR_SERVICE = {
  fields: ["name", "description", "order"],
  populate: { image: IMAGE, page: { fields: ["fullPath"] } },
}

/**
 * The dentist whose page this is, with all their page shows: their words,
 * photographs and training, and the directions and procedures they work in.
 * Null where no doctor links to the page. Read under the pages' tag, which
 * Strapi sends when a doctor changes.
 */
export async function fetchPageDoctor(pageDocumentId: string) {
  try {
    const response = await PublicStrapiClient.fetchAll(
      "api::doctor.doctor",
      {
        filters: { page: { documentId: { $eq: pageDocumentId } } },
        fields: [
          "name",
          "shortName",
          "specialty",
          "role",
          "nameGenitive",
          "lead",
          "quote",
          "about",
        ],
        populate: {
          photo: IMAGE,
          avatar: IMAGE,
          credentials: true,
          facts: true,
          directions: {
            fields: ["name", "order"],
            sort: ["order:asc", "name:asc"],
            populate: {
              icon: IMAGE,
              subdirections: {
                ...DOCTOR_SERVICE,
                sort: ["order:asc", "name:asc"],
              },
            },
          },
          subdirections: {
            ...DOCTOR_SERVICE,
            sort: ["order:asc", "name:asc"],
            populate: {
              ...DOCTOR_SERVICE.populate,
              direction: { fields: ["name"], populate: { icon: IMAGE } },
            },
          },
        },
      } as never,
      cmsCache(undefined, [PAGE_TAG])
    )

    return (response.data[0] ?? null) as unknown as PageDoctor | null
  } catch (e: unknown) {
    rethrow("Error fetching the page's doctor", e)
  }
}

/**
 * The whole price list: every category with its lines, the direction it
 * belongs to and the procedure page its heading links to. Read under the
 * pages' tag, as the prices are only ever shown on pages.
 */
export async function fetchPriceCatalog() {
  try {
    const response = await PublicStrapiClient.fetchAll(
      "api::price-category.price-category",
      {
        fields: ["name", "linkLabel", "order"],
        sort: ["order:asc", "id:asc"],
        populate: {
          direction: {
            fields: ["name", "description", "pricesTitle", "order"],
            populate: { icon: IMAGE, page: { fields: ["fullPath"] } },
          },
          subdirection: {
            fields: ["name"],
            populate: { page: { fields: ["fullPath"] } },
          },
          prices: {
            fields: ["name", "amount", "amountTo", "order"],
            sort: ["order:asc", "id:asc"],
          },
        },
      } as never,
      cmsCache(undefined, [PAGE_TAG])
    )

    return response.data as unknown as PriceCategoryEntry[]
  } catch (e: unknown) {
    rethrow("Error fetching the price list", e)
  }
}

// ------ Redirect fetching functions

export async function fetchRedirects() {
  try {
    // fetchAll paginates through every page — a redirect list capped at one
    // page would silently drop redirects beyond the page size (easy to hit
    // after a site migration).
    const response = await PublicStrapiClient.fetchAll(
      "api::redirect.redirect",
      {
        status: "published",
      },
      // Works when called from a route; the proxy, which has no Data Cache,
      // reads this list through the redirects route.
      cmsCache({ next: { revalidate: REDIRECTS_CACHE_SECONDS } }, [
        REDIRECT_TAG,
      ])
    )

    return response.data
  } catch (e: unknown) {
    logNonBlockingError({
      message: "Error fetching redirects",
      error: {
        error: e instanceof Error ? e.message : String(e),
        stack: e instanceof Error ? e.stack : undefined,
      },
    })

    // Rethrow instead of returning [] — the redirect cache must distinguish
    // "no redirects exist" from "Strapi unreachable". An empty list here would
    // be cached and wipe the last known good redirects for a full TTL.
    throw e instanceof Error ? e : new Error(String(e))
  }
}
