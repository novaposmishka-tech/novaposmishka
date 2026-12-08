"use client"

import type React from "react"
import { useFormContext } from "react-hook-form"

import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/styles"

import { AppFormDescription } from "./AppFormDescription"
import { AppFormLabel } from "./AppFormLabel"

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> & {
  readonly name: string
  readonly label?: React.ReactNode
  readonly endAdornment?: React.ReactNode
  readonly containerClassName?: string
  readonly fieldClassName?: string
  readonly description?: React.ReactNode
  /** Cleans what is typed or pasted before the form sees it. */
  readonly sanitize?: (value: string) => string
}

export function AppField({
  name,
  label,
  endAdornment,
  containerClassName,
  fieldClassName,
  description,
  sanitize,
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

          {/* The control slot goes on the input itself: on the box around
              it, the label pointed at the box, and a click on it went
              nowhere. */}
          <div className="relative flex items-stretch overflow-hidden">
            <FormControl>
              <Input
                {...field}
                {...nativeProps}
                value={field.value ?? ""}
                onChange={(event) => {
                  const value = event.target.value
                  if (nativeProps.type === "number") {
                    field.onChange(Number(value))
                  } else {
                    const clean = sanitize ? sanitize(value) : value
                    field.onChange(clean)

                    // A dropped character would otherwise send the caret to
                    // the end, and the next keys would land there rather than
                    // where the reader was typing.
                    if (clean !== value) {
                      const input = event.target
                      const caret =
                        (input.selectionStart ?? value.length) -
                        (value.length - clean.length)
                      requestAnimationFrame(() =>
                        input.setSelectionRange(caret, caret)
                      )
                    }
                  }
                }}
                className={cn(
                  "w-full",
                  {
                    "border-red-600": fieldState.invalid,
                    "rounded-md border": !endAdornment,
                    "rounded-l-md border-y border-l": !!endAdornment,
                  },
                  fieldClassName
                )}
              />
            </FormControl>
            {endAdornment && (
              <div
                className={cn(
                  "flex items-center rounded-r-md border bg-gray-100 px-2",
                  {
                    "border-y-red-600 border-r-red-600 text-red-600":
                      fieldState.invalid,
                    "border-gray-100": !fieldState.invalid,
                  }
                )}
              >
                {endAdornment}
              </div>
            )}
          </div>

          <AppFormDescription description={description} />

          <FormMessage />
        </FormItem>
      )}
    />
  )
}
