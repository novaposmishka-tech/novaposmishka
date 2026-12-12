import type { Core } from "@strapi/strapi"
import { errors } from "@strapi/utils"

import { hasAdvisoryLocks } from "../migrations/lock"

const DOCTOR = "api::doctor.doctor"
const PAGE = "api::page.page"
const LOCK = "doctor-page"
const GUARDED = new Set(["clone", "create", "update"])

/** A page as a relation value names it: by documentId or by row id. */
export type PageKey = { documentId: string } | { id: number }

/** One entry of a relation value, as a page key, or null for none. */
function keyOf(entry: unknown): null | PageKey {
  if (typeof entry === "string" && entry !== "") {
    return /^\d+$/.test(entry) ? { id: Number(entry) } : { documentId: entry }
  }

  if (typeof entry === "number") {
    return { id: entry }
  }

  if (entry && typeof entry === "object") {
    const { documentId, id } = entry as Record<string, unknown>

    if (typeof documentId === "string" && documentId !== "") {
      return { documentId }
    }

    const row = Number(id)

    if ((typeof id === "number" || typeof id === "string") && row > 0) {
      return { id: row }
    }
  }

  return null
}

/** The last entry of a list, or the value itself, as a page key. */
function lastKey(value: unknown): null | PageKey {
  return keyOf(Array.isArray(value) ? [...value].pop() : value)
}

/**
 * The page a doctor's relation value leaves them with, in any of the shapes
 * the document service and the REST API take: a documentId or a row id, an
 * object with either, a list, or `{ set }` / `{ connect }` with one. A
 * one-to-one keeps the last it is given, and `set` is applied over
 * `connect`. Null where the value picks no page — none given, or only a
 * `disconnect`.
 */
export function pickedPage(value: unknown): null | PageKey {
  if (value == null) {
    return null
  }

  if (Array.isArray(value)) {
    return lastKey(value)
  }

  if (typeof value === "object") {
    const entry = value as Record<string, unknown>
    const direct = keyOf(entry)

    if (direct) {
      return direct
    }

    if ("set" in entry) {
      return lastKey(entry.set)
    }

    return "connect" in entry ? lastKey(entry.connect) : null
  }

  return keyOf(value)
}

/** The page's documentId, looked up where the value named its row. */
async function documentIdOf(strapi: Core.Strapi, key: PageKey) {
  if ("documentId" in key) {
    return key.documentId
  }

  const row = (await strapi.db.query(PAGE).findOne({
    where: { id: key.id },
    select: ["documentId"],
  })) as null | { documentId?: string }

  return row?.documentId ?? null
}

type Params = { documentId?: string; data?: Record<string, unknown> }

/**
 * Runs the check and the save in one transaction that holds the lock: on one
 * connection, as the save joins the transaction, rather than one for the
 * lock and another for the save. Other databases (SQLite in tests) have one
 * writer anyway.
 */
function underLock<T>(strapi: Core.Strapi, run: () => Promise<T>) {
  if (!hasAdvisoryLocks(strapi)) {
    return run()
  }

  return strapi.db.transaction(async ({ trx }) => {
    await trx.raw("select pg_advisory_xact_lock(hashtext(?))", [LOCK])

    return run()
  })
}

/**
 * Keeps a page to one doctor. The doctor's page is a one-way link, which
 * the database lets two doctors share; a doctor's page would then show
 * whichever comes first, and leave both out of its other doctors. A doctor
 * saved with a page another doctor already has is refused, naming them. A
 * copy of a doctor is made without their page, which stays theirs: the copy
 * is given one of its own, if any, by an editor.
 *
 * The check and the write hold one lock, so two saves at once — two editors,
 * or an editor and the start-up migration — cannot both pass it.
 *
 * A doctor's page no doctor has any more is not unpublished here: the site
 * answers it as not found (StrapiPageView), and it is back the moment a
 * doctor is given it again.
 */
export const registerDoctorPageMiddleware = ({
  strapi,
}: {
  strapi: Core.Strapi
}) => {
  strapi.documents.use(async (context, next) => {
    if (context.uid !== DOCTOR || !GUARDED.has(context.action)) {
      return next()
    }

    const params = context.params as Params

    if (context.action === "clone" && !(params.data && "page" in params.data)) {
      params.data = { ...params.data, page: null }
    }

    const key = pickedPage(params.data?.page)

    if (!key) {
      return next()
    }

    // A copy is a new doctor: the one copied is another, not itself.
    const self = context.action === "clone" ? undefined : params.documentId

    return underLock(strapi, async () => {
      const page = await documentIdOf(strapi, key)
      const other =
        page &&
        ((await strapi.documents(DOCTOR).findFirst({
          filters: {
            page: { documentId: { $eq: page } },
            ...(self && { documentId: { $ne: self } }),
          },
          fields: ["name"],
        } as never)) as null | { name?: string })

      if (other) {
        throw new errors.ValidationError(
          `This page is already the page of ${other.name ?? "another doctor"}`
        )
      }

      return next()
    })
  })
}
