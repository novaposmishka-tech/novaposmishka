"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSyncExternalStore } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import AppLink from "@/components/elementary/AppLink"
import { AppField } from "@/components/forms/AppField"
import { AppForm } from "@/components/forms/AppForm"
import { AppTextArea } from "@/components/forms/AppTextArea"
import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"
import { readError } from "@/lib/http"
import { forgetLeadTrigger, readLeadSource } from "@/lib/lead-source"
import { isPhoneNumber, keepPhoneCharacters } from "@/lib/phone"
import { cn } from "@/lib/styles"

/**
 * The contacts card Safari puts in a name field, and the key it puts in a
 * credentials field, ignore the colour scheme the fields are given: each is a
 * mask filled with a black background — a black mark on this form's dark pill.
 * The background is the one thing that can be set, so it is set white.
 *
 * Inline rather than in a stylesheet because the build drops these rules from
 * one — as a Tailwind variant and as plain CSS in globals.css alike — while
 * keeping the other `-webkit-` pseudo-elements. One rule per pseudo-element: a
 * browser that does not know one drops every selector in the same rule.
 */
const SAFARI_AUTOFILL_MARKS = `
.lead-form-on-dark input::-webkit-contacts-auto-fill-button { background-color: white; }
.lead-form-on-dark input::-webkit-credentials-auto-fill-button { background-color: white; }
`

/**
 * The comment's scrollbar. The browser's own is a grey slab with arrows on
 * this card; this is a thin bar in the text's white at a quarter, no arrows.
 *
 * Chrome and Safari take the `-webkit-` rules, which alone can drop the arrows;
 * Chrome ignores them once the standard properties are set, so those are kept
 * to Firefox, which knows nothing else. Inline beside the autofill marks, and
 * for the same reason.
 */
const COMMENT_SCROLLBAR = `
.lead-form-on-dark textarea::-webkit-scrollbar { width: 6px; }
.lead-form-on-dark textarea::-webkit-scrollbar-track { background: transparent; }
.lead-form-on-dark textarea::-webkit-scrollbar-thumb { background: rgb(255 255 255 / 0.25); border-radius: 3px; }
.lead-form-on-dark textarea::-webkit-scrollbar-button { display: none; }
@supports (-moz-appearance: none) {
  .lead-form-on-dark textarea { scrollbar-width: thin; scrollbar-color: rgb(255 255 255 / 0.25) transparent; }
}
`

/**
 * Posts to /API/lead, which forwards the request to Telegram and stores it in
 * Strapi. The form never talks to Strapi directly — the bot token and the API
 * token both stay server-side.
 */
export function LeadForm({
  gdpr,
  onStatusChange,
}: Readonly<{
  gdpr?: { href?: string; label?: string; newTab?: boolean }
  /** The block around the form shows the outcome; see LeadFormBlock. */
  onStatusChange?: (status: "idle" | "sent" | "failed") => void
}>) {
  const t = useTranslations("leadForm")

  // Until React has taken over the form, a submit button is just a button the
  // browser acts on itself — which navigates away with the phone number in the
  // query string and loses the lead. Inert until then.
  //
  // useSyncExternalStore rather than an effect: it reads false on the server
  // and true on the client with no extra state write, which is exactly the
  // question being asked.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )

  const form = useForm<z.infer<FormSchemaType>>({
    resolver: zodResolver(LeadFormSchema),
    // Checked on sending, then as the field is corrected. Not on leaving a
    // field: the error then appears on the press that leaves it, pushes the
    // fields below down under the pointer, and a click on the next label
    // lands on nothing.
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { name: "", phone: "", comment: "", company: "" },
  })

  const onSubmit = async (values: z.infer<FormSchemaType>) => {
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The page and the button that led here go with it, for the clinic's
        // message; see lead-source.ts.
        body: JSON.stringify({ ...values, source: readLeadSource() }),
      })

      if (!response.ok) {
        const body = await readError(response)
        throw new Error(body.error ?? t("error"))
      }

      forgetLeadTrigger()
      form.reset()
      onStatusChange?.("sent")
      // The clinic's main conversion, under GA4's own name for it.
      trackEvent("generate_lead", { form_location: "footer" })
    } catch (caught) {
      onStatusChange?.("failed")
      toast.error(caught instanceof Error ? caught.message : t("error"))
    }
  }

  return (
    <div className="flex w-full flex-col">
      <style href="lead-form-safari-autofill" precedence="default">
        {SAFARI_AUTOFILL_MARKS + COMMENT_SCROLLBAR}
      </style>
      <AppForm
        form={form}
        onSubmit={onSubmit}
        id={leadFormName}
        // The frame gives this form its own shape, and it is the only one that
        // sits on the dark card: a 54px pill on white at a tenth of a twentieth,
        // its label above it in the card's own ink. Scoped here rather than in
        // the shared field, which every light form on the site still uses.
        className={cn(
          "w-full [&_fieldset]:space-y-7.5",
          "[&_label]:text-brand-inverted [&_label]:text-sm/5 [&_label]:font-normal lg:[&_label]:text-base/5.5",
          // A hairline of teal once the field is being used, as the frame
          // draws a field that has something in it — transparent otherwise, so
          // the pill keeps its height either way.
          "[&_input]:text-brand-inverted [&_input]:h-12.5 [&_input]:rounded-[60px] [&_input]:border [&_input]:border-transparent [&_input]:bg-white/5 [&_input]:px-3.75 [&_input]:text-sm/5 lg:[&_input]:h-13.5 lg:[&_input]:text-lg/6.25",
          "[&_input:focus]:border-brand-teal [&_input:not(:placeholder-shown)]:border-brand-teal",
          // A field with an error is outlined in the error's colour, typed
          // in or not — over the teal of a field in use.
          "[&_input[aria-invalid=true]]:border-destructive!",
          // The shared field halos itself on focus with a 3px ring, which on
          // this dark card reads as a pale smear around the pill. The frame
          // marks a field in use with the hairline above and nothing else, and
          // that hairline is what shows the focus.
          "[&_input]:shadow-none [&_input:focus-visible]:ring-0",
          // The mark at the right of a filled-in field is the browser's own
          // autofill affordance, not ours, and it cannot be coloured directly.
          // What it does follow is the field's colour scheme: told the field is
          // dark, the browser draws its mark light instead of black.
          "[&_input]:[color-scheme:dark]",
          // Safari's own ignores it; see SAFARI_AUTOFILL_MARKS above.
          "lead-form-on-dark",
          "[&_input]:placeholder:text-brand-muted",
          // The comment is the same field grown to a box: the pill's fill,
          // hairline and type, with corners rounded to suit a taller shape.
          // A fixed three lines with a strip under them for the count in the
          // corner: a longer comment scrolls inside the field rather than
          // growing it and pushing the button down.
          //
          // The box around the textarea draws the field, and the textarea is
          // only the lines above the strip — drawn on the textarea itself,
          // scrolled text would pass under the count.
          "[&_[data-slot=textarea-box]]:h-28 [&_[data-slot=textarea-box]]:rounded-[20px] [&_[data-slot=textarea-box]]:border [&_[data-slot=textarea-box]]:border-transparent [&_[data-slot=textarea-box]]:bg-white/5 [&_[data-slot=textarea-box]]:pb-9 lg:[&_[data-slot=textarea-box]]:h-32",
          "[&_[data-slot=textarea-box]:has(textarea:focus)]:border-brand-teal [&_[data-slot=textarea-box]:has(textarea:not(:placeholder-shown))]:border-brand-teal",
          "[&_textarea]:text-brand-inverted [&_textarea]:field-sizing-fixed [&_textarea]:min-h-0 [&_textarea]:resize-none [&_textarea]:overflow-y-auto [&_textarea]:rounded-none [&_textarea]:border-0 [&_textarea]:bg-transparent [&_textarea]:pb-0 [&_textarea]:pl-3.75 [&_textarea]:text-sm/5 lg:[&_textarea]:pl-5 lg:[&_textarea]:text-lg/6.25",
          "[&_textarea]:scheme-dark [&_textarea]:shadow-none [&_textarea:focus-visible]:ring-0",
          // The scrollbar (see COMMENT_SCROLLBAR) held off the box's rounded
          // edge: the 8 of margin comes out of the padding, so the text stays
          // where it was.
          "[&_textarea]:mt-2 [&_textarea]:mr-2 [&_textarea]:pt-1.5 [&_textarea]:pr-1.75 lg:[&_textarea]:pr-3",
          "[&_textarea]:placeholder:text-brand-muted",
          // An error takes one line in the 30 already left between a field
          // and the next, set there rather than in the flow: it moves
          // nothing, so the form keeps its height and the next label stays
          // under the pointer.
          "[&_[id$=-form-item-message]]:absolute [&_[id$=-form-item-message]]:top-full [&_[id$=-form-item-message]]:left-0 [&_[id$=-form-item-message]]:mt-1.5 [&_[id$=-form-item-message]]:max-w-full [&_[id$=-form-item-message]]:truncate [&_[id$=-form-item-message]]:text-xs/4",
          // The count in the comment's corner: quiet, in the placeholder's
          // grey.
          "[&_[data-slot=textarea-count]]:text-brand-muted"
        )}
      >
        {/* Side by side from 1440, where half the card still leaves each 290
            for its placeholder and the comment takes the row under them
            whole; one under another below that. */}
        <div className="grid grid-cols-1 gap-x-6 gap-y-7.5 min-[90rem]:grid-cols-2">
          <AppField
            name="name"
            type="text"
            autoComplete="name"
            label={t("name")}
            placeholder={t("namePlaceholder")}
            containerClassName={FIELD}
          />
          <AppField
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            label={t("phone")}
            placeholder={t("phonePlaceholder")}
            sanitize={keepPhoneCharacters}
            containerClassName={FIELD}
          />
        </div>
        {/* Optional: what the visitor wants, or when to call. Goes to the
            clinic's Telegram message with the rest. */}
        <AppTextArea
          name="comment"
          rows={3}
          maxLength={COMMENT_MAX}
          showCount
          // "(Optional)" inside the label, in the placeholder's grey: part of
          // the field's name, and a press on it reaches the field too.
          label={
            <>
              {t("comment")}
              <span className="text-brand-muted">({t("optional")})</span>
            </>
          }
          placeholder={t("commentPlaceholder")}
          containerClassName={FIELD}
        />

        {/* Honeypot — hidden from people, irresistible to bots. */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="absolute left-[-9999px] size-0 opacity-0"
          {...form.register("company")}
        />

        {/* The frame leaves 50 between the last field and the button on a
            phone; the desktop layout with the comment, 30. */}
        <div className="mt-12.5! flex w-full flex-col gap-4 lg:mt-7.5!">
          {gdpr?.href && (
            <div className="mt-5 flex flex-col items-center sm:flex-row">
              <p>{t("gdpr")}</p>
              <AppLink
                openInNewTab={gdpr.newTab}
                className="text-brand-teal p-0 pl-1 font-medium underline"
                href={gdpr.href}
              >
                {gdpr.label || t("gdprLink")}
              </AppLink>
            </div>
          )}

          {/* Inside the form, not linked to it by a `form` attribute: with the
              button outside, Firefox and WebKit submitted natively and
              navigated away with the phone number in the query string instead
              of posting it. Chromium happened to work, which is why it went
              unnoticed.

              The form always sits on the dark brand gradient, whose last stop
              is the same colour as the primary button — a default button would
              go invisible against the bottom of the card. Secondary inverts it. */}
          <Button
            type={hydrated ? "submit" : "button"}
            variant="secondary"
            // White, with the label in ink and the arrow after it — the frame's
            // button for the dark card.
            // White with the label in ink, turning teal under the pointer —
            // the frame's pair for a button on the dark card.
            className="text-brand-ink hover:bg-brand-teal hover:text-brand-inverted h-10.5 w-full gap-2 rounded-[30px] bg-white px-5 text-base/5.5 font-semibold lg:h-12.5 lg:px-7.5 xl:w-fit"
            isLoading={form.formState.isSubmitting}
            data-hydrated={hydrated || undefined}
          >
            {t("submit")}
            <ArrowRight aria-hidden className="size-5" />
          </Button>
        </div>
      </AppForm>
    </div>
  )
}

/** The value never changes after mount, so there is nothing to subscribe to. */
const unsubscribe = () => {}
const subscribeToNothing = () => unsubscribe

/**
 * Each field's frame: the error is placed under it (see the form's classes),
 * and the space the item sets before its last child — the error, once there is
 * one — is taken off, or the field would still move down 8 for it.
 */
const FIELD = "relative gap-2.5 [&>:has(+[id$=-form-item-message])]:mb-0"

/** As long as the server takes; see the lead route. */
const COMMENT_MAX = 500

const LeadFormSchema = z.object({
  name: z.string().optional(),
  // The message names what a number may hold; see useTranslatedZod.
  phone: z.string().refine(isPhoneNumber, { params: { type: "phoneNumber" } }),
  comment: z.string().max(COMMENT_MAX).optional(),
  company: z.string().optional(),
})

type FormSchemaType = typeof LeadFormSchema

export const leadFormName = "leadForm"
