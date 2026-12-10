import type { Core } from "@strapi/strapi"

/**
 * Runs a start-up migration with no other process running it at the same
 * time: two servers booting together (a preboot, overlapping dynos), or the
 * seed started while the server boots, would each find the work undone and
 * each do it — a price list made twice, a menu item put in twice.
 *
 * The lock is Postgres's advisory lock, taken in a transaction that is held
 * open for as long as the migration runs; the work itself uses the pool as
 * usual. A transaction's lock, not a session's: behind a pooler (Neon's
 * PgBouncer) a session outlives the client that took the lock, and the lock
 * with it, while a transaction stays on one connection and ends — releasing
 * the lock — when it commits, or when its client goes. The process that
 * waited finds the work done when it gets the lock, as long as the migration
 * checks for that first. Other databases (SQLite in tests) have one writer
 * anyway and run it as it is.
 */
export async function withMigrationLock<T>(
  strapi: Core.Strapi,
  name: string,
  run: () => Promise<T>
): Promise<T> {
  const knex = strapi.db.connection
  const client = String(
    (knex.client as { config?: { client?: unknown } }).config?.client
  )

  if (!/^(?:pg|postgres(?:ql)?)$/.test(client)) {
    return run()
  }

  return knex.transaction(async (trx) => {
    await trx.raw("select pg_advisory_xact_lock(hashtext(?))", [name])

    return run()
  })
}
