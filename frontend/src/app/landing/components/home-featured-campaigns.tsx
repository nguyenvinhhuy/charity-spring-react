"use client"

import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"
import { HeartHandshake } from "lucide-react"
import { motion } from "motion/react"
import { listCampaigns } from "@/api/campaigns"
import type { CampaignSummary } from "@/types/campaign"
import { cn } from "@/lib/utils"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CampaignCard } from "@/shared/components/campaign-card"

const FEATURED_COUNT = 3

/** Renders up to 3 active campaigns on the home page as equal-size vertical cards (thumbnail on top). */
export function HomeFeaturedCampaigns() {
  const { t } = useTranslation()
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([])

  useEffect(() => {
    let active = true
    listCampaigns({ status: "ACTIVE", size: FEATURED_COUNT })
      .then((result) => {
        if (active) setCampaigns(result.content)
      })
      .catch(() => {
        // Non-critical decorative section: fail silently.
      })
    return () => {
      active = false
    }
  }, [])

  if (campaigns.length === 0) return null

  return (
    <section className="mx-auto max-w-6xl py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="outline" className="mb-3 flex w-fit items-center gap-2">
            <HeartHandshake className="size-3" />
            {t("home.featuredCampaignsBadge")}
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("home.featuredCampaignsTitle")}</h2>
        </div>
        <Button variant="ghost" asChild>
          <Link to="/campaigns">{t("home.viewAll")}</Link>
        </Button>
      </div>

      <motion.div
        className={cn(
          "grid grid-cols-1 gap-6",
          campaigns.length >= 2 && "sm:grid-cols-2",
          campaigns.length >= 3 && "lg:grid-cols-3",
        )}
        initial="hidden"
        whileInView="show"
        viewport={revealOnce}
        variants={staggerChildren}
      >
        {campaigns.map((campaign) => (
          <motion.div key={campaign.id} variants={fadeInUp}>
            <CampaignCard campaign={campaign} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  )
}
