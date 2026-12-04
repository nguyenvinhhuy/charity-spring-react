import type { TFunction } from "i18next"
import {
  Building2,
  CalendarDays,
  Droplets,
  Flower2,
  Gift,
  GraduationCap,
  HandHeart,
  House,
  Moon,
  PartyPopper,
  Repeat,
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
  REGULAR: Repeat,
  ANNUAL: CalendarDays,
  LONG_TERM: Building2,
  BUDDHIST: Flower2,
}

// Tailwind classes tinting a group's icon circle: three in the primary color and the Buddhist group in lotus pink.
export const GROUP_TINT_CLASSES: Record<ProgramGroup, string> = {
  REGULAR: "bg-primary/10 text-primary",
  ANNUAL: "bg-primary/10 text-primary",
  LONG_TERM: "bg-primary/10 text-primary",
  BUDDHIST: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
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
 * Splits programs into their groups, keeping each group's display order.
 *
 * @param programs the programs to split
 */
export function groupPrograms(programs: ProgramSummary[]): Record<ProgramGroup, ProgramSummary[]> {
  const grouped: Record<ProgramGroup, ProgramSummary[]> = { REGULAR: [], ANNUAL: [], LONG_TERM: [], BUDDHIST: [] }
  for (const program of programs) grouped[program.programGroup].push(program)
  return grouped
}
