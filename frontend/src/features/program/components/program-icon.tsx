import { cn } from "@/lib/utils"
import { Gift } from "lucide-react"
import { GROUP_TINT_CLASSES, PROGRAM_ICONS } from "@/features/program/constants"
import type { ProgramGroup } from "@/features/program/types"

interface ProgramIconProps {
  icon: string
  group: ProgramGroup
  thumbnailUrl: string | null
  // "md" fits a list row, "lg" fits a page header.
  size?: "md" | "lg"
}

// Circle diameter and glyph size for each icon size.
const SIZE_CLASSES = {
  md: { circle: "size-10", glyph: "size-5" },
  lg: { circle: "size-16", glyph: "size-8" },
} as const

/**
 * Renders a program thumbnail as a round image, or the program icon in a tinted circle when it has no thumbnail.
 *
 * @param icon the stored icon key
 * @param group the program group, which sets the tint
 * @param thumbnailUrl the program thumbnail URL, if any
 * @param size the circle size
 */
export function ProgramIcon({ icon, group, thumbnailUrl, size = "md" }: ProgramIconProps) {
  const { circle, glyph } = SIZE_CLASSES[size]
  if (thumbnailUrl) {
    return <img src={thumbnailUrl} alt="" className={cn(circle, "shrink-0 rounded-full object-cover")} />
  }
  const Icon = PROGRAM_ICONS[icon] ?? Gift
  return (
    <span className={cn(circle, "flex shrink-0 items-center justify-center rounded-full", GROUP_TINT_CLASSES[group])}>
      <Icon className={glyph} />
    </span>
  )
}
