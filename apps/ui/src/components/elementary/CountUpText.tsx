"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"

/**
 * The numbers in a piece of text: "1 400" with its thousands set apart,
 * "0,08" with a decimal comma, or a plain "20". Unicode-aware, so the
 * no-break space Ukrainian sets thousands apart with counts too. A number
 * that is part of a word — "2D", "3D" — is a name, not a quantity, and is
 * left alone.
 */
const NUMBER =
  /(?<![\d\p{L}])(?:\d{1,3}(?:\s\d{3})+|\d+(?:,\d+)?)(?![\d\p{L}])/gu

/** A number's value, and how to write it back as it was written. */
function parse(match: string) {
  const grouped = /\s/u.test(match)
  const decimals = match.split(",", 2)[1]?.length ?? 0
  const value = Number(match.replaceAll(/\s/gu, "").replace(",", "."))
  const write = (current: number) =>
    grouped
      ? Math.round(current).toLocaleString("uk-UA")
      : current.toFixed(decimals).replace(".", ",")

  return { value, write }
}

/** The text with each of its numbers at the given share of its value. */
function partway(text: string, share: number) {
  return text.replaceAll(NUMBER, (match) => {
    const { value, write } = parse(match)

    return write(value * share)
  })
}

/**
 * Text whose numbers count up from nothing when it scrolls into view —
 * "0,08 мм" through "0,01 мм" and on, "14–20 с" with both ends rising — and
 * the words round them standing still.
 *
 * The finished text is in the page from the start, for a search engine and a
 * reader without script, and for one who asked for less motion it never
 * moves. While it counts, it holds the finished text's width, so nothing
 * beside it shuffles; the hold is let go when it is done, as the text may be
 * set at another size once the window changes.
 */
export function CountUpText({
  text,
  duration = 1400,
  threshold = 0.6,
}: {
  readonly text: string
  /** How long the count takes, in milliseconds. */
  readonly duration?: number
  /** How much of it must be in view before it starts. */
  readonly threshold?: number
}) {
  const node = useRef<HTMLSpanElement>(null)
  // What shows while counting, and the width held meanwhile; none of either
  // outside a count, when the text itself shows.
  const [counting, setCounting] = useState<null | {
    shown: string
    width: number
  }>(null)

  useEffect(() => {
    const element = node.current
    NUMBER.lastIndex = 0
    if (!element || !NUMBER.test(text)) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let frame = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        observer.disconnect()

        const width = element.getBoundingClientRect().width
        const start = performance.now()
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1)
          if (progress >= 1) {
            setCounting(null)

            return
          }

          const eased = 1 - Math.pow(1 - progress, 3)
          setCounting({ shown: partway(text, eased), width })
          frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold }
    )
    observer.observe(element)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      // A count cut short by new text leaves the new text showing.
      setCounting(null)
    }
  }, [text, duration, threshold])

  const style: CSSProperties | undefined = counting
    ? { minWidth: counting.width, display: "inline-block" }
    : undefined

  return (
    <span ref={node} className="tabular-nums" style={style}>
      {counting?.shown ?? text}
    </span>
  )
}

export default CountUpText
