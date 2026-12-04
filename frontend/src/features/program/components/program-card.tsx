"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ChevronRight } from "lucide-react"
import { formatVnd, localized } from "@/app/campaigns/components/campaign-constants"
import { Card, CardContent } from "@/components/ui/card"
import { ProgramIcon } from "@/features/program/components/program-icon"
import type { ProgramSummary } from "@/features/program/types"

/**
 * Renders one program as a card for the programs page, with its summary and headline figures.
 *
 * @param program the program to show
 */
export function ProgramCard({ program }: { program: ProgramSummary }) {
  const { t, i18n } = useTranslation()
  const note = localized(i18n.language, program.scheduleNote ?? "", program.scheduleNoteEn)
  const summary = localized(i18n.language, program.summary ?? "", program.summaryEn)
  return (
    <Link to={`/programs/${program.slug}`} className="group h-full">
      <Card className="h-full transition-all hover:-translate-y-1 hover:shadow-lg">
        <CardContent className="flex h-full flex-col gap-3">
          <div className="flex items-center gap-3">
            <ProgramIcon icon={program.icon} group={program.programGroup} thumbnailUrl={program.thumbnailUrl} />
            <div className="min-w-0 flex-1">
              <h3 className="group-hover:text-primary line-clamp-2 font-semibold transition-colors">
                {localized(i18n.language, program.name, program.nameEn)}
              </h3>
              {note && <p className="text-muted-foreground truncate text-xs">{note}</p>}
            </div>
            <ChevronRight className="text-muted-foreground size-4 shrink-0" />
          </div>
          {summary && <p className="text-muted-foreground line-clamp-3 text-sm">{summary}</p>}
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-xs">
            <span className="font-medium">{formatVnd(program.stats.totalRaised)}</span>
            <span className="text-muted-foreground">
              {t("programs.campaignCount", { count: program.stats.campaignCount })}
            </span>
            {program.stats.hasActiveCampaign && (
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                {t("programs.activeBadge")}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
