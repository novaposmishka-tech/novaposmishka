import type { Core } from "@strapi/strapi"

/**
 * The database layer's names for the tables and columns behind a model's
 * attributes, for the start-up migrations that write past the document
 * service: it can only write a component list whole.
 */

/** A component field's table: the owner, the component, which field. */
export type ComponentJoin = {
  name: string
  joinColumn: { name: string }
  inverseJoinColumn: { name: string }
  on: { field: string }
  orderColumnName?: string
  /** The owner's, the component's, the field's and the type's columns. */
  pivotColumns?: string[]
}

export type RelationJoin = {
  name: string
  joinColumn: { name: string }
  inverseJoinColumn: { name: string }
}

/** An attribute's column, as the database layer names it. */
export function columnOf(meta: { attributes: object }, attribute: string) {
  const column = (
    meta.attributes as Record<string, undefined | { columnName?: string }>
  )[attribute]?.columnName

  if (!column) {
    throw new Error(`${attribute} has no column`)
  }

  return column
}

/** A component table's columns for the field and the component's type. */
export function pivotOf(join: ComponentJoin) {
  const columns = join.pivotColumns ?? []
  const field = columns[2]
  const type = columns[3]

  if (!field || !type) {
    throw new Error(`${join.name} names no field or type column`)
  }

  return { field, type }
}

/** The join table behind an attribute, as the database layer names it. */
export function joinOf<T>(strapi: Core.Strapi, uid: string, attribute: string) {
  const meta = strapi.db.metadata.get(uid as never)
  const join = (meta.attributes[attribute] as { joinTable?: T }).joinTable

  if (!join) {
    throw new Error(`${uid}.${attribute} has no join table`)
  }

  return join
}
