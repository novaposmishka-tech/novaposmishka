"use client"

import { useEffect, useRef } from "react"

type Cleanup = () => void

const EASE = "cubic-bezier(.2,.7,.2,1)"

/** A card that leans toward the pointer, in perspective. */
function tilt(card: HTMLElement): Cleanup {
  // The card's own transitions — a lift, a colour — go on alongside the
  // lean, not replaced by it.
  const own = getComputedStyle(card).transition
  const along = (transform: string) =>
    own && !own.startsWith("all 0s") ? `${own}, ${transform}` : transform

  const move = (event: PointerEvent) => {
    const box = card.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - 0.5
    const y = (event.clientY - box.top) / box.height - 0.5
    card.style.transition = along("transform .1s linear")
    card.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg)`
  }
  const leave = () => {
    card.style.transition = along(`transform .6s ${EASE}`)
    card.style.transform = ""
  }

  card.addEventListener("pointermove", move)
  card.addEventListener("pointerleave", leave)

  return () => {
    card.removeEventListener("pointermove", move)
    card.removeEventListener("pointerleave", leave)
  }
}

/** A button drawn a little way toward the pointer, springing back after. */
function magnetic(button: HTMLElement): Cleanup {
  const move = (event: PointerEvent) => {
    const box = button.getBoundingClientRect()
    const x = (event.clientX - box.left - box.width / 2) * 0.18
    const y = (event.clientY - box.top - box.height / 2) * 0.3
    button.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
  }
  const leave = () => {
    button.animate(
      [{ translate: button.style.translate || "0 0" }, { translate: "0 0" }],
      { duration: 500, easing: "cubic-bezier(.3,1.6,.5,1)" }
    )
    button.style.translate = ""
  }

  button.addEventListener("pointermove", move)
  button.addEventListener("pointerleave", leave)

  return () => {
    button.removeEventListener("pointermove", move)
    button.removeEventListener("pointerleave", leave)
  }
}

/**
 * A soft glow under the pointer while it is over the block: large and pale
 * cyan on a dark block, smaller and teal on a white card.
 */
function spotlight(block: HTMLElement, dark: boolean): Cleanup {
  const glow = document.createElement("div")
  const size = dark ? 520 : 360
  const colour = dark ? "111,214,230" : "30,127,150"
  const strength = dark ? 0.16 : 0.13
  glow.setAttribute("aria-hidden", "true")
  glow.style.cssText = `position:absolute;width:${size}px;height:${size}px;left:0;top:0;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(${colour},${strength}),rgba(${colour},0) 65%);opacity:0;transition:opacity .4s;translate:-50% -50%;z-index:0`
  block.prepend(glow)

  const move = (event: PointerEvent) => {
    const box = block.getBoundingClientRect()
    glow.style.left = `${event.clientX - box.left}px`
    glow.style.top = `${event.clientY - box.top}px`
    glow.style.opacity = "1"
  }
  const leave = () => {
    glow.style.opacity = "0"
  }

  block.addEventListener("pointermove", move)
  block.addEventListener("pointerleave", leave)

  return () => {
    block.removeEventListener("pointermove", move)
    block.removeEventListener("pointerleave", leave)
    glow.remove()
  }
}

/**
 * Layers of a stage that drift against the pointer, each by its own depth
 * (`data-depth`), easing after it — the device, its orbits and its cards
 * seen from a moving eye.
 */
function stageParallax(stage: HTMLElement): Cleanup {
  const layers = [
    ...stage.querySelectorAll<HTMLElement>(":scope [data-depth]"),
  ].map((layer) => [layer, Number(layer.dataset.depth)] as const)
  let targetX = 0
  let targetY = 0
  let x = 0
  let y = 0
  let frame = 0

  const loop = () => {
    x += (targetX - x) * 0.08
    y += (targetY - y) * 0.08
    for (const [layer, depth] of layers) {
      layer.style.translate = `${(x * depth).toFixed(2)}px ${(y * depth).toFixed(2)}px`
    }
    frame =
      Math.abs(targetX - x) + Math.abs(targetY - y) > 0.001
        ? requestAnimationFrame(loop)
        : 0
  }
  const move = (event: PointerEvent) => {
    const box = stage.getBoundingClientRect()
    if (box.bottom < 0) return
    targetX = (event.clientX - (box.left + box.width / 2)) / window.innerWidth
    targetY = (event.clientY - (box.top + box.height / 2)) / window.innerHeight
    if (!frame) frame = requestAnimationFrame(loop)
  }

  window.addEventListener("pointermove", move, { passive: true })

  return () => {
    window.removeEventListener("pointermove", move)
    cancelAnimationFrame(frame)
  }
}

/**
 * A picture that moves a little slower than the page as it scrolls past,
 * at a desktop only.
 */
function scrollParallax(element: HTMLElement): Cleanup {
  let frame = 0
  const update = () => {
    frame = 0
    if (window.innerWidth < 960) {
      element.style.translate = ""

      return
    }
    const box = element.parentElement?.getBoundingClientRect()
    if (!box) return
    const offset =
      (box.top + box.height / 2 - window.innerHeight / 2) / window.innerHeight
    element.style.translate = `0 ${(offset * -24).toFixed(1)}px`
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }

  update()
  window.addEventListener("scroll", schedule, { passive: true })
  window.addEventListener("resize", schedule)

  return () => {
    window.removeEventListener("scroll", schedule)
    window.removeEventListener("resize", schedule)
    cancelAnimationFrame(frame)
  }
}

/**
 * Wires the pointer and scroll effects of the section it stands in, by the
 * data attributes its elements carry:
 *
 * - `data-tilt` — the card leans toward the pointer;
 * - `data-magnetic` — the button is drawn toward the pointer;
 * - `data-spotlight` — a glow follows the pointer, "dark" for a dark block;
 * - `data-stage` — its `data-depth` layers drift against the pointer;
 * - `data-scroll-parallax` — it moves slower than the page.
 *
 * The pointer ones only where there is a fine pointer to follow, and none of
 * them for a reader who asked for less motion. It draws nothing itself.
 */
export function PointerEffects() {
  const node = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = node.current?.closest("section")
    if (!root) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const all = (selector: string) => [
      ...root.querySelectorAll<HTMLElement>(selector),
    ]
    const cleanups: Cleanup[] = all("[data-scroll-parallax]").map((element) =>
      scrollParallax(element)
    )

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      cleanups.push(
        ...all("[data-tilt]").map((element) => tilt(element)),
        ...all("[data-magnetic]").map((element) => magnetic(element)),
        ...all("[data-spotlight]").map((element) =>
          spotlight(element, element.dataset.spotlight === "dark")
        ),
        ...all("[data-stage]").map((element) => stageParallax(element))
      )
    }

    return () => {
      for (const cleanup of cleanups) cleanup()
    }
  }, [])

  return <span ref={node} hidden />
}

export default PointerEffects
