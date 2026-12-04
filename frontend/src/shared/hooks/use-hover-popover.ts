import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react"

const CLOSE_DELAY_MS = 150

/** Drives a controlled Radix Popover that opens on mouse hover and on tap. */
export function useHoverPopover() {
  // Radix HoverCard ignores touch, so hover is layered on a Popover, which opens on tap.
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastPointerType = useRef("mouse")

  const cancelClose = useCallback(() => {
    clearTimeout(closeTimer.current)
  }, [])

  useEffect(() => cancelClose, [cancelClose])

  const onOpenChange = useCallback(
    (next: boolean) => {
      cancelClose()
      setOpen(next)
    },
    [cancelClose],
  )

  const hoverProps = {
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse") return
      cancelClose()
      setOpen(true)
    },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse") return
      cancelClose()
      closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS)
    },
  }

  const triggerProps = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      lastPointerType.current = event.pointerType
    },
    // A mouse click on an already hover-opened popover must not toggle it shut; touch and keyboard still toggle.
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (lastPointerType.current !== "mouse") return
      event.preventDefault()
      setOpen(true)
    },
  }

  return { open, onOpenChange, hoverProps, triggerProps }
}
