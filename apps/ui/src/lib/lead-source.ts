import { linkLocation } from "@/lib/analytics"

/**
 * Where a lead came from, sent with it so the clinic's Telegram message says
 * which page the form was sent from and what the visitor pressed to get there.
 *
 * The press is remembered for the tab (sessionStorage), not the page: a
 * booking link on a service page often leads to the homepage's form, and the
 * button pressed back there is the one worth reporting. The last press wins.
 *
 * A press only counts for the page it led to, and for half an hour. A visitor
 * who pressed a button, read on elsewhere and later scrolled down to a form
 * by themselves is reported as having scrolled, not credited with the old
 * press.
 */
export type LeadTrigger = {
  /** The words on the button, or its accessible name where it has none. */
  label: string
  /** `linkLocation`'s name for the part of the page, e.g. "header", "hero". */
  location: string
  /** The nearest heading before the button, where there is one. */
  section?: string
  /** The page the button was on. */
  path: string
  title: string
}

export type LeadSource = {
  path: string
  title: string
  trigger?: LeadTrigger
}

type StoredTrigger = LeadTrigger & {
  /** The page the press led to: the only one it counts for. */
  target: string
  at: number
}

const KEY = "lead-trigger"
const LIFETIME_MS = 30 * 60_000

/** The server takes no more; what an ad adds beyond it is not needed. */
const MAX_PATH = 500

/**
 * Query parameters worth keeping: the ones naming the campaign. The rest of
 * an ad's address (fbclid, gclid and the like) is long, opaque, and would
 * push the path past what the server takes.
 */
const KEPT_PARAMS = /^utm_/

const squash = (text: string | null | undefined, max: number) =>
  (text ?? "").replaceAll(/\s+/g, " ").trim().slice(0, max)

/** The page's path with only the campaign's parameters, kept short. */
function currentPath() {
  const kept = new URLSearchParams()

  for (const [key, value] of new URLSearchParams(window.location.search)) {
    if (KEPT_PARAMS.test(key)) {
      kept.append(key, value)
    }
  }

  const query = kept.toString()
  const path = window.location.pathname + (query ? "?" + query : "")

  return path.length <= MAX_PATH ? path : window.location.pathname
}

/**
 * The heading the button belongs to: the last one before it in its section.
 * The first heading in the section would name the first of several cards
 * for a button in the third.
 */
function headingBefore(link: HTMLAnchorElement) {
  const section = link.closest("section")

  if (!section) {
    return
  }

  const before = [
    ...section.querySelectorAll<HTMLElement>(":scope h1, :scope h2, :scope h3"),
  ].filter(
    (heading) =>
      link.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_PRECEDING
  )

  // innerText, not textContent: the heroes break their headings with <br>,
  // which textContent runs together ("Брекетив Житомирі").
  // eslint-disable-next-line unicorn/prefer-dom-node-text-content
  return before.at(-1)?.innerText
}

/**
 * Called with a link to the form that this tab is about to follow, and the
 * page it leads to.
 */
export function rememberLeadTrigger(link: HTMLAnchorElement, target: string) {
  // innerText, not textContent: the header's button carries a short and a
  // long label, one hidden at each width, and only the one shown is wanted.
  const label =
    // eslint-disable-next-line unicorn/prefer-dom-node-text-content
    squash(link.innerText, 100) ||
    squash(link.getAttribute("aria-label"), 100) ||
    squash(link.title, 100)

  const heading = headingBefore(link)

  const stored: StoredTrigger = {
    label,
    location: linkLocation(link),
    ...(heading && { section: squash(heading, 150) }),
    path: window.location.pathname,
    title: squash(document.title, 200),
    target,
    at: Date.now(),
  }

  try {
    sessionStorage.setItem(KEY, JSON.stringify(stored))
  } catch {
    // Storage can be off (a private window, a full quota). The lead still
    // goes out, only without the button.
  }
}

function readTrigger(): LeadTrigger | undefined {
  let stored: Partial<StoredTrigger> | undefined

  try {
    const raw = sessionStorage.getItem(KEY)
    stored = raw ? (JSON.parse(raw) as Partial<StoredTrigger>) : undefined
  } catch {
    return undefined
  }

  if (
    !stored ||
    stored.target !== window.location.pathname ||
    typeof stored.at !== "number" ||
    Date.now() - stored.at > LIFETIME_MS
  ) {
    return undefined
  }

  const { target: _target, at: _at, ...trigger } = stored as StoredTrigger

  return trigger
}

/** What to send with a lead from the page it is being sent from. */
export function readLeadSource(): LeadSource {
  const trigger = readTrigger()

  return {
    path: currentPath(),
    title: squash(document.title, 200),
    ...(trigger && { trigger }),
  }
}

/** Once a lead is sent, its press is spent: the next one starts afresh. */
export function forgetLeadTrigger() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was stored, or nothing can be.
  }
}
