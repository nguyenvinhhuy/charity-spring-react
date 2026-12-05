"use client"

import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { formatVnd } from "@/app/campaigns/components/campaign-constants"
import { PublicLayout } from "@/components/layouts/public-layout"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { ProgramCard } from "@/features/program/components/program-card"
import {
  GROUP_DOT_CLASSES,
  GROUP_HEADER_CLASSES,
  GROUP_ICONS,
  PROGRAM_GROUPS,
  groupDescription,
  groupLabel,
  groupPrograms,
  sumProgramStats,
} from "@/features/program/constants"
import { useProgramsQuery } from "@/features/program/hooks"
import type { ProgramGroup, ProgramSummary } from "@/features/program/types"

const SKELETON_COUNT = 6
// Top offset (px) of the sticky tab bar: the 64px site header plus the tab bar's own height.
const SPY_TOP_OFFSET = 136
// Programs per group at which a 2-column grid avoids an orphan card in the last row.
const TWO_COLUMN_COUNT = 4

/**
 * Returns the grid column classes for a group so its last row is never a single orphan card.
 *
 * @param count how many programs the group has
 */
function gridClasses(count: number): string {
  return count === TWO_COLUMN_COUNT ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"
}

/**
 * Tracks which group section is currently under the sticky tab bar while the page scrolls.
 *
 * @param groups the groups whose sections are on the page
 */
function useActiveGroup(groups: ProgramGroup[]): ProgramGroup | null {
  const [active, setActive] = useState<ProgramGroup | null>(null)
  const key = groups.join(",")

  useEffect(() => {
    if (!key) return
    /** Picks the last section whose top has scrolled past the sticky bar. */
    const update = () => {
      let current: ProgramGroup | null = null
      for (const group of key.split(",") as ProgramGroup[]) {
        const el = document.getElementById(`group-${group}`)
        if (el && el.getBoundingClientRect().top <= SPY_TOP_OFFSET + 8) current = group
      }
      setActive(current)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [key])

  return active
}

/**
 * Renders the sticky bar of group tabs that jumps to a group and highlights the one in view.
 *
 * @param groups the groups to show, in display order
 * @param grouped the programs of every group, used for the counts
 * @param active the group currently in view
 */
function GroupTabs({
  groups,
  grouped,
  active,
}: {
  groups: ProgramGroup[]
  grouped: Record<ProgramGroup, ProgramSummary[]>
  active: ProgramGroup | null
}) {
  const { t } = useTranslation()

  /**
   * Scrolls smoothly to a group's section.
   *
   * @param group the group to jump to
   */
  const jump = (group: ProgramGroup) => {
    document.getElementById(`group-${group}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <nav
      className="bg-background/95 sticky top-16 z-30 -mx-4 border-b px-4 py-2.5 backdrop-blur lg:-mx-6 lg:px-6"
      aria-label={t("programs.title")}
    >
      <div className="flex gap-2 overflow-x-auto">
        {groups.map((group) => {
          const Icon = GROUP_ICONS[group]
          const selected = (active ?? groups[0]) === group
          return (
            <button
              key={group}
              type="button"
              onClick={() => jump(group)}
              aria-current={selected ? "true" : undefined}
              className={cn(
                "flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
                selected ? cn("border-transparent", GROUP_HEADER_CLASSES[group]) : "hover:bg-muted bg-background",
              )}
            >
              {selected ? (
                <Icon className="size-4" />
              ) : (
                <span className={cn("size-2.5 rounded-full", GROUP_DOT_CLASSES[group])} aria-hidden="true" />
              )}
              {groupLabel(t, group)}
              <span className={cn("text-xs", selected ? "opacity-80" : "text-muted-foreground")}>
                {grouped[group].length}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/**
 * Renders the colored strip that opens a group section, with its description and summed totals.
 *
 * @param group the program group
 * @param programs the programs of the group
 */
function GroupStrip({ group, programs }: { group: ProgramGroup; programs: ProgramSummary[] }) {
  const { t } = useTranslation()
  const Icon = GROUP_ICONS[group]
  const totals = sumProgramStats(programs)
  const figures = [
    totals.raised > 0 ? { label: t("programs.stats.raised"), value: formatVnd(totals.raised) } : null,
    totals.donors > 0 ? { label: t("programs.stats.donors"), value: totals.donors.toLocaleString() } : null,
    totals.recipients > 0 ? { label: t("programs.stats.recipients"), value: totals.recipients.toLocaleString() } : null,
  ].filter((f) => f !== null)

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8",
        GROUP_HEADER_CLASSES[group],
      )}
    >
      <div className="flex min-w-0 items-center gap-4">
        <Icon className="size-10 shrink-0 opacity-90" strokeWidth={1.5} />
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-tight">{groupLabel(t, group)}</h2>
          <p className="text-sm opacity-85">
            {t("programs.groupCount", { count: programs.length })} · {groupDescription(t, group)}
          </p>
        </div>
      </div>
      {figures.length > 0 && (
        <dl className="flex shrink-0 flex-wrap gap-x-6 gap-y-2">
          {figures.map((f) => (
            <div key={f.label}>
              <dt className="text-xs opacity-80">{f.label}</dt>
              <dd className="text-lg font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

/** Renders the public programs page: sticky group tabs, then every group as a colored strip over its program cards. */
export default function ProgramsPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useProgramsQuery()
  const grouped = groupPrograms(data ?? [])
  const groups = PROGRAM_GROUPS.filter((group) => grouped[group].length > 0)
  const active = useActiveGroup(groups)

  return (
    <PublicLayout title={t("programs.title")} description={t("programs.description")}>
      <div className="flex flex-col gap-8">
        {groups.length > 0 && <GroupTabs groups={groups} grouped={grouped} active={active} />}

        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        )}

        {groups.map((group) => (
          <section key={group} id={`group-${group}`} className="flex scroll-mt-36 flex-col gap-5">
            <GroupStrip group={group} programs={grouped[group]} />
            <div className={cn("grid grid-cols-1 gap-5", gridClasses(grouped[group].length))}>
              {grouped[group].map((program) => (
                <ProgramCard key={program.id} program={program} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </PublicLayout>
  )
}
