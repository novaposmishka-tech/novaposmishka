"use client"

import type React from "react"
import { useFormContext } from "react-hook-form"

import { AppFormDescription } from "@/components/forms/AppFormDescription"
import { AppFormLabel } from "@/components/forms/AppFormLabel"
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/styles"

type Props = Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "className"
> & {
  readonly name: string
  readonly label?: React.ReactNode
  readonly containerClassName?: string
  readonly fieldClassName?: string
  readonly description?: React.ReactNode
  /** Counts what is typed against `maxLength` in the field's corner. */
  readonly showCount?: boolean
}

export function AppTextArea({
  name,
  label,
  containerClassName,
  fieldClassName,
  description,
  showCount = false,
  ...nativeProps
}: Props) {
  const { control } = useFormContext()

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className={cn(containerClassName)}>
          <AppFormLabel
            fieldState={fieldState}
            label={label}
            required={nativeProps.required}
          />

          {/* The control slot goes on the field itself, so the label, the
              error and its description point at what is typed in rather than
              at the box around it. */}
          <div
            data-slot="textarea-box"
            className="relative flex items-stretch overflow-hidden"
          >
            <FormControl>
              <Textarea
                // The placeholder, the length limit and the rest reached the
                // label alone before, and never the field. Before the field's
                // own props, so a caller cannot unhook react-hook-form.
                {...nativeProps}
                {...field}
                value={field.value ?? ""}
                disabled={field.disabled ?? nativeProps.disabled}
                onChange={field.onChange} // eslint-disable-line react/jsx-handler-names -- react-hook-form API
                className={cn(
                  // The field sizes itself to what is typed, and a word with
                  // no break in it — a link, a run of one letter — would set
                  // its width and push it out of the form. It grows down only.
                  "border-input w-full min-w-0 wrap-anywhere ease-in-out",
                  {
                    "border-red-600": fieldState.invalid,
                  },
                  // Room under the last line for the count.
                  showCount && "pb-8",
                  fieldClassName
                )}
              />
            </FormControl>
            {showCount && nativeProps.maxLength !== undefined && (
              // Read out with the field rather than as text of its own: the
              // limit is in maxLength already.
              <span
                aria-hidden
                data-slot="textarea-count"
                className="pointer-events-none absolute right-5 bottom-3 text-xs tabular-nums"
              >
                {String(field.value ?? "").length}/{nativeProps.maxLength}
              </span>
            )}
          </div>

          <AppFormDescription description={description} />

          <FormMessage />
        </FormItem>
      )}
    />
  )
}
