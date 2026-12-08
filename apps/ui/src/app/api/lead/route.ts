import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"

import { getEnvVar } from "@/lib/env-vars"
import { isProduction } from "@/lib/general-helpers"
import { logError, logger } from "@/lib/logging"
import { isPhoneNumber } from "@/lib/phone"

/**
 * Receives a consultation request from the site's lead form and forwards it to
 * Telegram, which is what actually gets a human to call the patient back.
 *
 * Telegram is the whole of it: the clinic answers there, so a lead is not
 * copied into the CMS. That keeps one place to look and no second store to
 * keep in step.
 *
 * The bot token never reaches the browser: the form posts here, and only this
 * route (server-side) talks to Telegram.
 */
const leadSchema = z.object({
  name: z.string().trim().max(100).optional(),
  // The same check the form makes; see phone.ts.
  phone: z.string().trim().max(30).refine(isPhoneNumber),
  // Optional: what the visitor wants, or when to call.
  comment: z.string().trim().max(500).optional(),
  // Honeypot: a real person leaves this empty; bots fill every field. It is
  // accepted by the schema on purpose — rejecting it here would answer 400 and
  // tell the bot which field gave it away.
  company: z.string().max(200).optional(),
  // Where the lead came from (lead-source.ts), read apart from the rest by
  // readSource: it is only ever context for the message, and anything off
  // about it drops that part of it, never the lead.
  source: z.unknown().optional(),
})

type Lead = z.infer<typeof leadSchema>

const pageSchema = z.object({
  path: z.string().max(2000),
  title: z.string().trim().max(200),
})

const triggerSchema = pageSchema.extend({
  label: z.string().trim().max(100),
  location: z.string().trim().max(50),
  section: z.string().trim().max(150).optional(),
})

type Page = { url: URL; title: string }

type Trigger = {
  label: string
  location: string
  section?: string
  page: Page
}

/**
 * The longest address put in a message. Past it the query goes: what an ad
 * adds to an address is long and opaque, and the page is what matters.
 */
const MAX_HREF = 600

/**
 * A page of this site, or nothing. Checked on the parsed address, not the
 * string: the parser reads `\` as `/` and drops tabs and newlines, so a path
 * that looks local as written (`/\evil.example`) can still name another host.
 */
function sitePage(
  path: string,
  title: string,
  origin: string
): Page | undefined {
  if (!path.startsWith("/")) {
    return undefined
  }

  let url: URL

  try {
    url = new URL(path, origin)
  } catch {
    return undefined
  }

  if (url.origin !== origin) {
    return undefined
  }

  url.hash = ""

  if (url.href.length > MAX_HREF) {
    url.search = ""
  }

  return { url, title }
}

/**
 * The page and the press, each on its own: an address too odd to link to
 * costs that line, not the other.
 */
function readSource(
  raw: unknown,
  origin: string
): { page?: Page; trigger?: Trigger } {
  const record =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}

  const page = pageSchema.safeParse(record)
  const trigger = triggerSchema.safeParse(record.trigger)

  const sentFrom = page.success
    ? sitePage(page.data.path, page.data.title, origin)
    : undefined
  const pressedOn = trigger.success
    ? sitePage(trigger.data.path, trigger.data.title, origin)
    : undefined

  return {
    ...(sentFrom && { page: sentFrom }),
    ...(trigger.success &&
      pressedOn && {
        trigger: {
          label: trigger.data.label,
          location: trigger.data.location,
          section: trigger.data.section,
          page: pressedOn,
        },
      }),
  }
}

/** Telegram renders HTML — escape anything the user typed. */
const esc = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")

/**
 * The parts of a page a booking link can sit in, as `linkLocation` names them
 * and as the clinic would say them.
 */
const LOCATIONS: Record<string, string> = {
  header: "шапка сайту",
  mobile_menu: "мобільне меню",
  floating_button: "плаваюча кнопка",
  hero: "перший екран",
  services: "блок послуг",
  subservices: "список послуг",
  faq: "часті запитання",
  footer: "футер",
}

function pageLink(page: Page) {
  const text = page.title || page.url.pathname

  return `<a href="${esc(page.url.href)}">${esc(text)}</a>`
}

function describeTrigger(trigger: Trigger | undefined, page?: Page) {
  if (!trigger) {
    return "сам догортав до форми, без кнопки"
  }

  // The header's and the floating button's places say more than the heading
  // of whatever section is under them; elsewhere the section says most.
  const where =
    LOCATIONS[trigger.location] ??
    (trigger.section ? `блок «${esc(trigger.section)}»` : undefined)

  const pressed = [
    trigger.label ? `натиснув «${esc(trigger.label)}»` : "натиснув кнопку",
    where,
  ]
    .filter(Boolean)
    .join(" — ")

  // The form is on every page: a press on another one is worth naming.
  const elsewhere =
    page?.url.pathname === trigger.page.url.pathname
      ? ""
      : `, на сторінці ${pageLink(trigger.page)}`

  return pressed + elsewhere
}

/**
 * The site's own address, for the links in the message: the configured one,
 * not the request's Host header, which a client can set and a proxy can turn
 * into an internal name.
 */
function siteOrigin(requestUrl: string) {
  const configured = getEnvVar("APP_PUBLIC_URL")

  if (configured) {
    try {
      const { origin } = new URL(configured)

      return origin
    } catch {
      // Not an address; fall through to the request's.
    }
  }

  const { origin } = new URL(requestUrl)

  return origin
}

/**
 * Everything that is not production (local, preview, staging) is loud about it:
 * the same bot writes into the same chat, and a test lead that looks real is a
 * phone call to someone who never asked for one.
 */
function testBanner(): string[] {
  if (isProduction()) {
    return []
  }

  // APP_ENV is only ever "testing" or "production"; unset means someone is
  // running the site on their own machine, which is worth saying plainly
  // rather than reporting a missing variable at a reader who cannot fix it.
  const where = getEnvVar("APP_ENV") ?? "локальна розробка"

  return [
    "⚠️ <b>ТЕСТОВЕ ПОВІДОМЛЕННЯ</b> — не реагуйте на нього",
    `<i>Середовище: ${esc(where)}</i>`,
    "",
  ]
}

function buildMessage(lead: Lead, origin: string): string {
  const { page, trigger } = readSource(lead.source, origin)

  // Without the page the form was sent from, "scrolled down by themselves"
  // could not be told from a source that did not come through at all.
  const sourceLines = [
    ...(page ? [`<b>Сторінка:</b> ${pageLink(page)}`] : []),
    ...(page || trigger
      ? [`<b>Як дійшов до форми:</b> ${describeTrigger(trigger, page)}`]
      : []),
  ]

  return [
    ...testBanner(),
    "<b>📩 Нова заявка на консультацію</b>",
    "",
    `<b>Ім'я:</b> ${lead.name ? esc(lead.name) : "—"}`,
    `<b>Телефон:</b> ${esc(lead.phone)}`,
    // Left out when empty: a dash would read as something to look at.
    ...(lead.comment ? [`<b>Коментар:</b> ${esc(lead.comment)}`] : []),
    ...(sourceLines.length > 0 ? ["", ...sourceLines] : []),
  ].join("\n")
}

// A crude per-IP throttle. Enough to stop a form being hammered; it lives in
// process memory, so it resets on deploy and is per-instance — good enough for
// a clinic's lead form, not a substitute for a real rate limiter.
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 5
const hits = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter(
    (time) => now - time < RATE_LIMIT_WINDOW_MS
  )

  if (recent.length >= RATE_LIMIT_MAX) {
    hits.set(ip, recent)

    return true
  }

  recent.push(now)
  hits.set(ip, recent)

  return false
}

/** A malformed body is a 400, not a crash. */
async function readBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim() ??
    "unknown"
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Забагато спроб. Спробуйте за хвилину." },
      { status: 429 }
    )
  }

  const parsed = leadSchema.safeParse(await readBody(request))
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Перевірте заповнені поля." },
      { status: 400 }
    )
  }

  // The honeypot was filled — a bot. Answer 200 so it learns nothing.
  if (parsed.data.company) {
    return NextResponse.json({ ok: true })
  }

  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID

  if (!token || !chatId) {
    logger.error(
      "Telegram is not configured — set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID"
    )

    return NextResponse.json(
      { error: "Форма тимчасово недоступна. Зателефонуйте нам, будь ласка." },
      { status: 503 }
    )
  }

  const message = buildMessage(parsed.data, siteOrigin(request.url))

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    )

    if (!response.ok) {
      throw new Error(
        `Telegram responded ${response.status}: ${await response.text()}`
      )
    }
  } catch (error) {
    logError(error, "Failed to deliver a lead to Telegram")

    return NextResponse.json(
      { error: "Не вдалося надіслати. Спробуйте ще раз або зателефонуйте." },
      { status: 502 }
    )
  }

  return NextResponse.json({ ok: true })
}
