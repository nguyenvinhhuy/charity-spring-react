import type { TFunction } from "i18next"
import {
  CalendarHeart,
  Droplets,
  Flower2,
  Gift,
  GraduationCap,
  HandHeart,
  House,
  Moon,
  PartyPopper,
  Snowflake,
  Soup,
  Sparkles,
  Sprout,
  Sun,
  Zap,
  type LucideIcon,
} from "lucide-react"
import type { ProgramGroup, ProgramSummary } from "@/features/program/types"

// The groups in the order they are shown everywhere.
export const PROGRAM_GROUPS: ProgramGroup[] = ["REGULAR", "ANNUAL", "LONG_TERM", "BUDDHIST"]

// The fixed icon set an admin picks from; the stored key maps to one of these components.
export const PROGRAM_ICONS: Record<string, LucideIcon> = {
  "graduation-cap": GraduationCap,
  "hand-heart": HandHeart,
  soup: Soup,
  sparkles: Sparkles,
  "party-popper": PartyPopper,
  moon: Moon,
  snowflake: Snowflake,
  house: House,
  zap: Zap,
  droplets: Droplets,
  sprout: Sprout,
  "flower-2": Flower2,
  sun: Sun,
  gift: Gift,
}

// The icon each group shows in its header.
export const GROUP_ICONS: Record<ProgramGroup, LucideIcon> = {
  REGULAR: HandHeart,
  ANNUAL: CalendarHeart,
  LONG_TERM: House,
  BUDDHIST: Flower2,
}

// Solid header colors of a group card (green, blue, orange, yellow), softened; yellow keeps its chroma so it stays clean.
export const GROUP_HEADER_CLASSES: Record<ProgramGroup, string> = {
  REGULAR: "bg-[oklch(0.68_0.11_152)] text-white",
  ANNUAL: "bg-[oklch(0.66_0.13_256)] text-white",
  LONG_TERM: "bg-[oklch(0.72_0.14_50)] text-white",
  BUDDHIST: "bg-[oklch(0.93_0.14_100)] text-yellow-950",
}

// Soft header of a group card on the home page: a light tint of the group hue, so four colours sit calmly side by side.
export const GROUP_SOFT_HEADER_CLASSES: Record<ProgramGroup, string> = {
  REGULAR: "bg-[oklch(0.68_0.11_152/0.12)]",
  ANNUAL: "bg-[oklch(0.66_0.13_256/0.12)]",
  LONG_TERM: "bg-[oklch(0.72_0.14_50/0.13)]",
  BUDDHIST: "bg-[oklch(0.86_0.17_95/0.22)]",
}

// Icon colour on a soft group header, deep enough for contrast on its tint in both themes.
export const GROUP_SOFT_ICON_CLASSES: Record<ProgramGroup, string> = {
  REGULAR: "text-[oklch(0.5_0.12_152)] dark:text-[oklch(0.78_0.13_152)]",
  ANNUAL: "text-[oklch(0.5_0.15_256)] dark:text-[oklch(0.76_0.12_256)]",
  LONG_TERM: "text-[oklch(0.58_0.16_50)] dark:text-[oklch(0.8_0.13_50)]",
  BUDDHIST: "text-[oklch(0.58_0.13_85)] dark:text-[oklch(0.86_0.15_95)]",
}

// Solid dot / thin accent colors of a group, used on chips; yellow is deeper so a small dot still shows on white.
export const GROUP_DOT_CLASSES: Record<ProgramGroup, string> = {
  REGULAR: "bg-[oklch(0.68_0.11_152)]",
  ANNUAL: "bg-[oklch(0.66_0.13_256)]",
  LONG_TERM: "bg-[oklch(0.72_0.14_50)]",
  BUDDHIST: "bg-[oklch(0.86_0.17_95)]",
}

// Top border of a group's cards.
export const GROUP_BORDER_TOP_CLASSES: Record<ProgramGroup, string> = {
  REGULAR: "border-t-[oklch(0.68_0.11_152)]",
  ANNUAL: "border-t-[oklch(0.66_0.13_256)]",
  LONG_TERM: "border-t-[oklch(0.72_0.14_50)]",
  BUDDHIST: "border-t-[oklch(0.86_0.17_95)]",
}

// Tailwind classes tinting a group's small icon circle, same hues as the header.
export const GROUP_TINT_CLASSES: Record<ProgramGroup, string> = {
  REGULAR: "bg-primary/10 text-primary",
  ANNUAL: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  LONG_TERM: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  BUDDHIST: "bg-yellow-400/20 text-yellow-700 dark:text-yellow-400",
}

/**
 * Returns the localized name of a program group.
 *
 * @param t the translation function
 * @param group the program group
 */
export function groupLabel(t: TFunction, group: ProgramGroup): string {
  return t(`programs.group.${group}`)
}

/**
 * Returns the localized one-line description of a program group.
 *
 * @param t the translation function
 * @param group the program group
 */
export function groupDescription(t: TFunction, group: ProgramGroup): string {
  return t(`programs.groupDescription.${group}`)
}

/**
 * Sums the raised amount, donors and recipients over a list of programs.
 *
 * @param programs the programs to sum, usually one group
 */
export function sumProgramStats(programs: ProgramSummary[]): { raised: number; donors: number; recipients: number } {
  return programs.reduce(
    (sum, p) => ({
      raised: sum.raised + p.stats.totalRaised,
      donors: sum.donors + p.stats.donorCount,
      recipients: sum.recipients + p.stats.beneficiaryCount,
    }),
    { raised: 0, donors: 0, recipients: 0 },
  )
}

/**
 * Splits programs into their groups, keeping each group's display order.
 *
 * @param programs the programs to split
 */
export function groupPrograms(programs: ProgramSummary[]): Record<ProgramGroup, ProgramSummary[]> {
  const grouped: Record<ProgramGroup, ProgramSummary[]> = { REGULAR: [], ANNUAL: [], LONG_TERM: [], BUDDHIST: [] }
  for (const program of programs) grouped[program.programGroup].push(program)
  return grouped
}
