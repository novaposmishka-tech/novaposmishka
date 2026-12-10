"use client"

import { ArrowDown, ArrowRight, PhoneIcon, Search, X } from "lucide-react"
import { useTranslations } from "next-intl"
import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

import { Container } from "@/components/elementary/Container"
import LeadFormLink from "@/components/elementary/LeadFormLink"
import { BackToTop } from "@/components/elementary/price-catalog/BackToTop"
import { ChevronDisc } from "@/components/elementary/price-catalog/ChevronDisc"
import {
  centerInRow,
  DragRow,
} from "@/components/elementary/price-catalog/DragRow"
import { PriceTable } from "@/components/elementary/PriceTable"
import { LEAD_FORM_ANCHOR } from "@/lib/analytics"
import { Link } from "@/lib/navigation"
import {
  COMMON_SECTION,
  type PriceSection,
  type PriceTable as Table,
} from "@/lib/prices"
import { cn } from "@/lib/styles"

/** How long a click holds the highlight where it put it while the page scrolls. */
const LOCK_MS = 1200
/** Where the menu gives way to the bar across the top: the header's own break. */
const DESKTOP = "(min-width: 64rem)"

type Props = {
  readonly sections: readonly PriceSection[]
  /** The pictures the sections name by key, drawn on the server. */
  readonly icons: Readonly<Record<string, ReactNode>>
  /** The picture beside "Не знайшли послугу?". */
  readonly helpIcon?: ReactNode
  readonly phone: null | { text: string; href: string }
}

/**
 * The prices page's list: a search over it, the directions to move between —
 * a menu beside the list on a desktop, a bar of two rows across the top on a
 * phone — and every direction's tables.
 *
 * The highlight in the menu and the bar follows the reader down the page; a
 * click on it moves the page and lights what was clicked at once.
 */
export function PriceCatalog({ sections, icons, helpIcon, phone }: Props) {
  const t = useTranslations("prices")
  const [query, setQuery] = useState("")
  const needle = fold(useDeferredValue(query).trim())
  const shown = useMemo(
    () => filterSections(sections, needle),
    [sections, needle]
  )
  const total = useMemo(() => lineCount(sections), [sections])
  const found = lineCount(shown)
  // The shared section is not a direction of its own.
  const directionCount = sections.filter(
    (section) => section.id !== COMMON_SECTION
  ).length

  const [active, setActive] = useState(sections[0]?.id ?? "")
  const [activeTable, setActiveTable] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const lockUntil = useRef(0)
  const isDesktop = useMediaQuery(DESKTOP)

  const root = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  const subs = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLElement>(null)

  // An entry opened low in the menu is brought into the menu's view with its
  // list, as far as it fits; the page itself does not move for it.
  useEffect(() => {
    const nav = menu.current
    const entry = open
      ? nav?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(open)}"]`)
      : null
    if (!nav || !entry) return
    const top = entry.offsetTop - 8
    const bottom = entry.offsetTop + entry.offsetHeight + 8
    const viewTop = nav.scrollTop
    const viewBottom = viewTop + nav.clientHeight
    if (bottom > viewBottom || top < viewTop) {
      nav.scrollTo({
        top: Math.min(top, bottom - nav.clientHeight),
        behavior: "smooth",
      })
    }
  }, [open])
  const searchId = useId()

  const current = shown.find((section) => section.id === active) ?? shown[0]

  const jump = useCallback((sectionId: string, tableId: string | null) => {
    lockUntil.current = Date.now() + LOCK_MS
    setActive(sectionId)
    setActiveTable(tableId)
    document
      .getElementById(domId(tableId ?? sectionId))
      ?.scrollIntoView({ block: "start" })
  }, [])

  // The bar's height, for the anchors to land clear of it on a phone.
  useLayoutEffect(() => {
    const node = bar.current
    const host = root.current
    if (!node || !host) return
    const resize = new ResizeObserver(() =>
      host.style.setProperty("--price-bar", `${node.offsetHeight}px`)
    )
    resize.observe(node)

    return () => resize.disconnect()
  }, [])

  // Which direction and which table are being read: the one crossing a band a
  // fifth and a third of the way down the window.
  useEffect(() => {
    const host = root.current
    if (!host) return
    const locked = () => lockUntil.current > Date.now()
    const directions = new IntersectionObserver(
      (entries) => {
        if (locked()) return
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.section
          if (entry.isIntersecting && id) setActive(id)
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    )
    const tables = new IntersectionObserver(
      (entries) => {
        if (locked()) return
        for (const entry of entries) {
          const { table, section } = (entry.target as HTMLElement).dataset
          if (entry.isIntersecting && table && section) {
            setActiveTable(table)
            setActive(section)
          }
        }
      },
      { rootMargin: "-30% 0px -60% 0px" }
    )
    for (const node of host.querySelectorAll(
      ":scope [data-section]:not([data-table])"
    )) {
      directions.observe(node)
    }
    for (const node of host.querySelectorAll(":scope [data-table]")) {
      tables.observe(node)
    }

    return () => {
      directions.disconnect()
      tables.disconnect()
    }
  }, [shown])

  // The tables and headings below the first screen rise into place as they
  // are reached — once, on arrival; what a search brings back is just there.
  useEffect(() => {
    const host = root.current
    if (
      !host ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }
    const rise = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const node = entry.target as HTMLElement
            node.dataset.rise = "in"
            rise.unobserve(node)
          }
        }
      },
      { threshold: 0.05 }
    )
    for (const node of host.querySelectorAll<HTMLElement>(
      ":scope [data-rise]"
    )) {
      if (node.getBoundingClientRect().top < window.innerHeight) continue
      node.dataset.rise = "wait"
      rise.observe(node)
    }

    return () => rise.disconnect()
  }, [])

  // The bar keeps the lit chips in its middle, and starts the second row
  // afresh, softly, when the direction changes.
  const previous = useRef(active)
  useEffect(() => {
    if (isDesktop !== false) return
    centerInRow(
      chips.current,
      chips.current?.querySelector<HTMLElement>(
        `[data-chip="${CSS.escape(active)}"]`
      ) ?? null
    )
    if (previous.current !== active) {
      previous.current = active
      const row = subs.current
      if (row) {
        row.scrollLeft = 0
        row.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 250,
          easing: "ease-out",
        })
      }
    }
    if (activeTable) {
      centerInRow(
        subs.current,
        subs.current?.querySelector<HTMLElement>(
          `[data-chip="${CSS.escape(activeTable)}"]`
        ) ?? null
      )
    }
  }, [active, activeTable, isDesktop])

  const searchNote = needle
    ? found > 0
      ? t("found", { found, total })
      : t("nothingFound")
    : t("total", { count: total, directions: directionCount })

  const mark = (name: string) => highlight(name, needle)

  return (
    <div ref={root} className="flex flex-col">
      {/* The search, laid over the foot of the hero: 72px into it on a
          desktop, past the 90px between sections; on a phone only 32px, past
          their 80, so it stays clear of the hero's button. */}
      <Container className="relative z-10 -mt-28 lg:-mt-40.5">
        <div className="flex flex-wrap items-stretch gap-4 rounded-3xl bg-white px-4 py-5 shadow-[0_24px_60px_-24px_rgba(6,47,58,0.35),0_0_0_1px_#eef0f4] lg:gap-8 lg:rounded-4xl lg:px-8 lg:py-7">
          <div className="flex min-w-0 flex-[1_1_100%] flex-col justify-center gap-3.5 lg:flex-[1_1_32.5rem]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <label
                htmlFor={searchId}
                className="text-brand-ink text-[1.0625rem] font-semibold lg:text-xl"
              >
                {t("searchTitle")}
              </label>
              <span aria-live="polite" className="text-sm text-[#8a95a0]">
                {searchNote}
              </span>
            </div>
            <div
              className={cn(
                "bg-brand-mist flex items-center gap-3.5 rounded-full border-[1.5px] py-1.5 pr-1.5 pl-4 transition-colors duration-250 lg:pl-5.5",
                query ? "border-brand-teal" : "border-transparent"
              )}
            >
              <Search
                aria-hidden
                className="text-brand-teal size-5 flex-none"
                strokeWidth={2.2}
              />
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t(
                  isDesktop === false
                    ? "searchPlaceholderShort"
                    : "searchPlaceholder"
                )}
                aria-label={t("searchLabel")}
                autoComplete="off"
                enterKeyHint="search"
                className="text-brand-ink min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-[#9aa4ae] [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-brand-ink hover:bg-brand-surface flex flex-none cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm shadow-[0_0_0_1px_#e3e7ee] transition-colors"
                >
                  {t("reset")}
                  <X aria-hidden className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="bg-brand-mist flex min-w-0 flex-[1_1_100%] flex-col gap-3.5 rounded-3xl px-5 pt-4.5 pb-5 lg:flex-[0_1_23.75rem]">
            <div className="flex items-center gap-3.5">
              {helpIcon && (
                <span className="size-14 flex-none">{helpIcon}</span>
              )}
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-brand-ink text-base font-semibold">
                  {t("helpTitle")}
                </span>
                <span className="text-sm/[1.4] text-[#5f6b73]">
                  {t("helpText")}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(9.375rem,1fr))] gap-2">
              {phone && (
                <a
                  href={phone.href}
                  aria-label={t("callLabel", { phone: phone.text })}
                  data-analytics-location="price_search"
                  className="border-brand-teal text-brand-light hover:bg-brand-surface flex h-11 items-center justify-center gap-2 rounded-full border bg-white text-sm font-semibold whitespace-nowrap transition-colors duration-250"
                >
                  <PhoneIcon
                    aria-hidden
                    className="text-brand-teal size-3.5 fill-current"
                    strokeWidth={0}
                  />
                  {phone.text}
                </a>
              )}
              <LeadFormLink
                href={LEAD_FORM_ANCHOR}
                data-analytics-location="price_search"
                className="bg-brand-teal before:bg-brand-gradient shadow-brand-button text-brand-inverted relative flex h-11 items-center justify-center gap-1.5 overflow-hidden rounded-full text-sm font-semibold whitespace-nowrap before:absolute before:inset-0 before:transition-opacity before:duration-250 hover:before:opacity-0"
              >
                <span className="relative">{t("book")}</span>
                <ArrowDown aria-hidden className="relative size-4" />
              </LeadFormLink>
            </div>
          </div>
        </div>
      </Container>

      {/* A phone's way between the directions: a bar under the header with
          the directions in one row and the open one's tables in the next. */}
      <div
        ref={bar}
        className="sticky top-15 z-20 mt-5 border-b border-[#eef0f4] bg-white/96 shadow-[0_10px_24px_-20px_rgba(20,40,60,0.5)] backdrop-blur-md lg:hidden"
      >
        <DragRow
          rowRef={chips}
          label={t("directions")}
          className="snap-x snap-proximity scroll-px-4 gap-2 px-4 py-3"
        >
          {shown.map((section) => {
            const on = section.id === current?.id

            return (
              <button
                key={section.id}
                type="button"
                data-chip={section.id}
                aria-current={on ? "true" : undefined}
                onClick={() => jump(section.id, null)}
                className={cn(
                  "flex flex-none cursor-pointer snap-start items-center gap-2 rounded-full border py-1.25 pr-3.5 pl-1.5 text-sm font-semibold transition-[background-color,color,box-shadow] duration-300 in-data-dragging:cursor-grabbing",
                  on
                    ? "bg-brand-gradient text-brand-inverted shadow-brand-button border-transparent"
                    : "bg-brand-mist text-brand-ink border-[#eef0f4]"
                )}
              >
                <span className="flex size-7.5 flex-none items-center justify-center rounded-full bg-white">
                  <span className="size-6.5">
                    {section.icon ? icons[section.icon] : null}
                  </span>
                </span>
                {section.name}
              </button>
            )
          })}
        </DragRow>
        {current && current.tables.length > 1 && (
          <DragRow
            rowRef={subs}
            label={t("categories")}
            className="gap-1 border-t border-[#eef0f4] px-4 pt-2.5 pb-3"
            fadeClassName="bottom-2.5"
          >
            {current.tables.map((table) => {
              const on = table.id === activeTable

              return (
                <button
                  key={table.id}
                  type="button"
                  data-chip={table.id}
                  aria-current={on ? "true" : undefined}
                  onClick={() => jump(current.id, table.id)}
                  className={cn(
                    "flex-none cursor-pointer rounded-full px-3 py-1.5 text-[0.8125rem] font-semibold transition-colors duration-250 in-data-dragging:cursor-grabbing",
                    on
                      ? "bg-brand-surface text-brand-light"
                      : "bg-brand-mist text-[#5f6b73]"
                  )}
                >
                  {table.name}
                </button>
              )
            })}
          </DragRow>
        )}
      </div>

      <Container className="flex items-start gap-10 pt-7 lg:pt-16">
        {/* A desktop's way between them: a menu that stays in view beside the
            list, 24px under the 106px header, one direction open at a time
            onto its tables. */}
        {/* No taller than the screen below the header, and scrolled on its
            own: an entry opened on a short screen would otherwise push the
            ones under it out of sight, out of reach until it is closed. */}
        <nav
          ref={menu}
          aria-label={t("directions")}
          className="bg-brand-mist sticky top-32.5 hidden max-h-[calc(100dvh-10rem)] max-w-95 flex-[1_1_21.25rem] [scrollbar-width:thin] flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-3xl p-4 lg:flex"
        >
          <span className="px-3 pt-1.5 pb-2.5 text-[0.8125rem] text-[#6b7680]">
            {t("directions")}
          </span>
          {shown.map((section) => {
            const on = section.id === current?.id
            const isOpen = open === section.id

            return (
              <div
                key={section.id}
                data-entry={section.id}
                className="flex flex-col"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-current={on ? "true" : undefined}
                  onClick={() => {
                    setOpen(isOpen ? null : section.id)
                    if (!isOpen) jump(section.id, null)
                  }}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-[0.875rem] px-3.5 py-2.75 text-left text-[0.9375rem] transition-all duration-250",
                    on
                      ? "text-brand-light bg-white font-semibold shadow-[0_4px_14px_-6px_rgba(20,40,60,0.25)]"
                      : "text-brand-ink hover:bg-white/60"
                  )}
                >
                  <span className="size-7.5 flex-none">
                    {section.icon ? icons[section.icon] : null}
                  </span>
                  <span className="flex-1">{section.name}</span>
                  <ChevronDisc open={isOpen} />
                </button>
                {isOpen && (
                  <div className="mt-1.5 mb-2 ml-7 flex animate-[menu-in_300ms_cubic-bezier(.2,.7,.2,1)] flex-col gap-0.5 border-l-[1.5px] border-[#d5dbe3] pl-3 motion-reduce:animate-none">
                    {section.tables.map((table) => (
                      <button
                        key={table.id}
                        type="button"
                        onClick={() => jump(section.id, table.id)}
                        className={cn(
                          "hover:text-brand-light cursor-pointer rounded-[0.625rem] px-2.5 py-1.75 text-left text-sm/[1.35] transition-all duration-200 hover:bg-white",
                          table.id === activeTable
                            ? "text-brand-light bg-white/70"
                            : "text-[#3d4850]"
                        )}
                      >
                        {table.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        <div className="flex min-w-0 flex-[999_1_35rem] flex-col gap-14 lg:gap-20">
          {shown.map((section) => (
            <section
              key={section.id}
              id={domId(section.id)}
              data-section={section.id}
              aria-labelledby={`${domId(section.id)}-title`}
              className={ANCHOR}
            >
              <div
                data-rise=""
                className={cn(
                  RISE,
                  "mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3.5 lg:mb-7 lg:gap-6"
                )}
              >
                {section.icon && (
                  <div className="flex size-16 flex-none items-center justify-center rounded-[1.125rem] bg-linear-160 from-[#eef5f7] to-[#f2f4f8] lg:size-26 lg:rounded-[1.75rem]">
                    <span className="size-14 lg:size-23">
                      {icons[section.icon]}
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-[1_1_12.5rem] lg:flex-[1_1_20rem]">
                  <h2
                    id={`${domId(section.id)}-title`}
                    className="text-brand-ink m-0! text-2xl/[1.2]! font-normal! text-pretty lg:text-[clamp(1.75rem,3.4vw,2.5rem)]/[1.2]!"
                  >
                    {section.title}
                  </h2>
                  {section.description && (
                    <p className="mt-2.5 max-w-140 text-[0.9375rem]/[1.5] text-pretty text-[#5f6b73]">
                      {section.description}
                    </p>
                  )}
                </div>
                {section.href && (
                  <Link
                    href={section.href}
                    className="border-brand-teal text-brand-ink hover:bg-brand-gradient hover:shadow-brand-button inline-flex flex-[1_1_100%] items-center justify-center gap-2 rounded-full border px-6.5 py-3 text-[0.9375rem] font-semibold transition-all duration-250 hover:border-transparent hover:text-white lg:flex-none"
                  >
                    {section.linkLabel || t("moreAboutDirection")}
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                )}
              </div>

              <div className="flex flex-col gap-5">
                {section.tables.map((table) => (
                  // The anchor is the frame around the table, not the table:
                  // a table still waiting to rise is drawn lower than it
                  // stands, and the page would scroll to where it is drawn.
                  <div
                    key={table.id}
                    id={domId(table.id)}
                    data-section={section.id}
                    data-table={table.id}
                    className={ANCHOR}
                  >
                    <PriceTable
                      data-rise=""
                      table={table}
                      currency={t("currency")}
                      renderName={mark}
                      className={RISE}
                    />
                  </div>
                ))}
              </div>
            </section>
          ))}

          {shown.length === 0 && (
            <p className="bg-brand-mist rounded-3xl px-4 py-7 text-center text-base text-[#5f6b73] lg:p-12">
              {t("empty")}{" "}
              {phone && (
                <a
                  href={phone.href}
                  className="text-brand-teal hover:text-brand-light font-semibold whitespace-nowrap"
                >
                  {phone.text}
                </a>
              )}
            </p>
          )}
        </div>
      </Container>

      <BackToTop label={t("toTop")} />
    </div>
  )
}

/**
 * Where an anchor lands: clear of the header and 24px under it on a desktop,
 * clear of the header and the bar on a phone. The page's own 72px scroll
 * padding is counted in.
 */
const ANCHOR = "scroll-mt-[var(--price-bar,0px)] lg:scroll-mt-14.5"

/**
 * The rise into place, for what is waiting below the first screen. On paper
 * there is nothing to wait for: a printed list shows every table, scrolled to
 * or not.
 */
const RISE =
  "transition-[opacity,translate] duration-560 ease-[cubic-bezier(.2,.7,.2,1)] data-[rise=wait]:translate-y-4 data-[rise=wait]:opacity-0 print:data-[rise=wait]:translate-y-0 print:data-[rise=wait]:opacity-100"

const domId = (id: string) => `prices-${id}`

const lineCount = (sections: readonly PriceSection[]) =>
  sections.reduce(
    (sum, section) =>
      sum +
      section.tables.reduce((count, table) => count + table.lines.length, 0),
    0
  )

/**
 * A text as a search compares it: in lower case, its apostrophes one and the
 * same — a phone types ʼ or ’ where the list has '. Each character stays
 * one character, so what is found falls at the same place in the name.
 */
function fold(text: string) {
  return text.toLocaleLowerCase("uk").replaceAll(/[ʼ’‘`]/g, "'")
}

/**
 * The list cut down to what a search asks for. A direction whose name
 * matches is kept whole, as is a table whose name matches; otherwise a table
 * keeps the lines that match, and goes if none do.
 */
function filterSections(sections: readonly PriceSection[], needle: string) {
  if (!needle) return sections
  const has = (text: string) => fold(text).includes(needle)

  return sections.flatMap((section) => {
    if (has(section.name)) return [section]
    const tables = section.tables.flatMap((table): Table[] => {
      if (has(table.name)) return [table]
      const lines = table.lines.filter((line) => has(line.name))

      return lines.length > 0 ? [{ ...table, lines }] : []
    })

    return tables.length > 0 ? [{ ...section, tables }] : []
  })
}

/** A name with what the search found in it marked. */
function highlight(name: string, needle: string): ReactNode {
  if (!needle) return name
  const lower = fold(name)
  const parts: ReactNode[] = []
  let from = 0
  let at = lower.indexOf(needle)
  while (at >= 0) {
    if (at > from) parts.push(name.slice(from, at))
    parts.push(
      <mark key={at} className="text-brand-light rounded-sm bg-[#d6ecf1]">
        {name.slice(at, at + needle.length)}
      </mark>
    )
    from = at + needle.length
    at = lower.indexOf(needle, from)
  }
  if (parts.length === 0) return name
  if (from < name.length) parts.push(name.slice(from))

  return parts
}

/** Whether a media query holds; null until the browser has said. */
function useMediaQuery(query: string): boolean | null {
  // Kept from render to render: a new one each time would have React drop
  // and add the listener on every keystroke and every scroll step.
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)

      return () => list.removeEventListener("change", onChange)
    },
    [query]
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => null
  )
}

PriceCatalog.displayName = "PriceCatalog"
