// Text-entry controls worth landing on; buttons and file pickers are skipped so focus never lands on the close button.
const FIELD_SELECTOR = [
  "input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]):not([disabled])",
  "textarea:not([disabled])",
].join(", ")
// On touch screens a focused field pops up the keyboard, so there the panel itself takes focus.
const FINE_POINTER = "(pointer: fine)"

/**
 * Moves a dialog or popover's initial focus to its first visible text field, or to the panel itself when there is none.
 *
 * @param event the Radix open auto-focus event, whose target is the panel
 */
export function focusFirstField(event: Event): void {
  const panel = event.target
  if (!(panel instanceof HTMLElement)) {
    return
  }
  event.preventDefault()
  const field = window.matchMedia(FINE_POINTER).matches
    ? Array.from(panel.querySelectorAll<HTMLElement>(FIELD_SELECTOR)).find((el) => el.getClientRects().length > 0)
    : undefined
  ;(field ?? panel).focus({ preventScroll: true })
}
