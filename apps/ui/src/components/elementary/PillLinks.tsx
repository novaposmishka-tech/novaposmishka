import { ArrowRight, Phone } from "lucide-react"
import type { ReactNode } from "react"

import { LeadFormLink } from "@/components/elementary/LeadFormLink"
import { LEAD_FORM_ANCHOR } from "@/lib/analytics"
import { cn } from "@/lib/styles"

/**
 * A label without the arrow an editor may have typed at its end
 * ("Записатися →"): the buttons draw their own.
 */
export function withoutArrow(label: string) {
  return label.trim().replace(/[→↓]$/u, "").trimEnd()
}

/**
 * The words of a button, with the arrow the design draws after them: an
 * arrow typed at the end of the label in the CMS ("Записатися →") is taken
 * for that one, so it is not drawn twice.
 */
function Label({ children }: { readonly children: string }) {
  return (
    <span className="relative flex items-center gap-2">
      {withoutArrow(children)}
      <ArrowRight aria-hidden className="size-4.5" />
    </span>
  )
}

/**
 * The filled pill that takes the reader down to the booking form: the
 * brand's dark gradient, which gives way to its teal under the pointer. A
 * gleam crosses it every few seconds (`.pill-shine` in globals.css), and
 * where a section wires its pointer effects (`PointerEffects`) it is drawn
 * a little toward the pointer.
 */
export function BookPill({
  label,
  className,
  location,
}: {
  readonly label: string
  readonly className?: string
  /** Where on the page it stands, for the analytics. */
  readonly location?: string
}) {
  return (
    <LeadFormLink
      href={LEAD_FORM_ANCHOR}
      data-analytics-location={location}
      data-magnetic
      className={cn(
        "bg-brand-teal before:bg-brand-gradient shadow-brand-button text-brand-inverted relative flex h-13.5 items-center justify-center overflow-hidden rounded-full px-6 text-[0.9375rem] font-semibold whitespace-nowrap before:absolute before:inset-0 before:transition-opacity before:duration-250 hover:before:opacity-0",
        className
      )}
    >
      <span aria-hidden className="pill-shine" />
      <Label>{label}</Label>
    </LeadFormLink>
  )
}

/**
 * The outlined pill: white, ringed in the brand's teal, filling with its
 * mist under the pointer.
 */
export function OutlinePill({
  href,
  className,
  children,
}: {
  readonly href: string
  readonly className?: string
  readonly children: ReactNode
}) {
  return (
    <a
      href={href}
      className={cn(
        "border-brand-teal text-brand-ink hover:bg-brand-surface flex h-13.5 items-center justify-center gap-2.5 rounded-full border bg-white px-6 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors duration-250",
        className
      )}
    >
      {children}
    </a>
  )
}

/** The clinic's number as an outlined pill that calls it. */
export function PhonePill({
  phone,
  className,
}: {
  readonly phone: { readonly text: string; readonly href: string }
  readonly className?: string
}) {
  return (
    <OutlinePill href={phone.href} className={className}>
      <Phone aria-hidden className="text-brand-teal size-4 fill-current" />
      {phone.text}
    </OutlinePill>
  )
}
