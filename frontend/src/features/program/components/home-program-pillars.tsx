"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ChevronRight } from "lucide-react"
import { motion } from "motion/react"
import { formatVnd, localized } from "@/app/campaigns/components/campaign-constants"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { SectionHeader } from "@/shared/components/section-header"
import {
  GROUP_BORDER_TOP_CLASSES,
  GROUP_ICONS,
  GROUP_SOFT_HEADER_CLASSES,
  GROUP_SOFT_ICON_CLASSES,
  PROGRAM_GROUPS,
  groupDescription,
  groupLabel,
  groupPrograms,
  sumProgramStats,
} from "@/features/program/constants"
import { useProgramsQuery } from "@/features/program/hooks"
import type { ProgramGroup, ProgramSummary } from "@/features/program/types"
import { PageSection, type PageSectionTone } from "@/shared/components/page-section"

const SKELETON_COUNT = PROGRAM_GROUPS.length

/**
 * Renders one program as a tappable row with its icon, name, schedule note and an active-campaign dot.
 *
 * @param program the program to show
 */
function ProgramRow({ program }: { program: ProgramSummary }) {
  const { t, i18n } = useTranslation()
  const note = localized(i18n.language, program.scheduleNote ?? "", program.scheduleNoteEn)
  return (
    <Link
      to={`/programs/${program.slug}`}
      className="hover:bg-muted/60 group flex min-h-14 items-center gap-3 px-5 py-2 transition-colors"
    >
      <span className="min-w-0 flex-1">
        <span className="group-hover:text-primary block truncate text-sm font-medium transition-colors">
          {localized(i18n.language, program.name, program.nameEn)}
        </span>
        {note && <span className="text-muted-foreground block truncate text-xs">{note}</span>}
      </span>
      {program.stats.hasActiveCampaign && (
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
          <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
          <span className="max-sm:sr-only">{t("programs.activeBadge")}</span>
        </span>
      )}
      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
    </Link>
  )
}

/**
 * Renders the donation and recipient totals summed over one group of programs.
 *
 * @param programs the programs of one group
 */
function GroupTotals({ programs }: { programs: ProgramSummary[] }) {
  const { t } = useTranslation()
  const totals = sumProgramStats(programs)
  if (totals.raised === 0 && totals.donors === 0 && totals.recipients === 0) return null
  const items = [
    { label: t("programs.stats.raised"), value: formatVnd(totals.raised) },
    { label: t("programs.stats.donors"), value: totals.donors.toLocaleString() },
    { label: t("programs.stats.recipients"), value: totals.recipients.toLocaleString() },
  ]
  return (
    <dl className="bg-muted/40 grid grid-cols-3 gap-2 border-t px-5 py-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-muted-foreground truncate text-xs">{item.label}</dt>
          <dd className="truncate text-sm font-semibold">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Renders one program group as a card with its header, its programs as rows and a link to its campaigns.
 *
 * @param group the program group
 * @param programs the programs of the group in display order
 */
function GroupPillar({ group, programs }: { group: ProgramGroup; programs: ProgramSummary[] }) {
  const { t } = useTranslation()
  const GroupIcon = GROUP_ICONS[group]
  return (
    <Card className={cn("h-full gap-0 overflow-hidden border-t-4 py-0", GROUP_BORDER_TOP_CLASSES[group])}>
      <div className={cn("flex items-center gap-4 px-5 py-5", GROUP_SOFT_HEADER_CLASSES[group])}>
        <GroupIcon className={cn("size-10 shrink-0", GROUP_SOFT_ICON_CLASSES[group])} strokeWidth={1.5} />
        <div className="min-w-0">
          <h3 className="text-2xl font-bold tracking-tight">{groupLabel(t, group)}</h3>
          <p className="text-muted-foreground text-sm">
            {t("programs.groupCount", { count: programs.length })} · {groupDescription(t, group)}
          </p>
        </div>
      </div>
      <div className="divide-border/70 flex flex-col divide-y">
        {programs.map((program) => (
          <ProgramRow key={program.id} program={program} />
        ))}
      </div>
      <div className="mt-auto flex flex-col">
        {group === "REGULAR" && <GroupTotals programs={programs} />}
        <Link
          to={`/campaigns?group=${group}`}
          className="text-primary hover:bg-muted/60 flex items-center justify-between border-t px-5 py-3.5 text-sm font-medium transition-colors"
        >
          {t("programs.viewGroupCampaigns")}
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </Card>
  )
}

/**
 * Renders the home page section of four program groups with their programs; hidden when none load.
 *
 * @param tone whether the section sits on the page background or on a muted band
 */
export function HomeProgramPillars({ tone = "plain" }: { tone?: PageSectionTone }) {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useProgramsQuery()
  if (isError || (!isLoading && (data?.length ?? 0) === 0)) return null
  const grouped = groupPrograms(data ?? [])

  return (
    <PageSection id="programs" tone={tone} className="scroll-mt-16">
      <SectionHeader
        title={t("programs.homeTitle")}
        subtitle={t("programs.homeSubtitle")}
        action={{ to: "/programs", label: t("home.viewAll") }}
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : (
        <motion.div
          className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          initial="hidden"
          whileInView="show"
          viewport={revealOnce}
          variants={staggerChildren}
        >
          {PROGRAM_GROUPS.map((group) => (
            <motion.div key={group} variants={fadeInUp}>
              <GroupPillar group={group} programs={grouped[group]} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </PageSection>
  )
}
