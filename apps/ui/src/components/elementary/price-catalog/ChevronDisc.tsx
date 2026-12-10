import { useId } from "react"

import { cn } from "@/lib/styles"

/**
 * The round button-face beside a menu entry: a disc with a chevron that turns
 * to point up while the entry is open.
 *
 * Disc and chevron are one drawing. Drawn apart — a rounded box with an icon
 * centred in it — the box is painted where the layout puts it, often between
 * two pixels, while the icon is snapped to a whole one, and the chevron sits
 * half a pixel off the disc's middle: plain to see on an ordinary screen. One
 * drawing moves as one, so the chevron stays in the middle wherever the disc
 * falls.
 */
export function ChevronDisc({
  open,
  className,
}: {
  readonly open: boolean
  readonly className?: string
}) {
  const gradient = useId()

  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={cn("size-6 flex-none", className)}
    >
      <defs>
        {/* The brand gradient (--gradient-brand), drawn in the disc. */}
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0a5164" />
          <stop offset="0.59" stopColor="#083c4a" />
          <stop offset="1" stopColor="#062b35" />
        </linearGradient>
      </defs>
      <circle
        cx="12"
        cy="12"
        r="12"
        fill={open ? `url(#${gradient})` : "rgba(30,127,150,0.1)"}
      />
      {/* The chevron at the size it had as an icon: 14 of the disc's 24. */}
      <g
        className={cn(
          "[transform-origin:12px_12px] transition-transform duration-350 ease-[cubic-bezier(.2,.7,.2,1)] [transform-box:view-box]",
          open && "rotate-180"
        )}
      >
        <path
          d="m6 9 6 6 6-6"
          transform="translate(5 5) scale(0.5833)"
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            "transition-colors duration-300",
            open ? "stroke-white" : "stroke-brand-teal"
          )}
        />
      </g>
    </svg>
  )
}
