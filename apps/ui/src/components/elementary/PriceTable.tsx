import { ArrowRight } from "lucide-react"
import type { ReactNode } from "react"

import Typography from "@/components/typography"
import { Link } from "@/lib/navigation"
import type { PriceTable as Table } from "@/lib/prices"
import { cn } from "@/lib/styles"

/**
 * One table of the price list: its heading, with the page it leads to beside
 * it where it has one, and its lines striped under it, each amount in the
 * brand's teal before the currency.
 *
 * The procedure pages, the direction pages and the prices page all draw their
 * tables with it, so a price looks the same wherever it is read. The prices
 * page marks what a search found in a line's name through `renderName`.
 */
export function PriceTable({
  table,
  currency,
  className,
  renderName = (name) => name,
  ...rest
}: Omit<React.ComponentProps<"div">, "children"> & {
  readonly table: Table
  readonly currency: string
  readonly className?: string
  readonly renderName?: (name: string) => ReactNode
}) {
  return (
    <div
      {...rest}
      // The frame floats each table on the page's own card shadow rather than
      // ruling a border around it.
      className={cn(
        "shadow-brand-card overflow-hidden rounded-[20px] bg-white",
        className
      )}
    >
      {/* A line with no category comes without a heading: an empty one would
          be a gap to the eye and a blank to a screen reader. */}
      {(table.name || table.link) && (
        <div className="border-brand-hairline flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 border-b px-5 pt-5 pb-2.5 lg:px-7.5 lg:pt-7.5 lg:pb-3.75">
          {table.name && (
            <Typography
              tag="h3"
              // Half the room below the heading that the frame gives it:
              // the design review asked for the name to sit closer to the
              // first price than it was drawn.
              className="text-brand-ink mb-0! text-lg/6.25! font-semibold lg:text-2xl/8.5!"
            >
              {table.name}
            </Typography>
          )}

          {table.link && (
            <Link
              href={table.link.href}
              className="text-brand-teal hover:text-brand-light inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
            >
              {table.link.label}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
        </div>
      )}

      {/* A description list, not a table: each row is one price for one named
          service, which is what dt/dd describe. It also wraps on a phone
          without the horizontal scroll a table would need. */}
      <dl className="flex flex-col">
        {table.lines.map((line, index) => (
          <div
            key={line.id}
            className={cn(
              "border-brand-hairline flex items-baseline justify-between gap-x-4 px-5 py-3.5 lg:gap-x-6 lg:px-7.5 lg:py-4",
              // The row under the pointer takes a breath of the brand's teal,
              // over its stripe.
              "hover:bg-brand-surface transition-colors duration-200",
              "not-last:border-b",
              // The design stripes alternate rows, starting with the first
              // one under the heading.
              index % 2 === 0 ? "bg-brand-stripe" : "bg-white"
            )}
          >
            <dt className="text-brand-ink min-w-0 flex-1 text-sm/5 text-pretty lg:text-lg/6.25">
              {renderName(line.name)}
            </dt>
            <dd className="text-brand-body text-sm/5 whitespace-nowrap lg:text-lg/6.25">
              {/* An amount typed with words in it keeps the table's own
                  colour, its figures alone in teal. */}
              <span
                className={cn(
                  "font-semibold",
                  line.asTyped ? "text-brand-ink" : "text-brand-teal"
                )}
              >
                {line.asTyped ? (
                  <TypedAmount value={line.amount} />
                ) : (
                  line.amount
                )}
              </span>
              {!line.asTyped && <> {currency}</>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** A typed amount with its figures set in teal, its words as they are. */
function TypedAmount({ value }: { readonly value: string }) {
  return value.split(/(\d+)/).map((part, index) =>
    /^\d+$/.test(part) ? (
      // Positional keys: the parts of one amount never reorder.
      // eslint-disable-next-line react/no-array-index-key
      <span key={index} className="text-brand-teal">
        {part}
      </span>
    ) : (
      part
    )
  )
}

PriceTable.displayName = "PriceTable"
