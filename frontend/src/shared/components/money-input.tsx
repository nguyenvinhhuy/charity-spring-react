"use client"

import type { ChangeEvent, ComponentProps } from "react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** Largest accepted amount (just under one trillion VND), so a stray key-mash can't overflow a `long` column. */
const DEFAULT_MAX_AMOUNT = 999_999_999_999

/** Groups digits the Vietnamese way (1.500.000), regardless of the UI language, since the unit is VND. */
const GROUPED = new Intl.NumberFormat("vi-VN")

/**
 * Formats an amount with Vietnamese thousands separators.
 *
 * @param value the amount in VND
 */
function formatMoney(value: number): string {
  return GROUPED.format(value)
}

/**
 * Extracts only the digits of a string.
 *
 * @param text the raw input text
 */
function digitsOf(text: string): string {
  return text.replace(/\D/g, "")
}

interface MoneyInputProps extends Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "type" | "inputMode" | "defaultValue" | "max"
> {
  /** The current amount, or null while the field is empty. */
  value: number | null
  /** Called with the parsed amount (null when emptied) on every edit. */
  onValueChange: (value: number | null) => void
  /** Largest accepted amount; larger input is clamped to it. */
  max?: number
}

/**
 * Renders a VND amount field that groups digits as `1.500.000` while typing and reports a `number | null`.
 *
 * @param value the current amount, or null while empty
 * @param onValueChange called with the parsed amount on every edit
 * @param max the largest accepted amount (larger input is clamped)
 * @param className extra classes for the input
 * @param rest the remaining input props
 */
export function MoneyInput({ value, onValueChange, max = DEFAULT_MAX_AMOUNT, className, ...rest }: MoneyInputProps) {
  /**
   * Re-groups the digits as the user types and keeps the caret next to the same digit.
   *
   * @param event the input change event
   */
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const el = event.target
    const caret = el.selectionStart ?? el.value.length
    const digitsBeforeCaret = digitsOf(el.value.slice(0, caret)).length

    const digits = digitsOf(el.value).replace(/^0+(?=\d)/, "")
    let next = digits === "" ? null : Number(digits)
    if (next != null && next > max) next = max

    const formatted = next == null ? "" : formatMoney(next)
    // Written synchronously so the caret isn't thrown to the end when React later re-applies the same value.
    el.value = formatted
    let position = 0
    let seen = 0
    while (position < formatted.length && seen < digitsBeforeCaret) {
      if (/\d/.test(formatted[position])) seen++
      position++
    }
    el.setSelectionRange(position, position)

    onValueChange(next)
  }

  return (
    <div className="relative">
      <Input
        {...rest}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value == null ? "" : formatMoney(value)}
        onChange={handleChange}
        className={cn("pr-8", className)}
      />
      <span
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm"
      >
        ₫
      </span>
    </div>
  )
}
