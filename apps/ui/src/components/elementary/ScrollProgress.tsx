"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

const unsubscribe = () => {}
const noSubscription = () => unsubscribe

/**
 * A thin bar along the top of the window that fills as the reader scrolls
 * down the page. Decorative: it is hidden from assistive technology, takes
 * no pointer, and is left out for a reader who asked for less motion.
 *
 * It is put straight into the body, wherever the block that renders it
 * stands: a block further down the page fades and rises into view, and a
 * fixed bar inside it would be hidden until then, and placed against the
 * block, not the window, while it rises.
 */
export function ScrollProgress() {
  const node = useRef<HTMLDivElement>(null)
  // The body is there in the browser alone: nothing renders on the server.
  const inBrowser = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  )

  useEffect(() => {
    const element = node.current
    if (!element) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let frame = 0
    const update = () => {
      frame = 0
      const height = document.documentElement.scrollHeight - window.innerHeight
      element.style.scale = `${height > 0 ? Math.min(1, window.scrollY / height) : 0} 1`
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    element.hidden = false
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)

    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [inBrowser])

  if (!inBrowser) return null

  return createPortal(
    <div
      ref={node}
      hidden
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-60 h-0.75 origin-left bg-[linear-gradient(90deg,#0a4655,#1e7f96,#6fd6e6)]"
      style={{ scale: "0 1" }}
    />,
    document.body
  )
}

export default ScrollProgress
