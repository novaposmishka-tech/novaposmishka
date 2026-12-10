/**
 * The price table a direction's page ends with.
 *
 * It holds no price. The list is the Price category and Price entries, filled
 * once from the clinic's list by the migration src/migrations/price-catalog.ts;
 * a direction page's table, with no lines picked, shows that direction's
 * categories in full. The prices page is ./prices-page.mjs.
 */

/** The price table as a direction's page carries it, under its own heading. */
export const priceList = (title) => ({
  __component: "sections.price-list",
  title,
})
