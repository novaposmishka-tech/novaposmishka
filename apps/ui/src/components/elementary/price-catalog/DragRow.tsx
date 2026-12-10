"use client"

import { type RefObject, useCallback, useEffect, useState } from "react"

import { cn } from "@/lib/styles"

/** How far a mouse has to move before a press becomes a drag, in pixels. */
const DRAG_THRESHOLD = 5
/** How close to an edge a pressed button has to be to be brought to the middle. */
const EDGE = 44

/**
 * A row of buttons that scrolls sideways — by finger, by trackpad, by the
 * mouse wheel turned the usual way, and by dragging it with the mouse.
 *
 * The scrollbar is hidden, so a white fade at either end says there is more
 * that way, and only that way. A drag does not count as a click on the button
 * it started on; a click on a button cut off by an edge brings it to the
 * middle.
 */
export function DragRow({
  rowRef,
  label,
  className,
  fadeClassName,
  children,
}: {
  readonly rowRef: RefObject<HTMLDivElement | null>
  readonly label: string
  readonly className?: string
  /** Where the fades stop short of the row's own edges (its padding). */
  readonly fadeClassName?: string
  readonly children: React.ReactNode
}) {
  const [edges, setEdges] = useState({ start: false, end: false })

  const measure = useCallback(() => {
    const row = rowRef.current
    if (!row) return
    setEdges({
      start: row.scrollLeft > 4,
      end: row.scrollLeft + row.clientWidth < row.scrollWidth - 4,
    })
  }, [rowRef])

  // Attached once: the page re-renders the row as the reader scrolls, and a
  // drag under way must not lose its state to that.
  useEffect(() => {
    const row = rowRef.current
    if (!row) return

    let down = false
    let moved = false
    let startX = 0
    let startLeft = 0

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return
      down = true
      moved = false
      startX = event.clientX
      startLeft = row.scrollLeft
    }
    const onMove = (event: PointerEvent) => {
      if (!down) return
      const dx = event.clientX - startX
      if (!moved && Math.abs(dx) > DRAG_THRESHOLD) {
        moved = true
        row.dataset.dragging = ""
      }
      if (moved) {
        row.scrollLeft = startLeft - dx
        event.preventDefault()
      }
    }
    const onUp = () => {
      if (!down) return
      down = false
      delete row.dataset.dragging
      // The click a drag ends in comes in this same task, and is swallowed;
      // released off the row, there is none, and the mark must not outlive
      // the drag to swallow the next one.
      setTimeout(() => {
        moved = false
      }, 0)
    }
    // Capturing, so the drag is swallowed before the button hears of it.
    const onClick = (event: MouseEvent) => {
      // A click from the keyboard (Enter, Space) ends no drag.
      if (moved && event.detail > 0) {
        moved = false
        event.stopPropagation()
        event.preventDefault()

        return
      }
      const button = (event.target as Element).closest("button")
      if (!button || !row.contains(button)) return
      const rowBox = row.getBoundingClientRect()
      const box = button.getBoundingClientRect()
      if (box.left < rowBox.left + EDGE || box.right > rowBox.right - EDGE) {
        row.scrollTo({
          left:
            row.scrollLeft +
            (box.left - rowBox.left) -
            (rowBox.width - box.width) / 2,
          behavior: "smooth",
        })
      }
    }
    // A wheel turned the usual way moves the row along, not the page.
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      if (row.scrollWidth <= row.clientWidth) return
      row.scrollLeft += event.deltaY
      event.preventDefault()
    }
    const onDragStart = (event: DragEvent) => event.preventDefault()

    row.addEventListener("pointerdown", onDown)
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    row.addEventListener("click", onClick, { capture: true })
    row.addEventListener("wheel", onWheel, { passive: false })
    row.addEventListener("dragstart", onDragStart)
    row.addEventListener("scroll", measure, { passive: true })

    return () => {
      row.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      row.removeEventListener("click", onClick, true)
      row.removeEventListener("wheel", onWheel)
      row.removeEventListener("dragstart", onDragStart)
      row.removeEventListener("scroll", measure)
    }
  }, [rowRef, measure])

  // The fades follow the row's size and its buttons', which change with
  // what the row holds.
  useEffect(() => {
    const row = rowRef.current
    if (!row) return

    const resize = new ResizeObserver(measure)
    resize.observe(row)
    for (const child of row.children) resize.observe(child)
    measure()

    return () => resize.disconnect()
  }, [rowRef, measure, children])

  return (
    <div className="relative">
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r from-white from-45% to-transparent transition-opacity duration-250",
          edges.start ? "opacity-100" : "opacity-0",
          fadeClassName
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l from-white from-45% to-transparent transition-opacity duration-250",
          edges.end ? "opacity-100" : "opacity-0",
          fadeClassName
        )}
      />
      <div
        ref={rowRef}
        role="group"
        aria-label={label}
        className={cn(
          "flex cursor-grab [scrollbar-width:none] overflow-x-auto data-dragging:cursor-grabbing data-dragging:snap-none data-dragging:select-none [&::-webkit-scrollbar]:hidden",
          className
        )}
      >
        {children}
      </div>
    </div>
  )
}

/** Scrolls a row so the given button stands in its middle. */
export function centerInRow(
  row: HTMLElement | null,
  button: HTMLElement | null,
  behavior: ScrollBehavior = "smooth"
) {
  if (!row || !button) return
  row.scrollTo({
    left: button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2,
    behavior,
  })
}
