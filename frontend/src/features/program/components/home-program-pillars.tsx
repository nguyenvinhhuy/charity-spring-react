"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ChevronRight, Layers } from "lucide-react"
import { motion } from "motion/react"
import { formatVnd, localized } from "@/app/campaigns/components/campaign-constants"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { ProgramIcon } from "@/features/program/components/program-icon"
import {
  GROUP_ICONS,
  GROUP_TINT_CLASSES,
  PROGRAM_GROUPS,
  groupDescription,
  groupLabel,
  groupPrograms,
} from "@/features/program/constants"
import { useProgramsQuery } from "@/features/program/hooks"
import type { ProgramGroup, ProgramSummary } from "@/features/program/types"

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
      className="hover:bg-muted/70 group flex min-h-12 items-center gap-3 rounded-lg px-2 py-1.5 transition-colors"
    >
      <ProgramIcon icon={program.icon} group={program.programGroup} thumbnailUrl={program.thumbnailUrl} />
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
  const totals = programs.reduce(
    (sum, p) => ({
      raised: sum.raised + p.stats.totalRaised,
      donors: sum.donors + p.stats.donorCount,
      recipients: sum.recipients + p.stats.beneficiaryCount,
    }),
    { raised: 0, donors: 0, recipients: 0 },
  )
  const items = [
    { label: t("programs.stats.raised"), value: formatVnd(totals.raised) },
    { label: t("programs.stats.donors"), value: totals.donors.toLocaleString() },
    { label: t("programs.stats.recipients"), value: totals.recipients.toLocaleString() },
  ]
  return (
    <dl className="mt-auto grid grid-cols-3 gap-2 border-t pt-4">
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
    <Card className="h-full">
      <CardContent className="flex h-full flex-col gap-4">
        <div className="flex items-center gap-3">
          <span
            className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", GROUP_TINT_CLASSES[group])}
          >
            <GroupIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold">{groupLabel(t, group)}</h3>
            <p className="text-muted-foreground text-sm">{groupDescription(t, group)}</p>
          </div>
        </div>
        <div className="flex flex-col">
          {programs.map((program) => (
            <ProgramRow key={program.id} program={program} />
          ))}
        </div>
        {group === "REGULAR" && <GroupTotals programs={programs} />}
        <Link
          to={`/campaigns?group=${group}`}
          className="text-primary mt-auto inline-flex items-center gap-1 text-sm font-medium hover:underline"
        >
          {t("programs.viewGroupCampaigns")}
          <ChevronRight className="size-4" />
        </Link>
      </CardContent>
    </Card>
  )
}

/** Renders the home page section of four program groups with their programs; hidden when none load. */
export function HomeProgramPillars() {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useProgramsQuery()
  if (isError || (!isLoading && (data?.length ?? 0) === 0)) return null
  const grouped = groupPrograms(data ?? [])

  return (
    <section id="programs" className="mx-auto max-w-6xl scroll-mt-20 py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="outline" className="mb-3 flex w-fit items-center gap-2">
            <Layers className="size-3" />
            {t("programs.homeBadge")}
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("programs.homeTitle")}</h2>
          <p className="text-muted-foreground mt-2 max-w-2xl">{t("programs.homeSubtitle")}</p>
        </div>
        <Button variant="ghost" asChild>
          <Link to="/programs">{t("home.viewAll")}</Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : (
        <motion.div
          className="grid gap-6 lg:grid-cols-2"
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
    </section>
  )
}
