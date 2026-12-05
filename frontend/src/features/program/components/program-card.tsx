"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, CalendarClock, Gift } from "lucide-react"
import { formatVnd, localized } from "@/app/campaigns/components/campaign-constants"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { GROUP_BORDER_TOP_CLASSES, GROUP_TINT_CLASSES, PROGRAM_ICONS } from "@/features/program/constants"
import type { ProgramSummary } from "@/features/program/types"

/**
 * Renders one program as a card with a group-colored top edge, a large icon, its summary and a footer status.
 *
 * @param program the program to show
 */
export function ProgramCard({ program }: { program: ProgramSummary }) {
  const { t, i18n } = useTranslation()
  const note = localized(i18n.language, program.scheduleNote ?? "", program.scheduleNoteEn)
  const summary = localized(i18n.language, program.summary ?? "", program.summaryEn)
  const Icon = PROGRAM_ICONS[program.icon] ?? Gift
  const { totalRaised, campaignCount, hasActiveCampaign } = program.stats
  const figures = [
    totalRaised > 0 ? formatVnd(totalRaised) : null,
    campaignCount > 0 ? t("programs.campaignCount", { count: campaignCount }) : null,
  ].filter(Boolean)

  return (
    <Link to={`/programs/${program.slug}`} className="group h-full">
      <Card
        className={cn(
          "h-full gap-0 overflow-hidden border-t-4 py-0 transition-all hover:-translate-y-1 hover:shadow-lg",
          GROUP_BORDER_TOP_CLASSES[program.programGroup],
        )}
      >
        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-start gap-4">
            {program.thumbnailUrl ? (
              <img src={program.thumbnailUrl} alt="" className="size-14 shrink-0 rounded-2xl object-cover" />
            ) : (
              <span
                className={cn(
                  "flex size-14 shrink-0 items-center justify-center rounded-2xl",
                  GROUP_TINT_CLASSES[program.programGroup],
                )}
              >
                <Icon className="size-7" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="group-hover:text-primary line-clamp-2 text-lg leading-snug font-semibold transition-colors">
                {localized(i18n.language, program.name, program.nameEn)}
              </h3>
              {note && (
                <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-xs">
                  <CalendarClock className="size-3.5 shrink-0" />
                  <span className="truncate">{note}</span>
                </p>
              )}
            </div>
          </div>
          {summary && <p className="text-muted-foreground line-clamp-2 text-sm">{summary}</p>}
        </div>
        <div className="flex items-center justify-between gap-3 border-t px-5 py-3 text-sm">
          {hasActiveCampaign ? (
            <span className="flex items-center gap-2 font-medium text-emerald-600 dark:text-emerald-400">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              {t("programs.activeBadge")}
            </span>
          ) : (
            <span className="text-muted-foreground truncate">{figures.join(" · ") || t("programs.viewDetail")}</span>
          )}
          <ArrowRight className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-all group-hover:translate-x-0.5" />
        </div>
      </Card>
    </Link>
  )
}
