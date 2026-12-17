"use client"

import { useEffect, useState } from "react"
import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, ShieldCheck } from "lucide-react"
import { motion } from "motion/react"
import { getPublicCampaignStats } from "@/api/campaigns"
import type { PublicCampaignStats } from "@/types/campaign"
import { formatVnd } from "@/app/campaigns/components/campaign-constants"
import { useProgramsQuery } from "@/features/program/hooks"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { cn } from "@/lib/utils"

/** Renders the club's public totals as a full-width deep-green band of large figures with a link to the statements. */
export function HomeStats() {
  const { t } = useTranslation()
  const [stats, setStats] = useState<PublicCampaignStats | null>(null)
  const { data: programs } = useProgramsQuery()

  useEffect(() => {
    let active = true
    getPublicCampaignStats()
      .then((result) => {
        if (active) setStats(result)
      })
      .catch(() => {
        // Non-critical figures: fail silently, the page still works without them.
      })
    return () => {
      active = false
    }
  }, [])

  if (!stats) return null

  const items = [
    { value: formatVnd(stats.totalRaised), label: t("home.statsRaised") },
    { value: String(stats.activeCount), label: t("home.statsCampaigns") },
    { value: String(stats.totalDonors), label: t("home.statsDonors") },
    ...(programs?.length ? [{ value: String(programs.length), label: t("home.statsPrograms") }] : []),
  ]

  const rest = items.length - 1

  // The statements link: beside the heading from lg, at the foot of the centred phone/tablet layout below that.
  const statementsLink = (className: string) => (
    <Link
      to="/statements"
      className={cn(
        "text-deep-muted hover:text-deep-foreground group inline-flex w-fit items-center gap-1 text-sm font-medium",
        "transition-colors",
        className,
      )}
    >
      {t("home.statsBandLink")}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  )

  return (
    <section className="bg-deep text-deep-foreground py-12 sm:py-16">
      <motion.div
        className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 lg:items-stretch lg:gap-10 lg:px-6"
        initial="hidden"
        whileInView="show"
        viewport={revealOnce}
        variants={staggerChildren}
      >
        <motion.div variants={fadeInUp} className="flex items-center justify-center gap-8 lg:justify-between">
          <h2 className="flex items-center gap-2.5 text-base font-semibold sm:text-lg lg:text-xl">
            <ShieldCheck className="text-deep-muted size-5 shrink-0" />
            {t("home.statsBandTitle")}
          </h2>
          {statementsLink("shrink-0 max-lg:hidden")}
        </motion.div>

        <motion.dl
          variants={fadeInUp}
          className={cn(
            "grid w-full gap-y-8 text-center",
            rest === 3 ? "grid-cols-3" : "grid-cols-2",
            items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
          )}
        >
          {items.map((item, index) => (
            // Below lg: total on row one, the rest on row two; justify-end pins figures to the top so they line up.
            <div
              key={item.label}
              className={cn(
                "border-deep-foreground/15 flex flex-col-reverse justify-end gap-1 px-2 sm:px-6 lg:px-4",
                index === 0 ? "col-span-full lg:col-span-1" : "lg:border-l",
                index > 1 && "border-l",
              )}
            >
              <dt className="text-deep-muted text-xs text-balance sm:text-sm">{item.label}</dt>
              <dd
                className={cn(
                  "font-bold tracking-tight tabular-nums",
                  // On one row every figure shares a size; 3xl keeps the total inside an equal column at 1024px.
                  index === 0 ? "text-4xl sm:text-5xl lg:text-3xl xl:text-4xl" : "text-2xl sm:text-3xl xl:text-4xl",
                )}
              >
                {item.value}
              </dd>
            </div>
          ))}
        </motion.dl>

        <motion.div variants={fadeInUp} className="lg:hidden">
          {statementsLink("")}
        </motion.div>
      </motion.div>
    </section>
  )
}
