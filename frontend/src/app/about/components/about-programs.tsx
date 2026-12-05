"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { GROUP_ICONS, GROUP_TINT_CLASSES, PROGRAM_GROUPS, groupLabel } from "@/features/program/constants"
import { SectionHeader } from "@/shared/components/section-header"

/** Renders the About page's four program groups as colored chips linking to the programs page. */
export function AboutPrograms() {
  const { t } = useTranslation()

  return (
    <section className="mx-auto max-w-4xl py-12">
      <SectionHeader
        align="center"
        title={t("aboutPublic.programsTitle")}
        subtitle={t("aboutPublic.programsSubtitle")}
        action={{ to: "/programs", label: t("home.viewAll") }}
      />
      <div className="flex flex-wrap justify-center gap-3">
        {PROGRAM_GROUPS.map((group) => {
          const Icon = GROUP_ICONS[group]
          return (
            <Link
              key={group}
              to="/programs"
              className={cn(
                "flex min-h-12 items-center gap-2.5 rounded-full px-5 text-base font-semibold transition-transform hover:-translate-y-0.5",
                GROUP_TINT_CLASSES[group],
              )}
            >
              <Icon className="size-5" />
              {groupLabel(t, group)}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
