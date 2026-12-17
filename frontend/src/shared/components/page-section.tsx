import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

// Plain sections sit on the page background; muted ones get a soft wash that fades in and out, so nothing splits.
export type PageSectionTone = "plain" | "muted"

interface PageSectionProps extends ComponentProps<"section"> {
  tone?: PageSectionTone
}

/**
 * Renders a full-width page band whose content is centred in the site's content column.
 *
 * @param props.tone whether the band uses the page background or a soft muted wash
 * @param props.className extra classes for the outer band
 * @param props.children the section content
 */
export function PageSection({ tone = "plain", className, children, ...props }: PageSectionProps) {
  return (
    <section
      className={cn(
        "py-14 sm:py-16",
        tone === "muted" && "via-muted/70 bg-gradient-to-b from-transparent to-transparent",
        className,
      )}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 lg:px-6">{children}</div>
    </section>
  )
}
