"use client"

import { ArrowUp } from "lucide-react"
import { useEffect, useState } from "react"

import { cn } from "@/lib/styles"

/**
 * A small round button over the call button that takes a long page back to
 * its top. It comes up once the reader is two screens down, and goes when
 * they are back.
 */
export function BackToTop({ label }: { readonly label: string }) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight * 2)
    update()
    window.addEventListener("scroll", update, { passive: true })

    return () => window.removeEventListener("scroll", update)
  }, [])

  return (
    <button
      type="button"
      aria-label={label}
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      onClick={() => window.scrollTo({ top: 0 })}
      className={cn(
        // Centred over the call button (56px at right 16, 64px at right 30)
        // with 12px between them; under the phone menu, as that button is.
        "border-brand-teal text-brand-light fixed right-5.5 bottom-[calc(1rem+env(safe-area-inset-bottom)+4.25rem)] z-30 flex size-11 cursor-pointer items-center justify-center rounded-full border bg-white shadow-[0_10px_24px_-10px_rgba(6,47,58,0.45)] lg:right-10 lg:bottom-[calc(1.875rem+4.75rem)] print:hidden",
        "hover:bg-brand-surface transition-[opacity,translate,scale,background-color] duration-350 ease-[cubic-bezier(.2,.7,.2,1)]",
        shown
          ? "opacity-100"
          : "pointer-events-none translate-y-3 scale-90 opacity-0"
      )}
    >
      <ArrowUp aria-hidden className="size-4" strokeWidth={2.2} />
    </button>
  )
}
