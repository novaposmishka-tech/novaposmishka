"use client"

import Image from "next/image"
import { useState } from "react"

import { LeadForm } from "@/components/elementary/forms/LeadForm"
import {
  type LeadFormStatus,
  LeadFormOutcome,
} from "@/components/elementary/forms/LeadFormOutcome"
import { Typography } from "@/components/typography"
import { cn } from "@/lib/styles"

export type { LeadFormStatus }

/**
 * The call-to-action block: the clinic's pitch on one side, the form on the
 * other.
 *
 * The pitch is what changes once the form has been submitted — the design
 * replaces it with the outcome rather than showing a toast that disappears
 * before anyone reads it. That is why this owns the status and not the form.
 */
export function LeadFormBlock({
  title,
  gdpr,
  phones,
  anchorId,
}: Readonly<{
  /**
   * Put on the heading and fields rather than the whole card, so a "Записатися"
   * link lands where the fields can be seen; see the scroll margins below.
   */
  anchorId?: string
  title?: string | null
  gdpr?: { href?: string; label?: string; newTab?: boolean }
  /** Offered beside the apology when the request could not be sent. */
  phones?: readonly string[]
}>) {
  const [status, setStatus] = useState<LeadFormStatus>("idle")

  return (
    <div
      data-testid="lead-form-block"
      className="bg-brand-gradient text-brand-inverted relative isolate flex flex-col items-center gap-12.5 overflow-hidden rounded-[50px] p-8 lg:gap-12.5 lg:p-12.5 xl:flex-row xl:items-stretch min-[85rem]:gap-25"
    >
      {/* The copy and the form sit in one column, as the design lays them out —
          not side by side. Below 1280 they are centred in the card, as on a
          phone, with no tooth: half of a narrower card left the form pressed
          to one side. From 1280 the column is half the card, the
          tooth the rest, and the copy keeps at least 460 — the heading's two
          lines.

          Once the form has been sent the outcome takes its place, and a link
          to the form lands on this column; until then it lands on the fields
          below. One or the other, never both: the id is the page's. */}
      <div
        {...(status !== "idle" && anchorProps(anchorId))}
        className={cn(
          "flex w-full scroll-mt-2 flex-col items-center gap-7.5 text-center outline-none lg:scroll-mt-21 lg:gap-10 xl:min-w-115 xl:flex-none xl:basis-1/2 xl:items-stretch xl:text-left",
          // The outcome is shorter than the form it replaces, and the card
          // keeps the tooth's height: set in the middle of it, not at the top.
          status !== "idle" && "xl:justify-center"
        )}
      >
        {status !== "idle" && (
          <LeadFormOutcome
            status={status}
            phones={phones}
            // Only a failure has anything to go back to.
            onRetry={status === "failed" ? () => setStatus("idle") : undefined}
          />
        )}

        {/* Hidden rather than unmounted while the outcome shows: a failed send
            keeps what was typed, so going back is a press rather than a retype. */}
        <div hidden={status !== "idle"} className="contents">
          {/* The frame holds the words to 532, however wide the column — the
              width of the fields under them, at every size. */}
          <div className="flex w-full max-w-133 flex-col gap-5">
            {title && (
              // Narrower than the column: the frame breaks the heading after
              // its question — "Маєте запитання?" — and at 532 the next word
              // still fit on the first line. 480 holds the question alone and
              // still takes the whole second line.
              //
              // On a phone the fields are the screen less 94 (gutters and the
              // card's padding), and the longer line, "Почнімо з
              // консультації", is 11.2 times the type size: the type comes
              // down with the screen, from 26, so the heading stays two lines
              // inside them.
              <Typography
                tag="h2"
                className="text-brand-inverted text-balance max-md:text-[length:min(1.625rem,(100vw_-_5.875rem)/11.4)]! lg:max-w-120"
              >
                {title}
              </Typography>
            )}
          </div>

          {/* Where a link to the form lands: the fields and the button, which
              must be on screen together, with as much of the heading above
              them as the screen still holds.

              The fields start 98px into the column on a phone and 142 on a
              desktop. With the button they are 448 tall on a phone,
              466 on a desktop below 1440 where they stand one under another, and
              352 from 1440 where the name and the phone share a row. The
              page's 72px scroll-padding adds to the margin, so the margins
              are counted net of it, each a clamp of three:
              - least: the first field 20px under the header (60 on a phone,
                106 on a desktop, with 24 there);
              - most: the whole card under the header, heading and all, where
                the screen is tall enough;
              - between: as low as keeps the button 16px above the bottom
                (72 + height + 16: 33.5rem, 34.625rem and 27.5rem). svh on the
                phone, so it holds with the browser's bars out.

              Focusable from script alone (tabIndex -1), so a booking link can
              move the keyboard here; see LeadFormLinks. */}
          <div
            {...(status === "idle" && anchorProps(anchorId))}
            className="flex w-full max-w-133 scroll-mt-[clamp(0.5rem,100svh_-_33.5rem,6.625rem)] text-left outline-none lg:scroll-mt-[clamp(3.625rem,100vh_-_34.625rem,14.125rem)] xl:max-w-none min-[90rem]:scroll-mt-[clamp(3.625rem,100vh_-_27.5rem,14.125rem)]"
          >
            <LeadForm gdpr={gdpr} onStatusChange={setStatus} />
          </div>
        </div>
      </div>

      {/* The tooth the design watermarks the card with. A column of its own in
          the frame rather than a backdrop, 519 wide beside the 601 of copy.
          Decorative, so it is hidden from assistive technology and never steals
          a tap. */}
      <Image
        src="/images/tooth-watermark.svg"
        alt=""
        width={519}
        height={504}
        aria-hidden
        // Only from 1280, beside the words, where it is a column of its own.
        // Below that the card is the words and the form alone.
        className="pointer-events-none hidden object-contain xl:block xl:h-full xl:w-auto xl:min-w-0 xl:flex-1"
      />
    </div>
  )
}

/** The id a booking link points at, and the focus it can move there. */
function anchorProps(anchorId: string | undefined) {
  return anchorId ? { id: anchorId, tabIndex: -1 } : {}
}

LeadFormBlock.displayName = "LeadFormBlock"

export default LeadFormBlock
