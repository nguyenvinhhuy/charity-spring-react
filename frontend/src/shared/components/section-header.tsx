import type { ReactNode } from "react"
import { Link } from "react-router"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface SectionHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  action?: { to: string; label: string }
  align?: "left" | "center"
}

/**
 * Renders a home page section heading with an optional subtitle and a "view all" link aligned to it.
 *
 * @param title the section title
 * @param subtitle an optional line under the title
 * @param action an optional link shown at the end of the heading row
 * @param align whether the heading is left-aligned or centered
 */
export function SectionHeader({ title, subtitle, action, align = "left" }: SectionHeaderProps) {
  const centered = align === "center"
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-3 sm:mb-10",
        centered ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between sm:gap-8",
      )}
    >
      <div className={cn("flex flex-col gap-2", centered ? "max-w-2xl items-center" : "min-w-0 flex-1")}>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
        {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      </div>
      {action && (
        <Link
          to={action.to}
          className="text-primary group inline-flex shrink-0 items-center gap-1 text-sm font-medium hover:underline"
        >
          {action.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  )
}
