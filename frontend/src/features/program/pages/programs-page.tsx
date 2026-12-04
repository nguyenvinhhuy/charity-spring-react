"use client"

import { useTranslation } from "react-i18next"
import { PublicLayout } from "@/components/layouts/public-layout"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { ProgramCard } from "@/features/program/components/program-card"
import {
  GROUP_ICONS,
  GROUP_TINT_CLASSES,
  PROGRAM_GROUPS,
  groupDescription,
  groupLabel,
  groupPrograms,
} from "@/features/program/constants"
import { useProgramsQuery } from "@/features/program/hooks"

const SKELETON_COUNT = 6

/** Renders the public programs page: every group with its programs as cards, plus a chip row to jump between groups. */
export default function ProgramsPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useProgramsQuery()
  const grouped = groupPrograms(data ?? [])

  return (
    <PublicLayout title={t("programs.title")} description={t("programs.description")}>
      <div className="flex flex-col gap-10">
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0" aria-label={t("programs.title")}>
          {PROGRAM_GROUPS.map((group) => {
            const Icon = GROUP_ICONS[group]
            return (
              <Button key={group} variant="outline" size="sm" className="shrink-0 rounded-full" asChild>
                <a href={`#group-${group}`}>
                  <Icon />
                  {groupLabel(t, group)}
                </a>
              </Button>
            )
          })}
        </nav>

        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        )}

        {PROGRAM_GROUPS.filter((group) => grouped[group].length > 0).map((group) => {
          const Icon = GROUP_ICONS[group]
          return (
            <section key={group} id={`group-${group}`} className="scroll-mt-24">
              <div className="mb-4 flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-full",
                    GROUP_TINT_CLASSES[group],
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <div>
                  <h2 className="text-xl font-semibold">{groupLabel(t, group)}</h2>
                  <p className="text-muted-foreground text-sm">{groupDescription(t, group)}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {grouped[group].map((program) => (
                  <ProgramCard key={program.id} program={program} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </PublicLayout>
  )
}
