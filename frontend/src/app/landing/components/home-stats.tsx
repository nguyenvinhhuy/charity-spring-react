"use client"

import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "motion/react"
import { getPublicCampaignStats } from "@/api/campaigns"
import type { PublicCampaignStats } from "@/types/campaign"
import { formatVnd } from "@/app/campaigns/components/campaign-constants"
import { fadeInUp } from "@/lib/motion"
import { cn } from "@/lib/utils"

/** Renders the public donation totals as one compact row of figures under the hero buttons. */
export function HomeStats() {
  const { t } = useTranslation()
  const [stats, setStats] = useState<PublicCampaignStats | null>(null)

  useEffect(() => {
    let active = true
    getPublicCampaignStats()
      .then((result) => {
        if (active) setStats(result)
      })
      .catch(() => {
        // Non-critical figures: fail silently, the hero still works without them.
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
  ]

  return (
    <motion.dl
      variants={fadeInUp}
      className="bg-card mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-y-6 rounded-2xl border px-4 py-6 text-center shadow-sm sm:grid-cols-3 sm:divide-x sm:py-8"
    >
      {items.map((item, index) => (
        // The raised total is the widest figure, so on phones it takes the full first row.
        <div key={item.label} className={cn("flex flex-col-reverse gap-1", index === 0 && "col-span-2 sm:col-span-1")}>
          <dt className="text-muted-foreground text-sm">{item.label}</dt>
          <dd className="text-2xl font-bold tracking-tight sm:text-3xl">{item.value}</dd>
        </div>
      ))}
    </motion.dl>
  )
}
