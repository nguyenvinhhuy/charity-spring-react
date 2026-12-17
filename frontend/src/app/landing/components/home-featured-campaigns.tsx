"use client"

import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "motion/react"
import { listCampaigns } from "@/api/campaigns"
import type { CampaignSummary } from "@/types/campaign"
import { cn } from "@/lib/utils"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { CampaignCard } from "@/shared/components/campaign-card"
import { SectionHeader } from "@/shared/components/section-header"
import { PageSection, type PageSectionTone } from "@/shared/components/page-section"

const FEATURED_COUNT = 3

/**
 * Renders up to 3 active campaigns on the home page; a lone campaign becomes one wide horizontal card.
 *
 * @param tone whether the section sits on the page background or on a muted band
 */
export function HomeFeaturedCampaigns({ tone = "plain" }: { tone?: PageSectionTone }) {
  const { t } = useTranslation()
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([])

  useEffect(() => {
    let active = true
    listCampaigns({ status: "ACTIVE", size: FEATURED_COUNT })
      .then((result) => {
        if (active) setCampaigns(result.content)
      })
      .catch(() => {
        // Non-critical section: fail silently.
      })
    return () => {
      active = false
    }
  }, [])

  if (campaigns.length === 0) return null
  const single = campaigns.length === 1

  return (
    <PageSection tone={tone}>
      <SectionHeader
        title={t("home.featuredCampaignsTitle")}
        subtitle={t("home.featuredCampaignsSubtitle")}
        action={{ to: "/campaigns", label: t("home.viewAll") }}
      />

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
            <CampaignCard campaign={campaign} horizontal={single} />
          </motion.div>
        ))}
      </motion.div>
    </PageSection>
  )
}
