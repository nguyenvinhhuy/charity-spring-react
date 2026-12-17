"use client"

import { useEffect, useState } from "react"
import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, ScanLine } from "lucide-react"
import { motion } from "motion/react"
import { campaignQrUrl, listCampaigns } from "@/api/campaigns"
import type { CampaignSummary } from "@/types/campaign"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { fadeInUp } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { PondPattern } from "@/shared/components/pond-pattern"
import { QrWithLogo } from "@/shared/components/qr-with-logo"
import { daysLeft } from "@/shared/lib/campaign-days"
import { formatVnd, localized, progressPercent } from "@/app/campaigns/components/campaign-constants"

/**
 * Renders the campaign now raising as a card with its real VietQR code, so a visitor can scan and give right away.
 *
 * @param campaign the active campaign to show
 */
function LiveCampaignCard({ campaign }: { campaign: CampaignSummary }) {
  const { t, i18n } = useTranslation()
  const percent = progressPercent(campaign.currentAmount, campaign.targetAmount)
  const remaining = daysLeft(campaign.endDate)

  return (
    <div className="bg-card text-card-foreground flex w-full flex-col gap-5 rounded-2xl border p-4 shadow-xl sm:p-6">
      <div className="flex gap-4 sm:gap-6">
        <div className="flex shrink-0 flex-col items-center gap-2">
          <QrWithLogo src={campaignQrUrl(campaign.slug)} className="size-28 rounded-lg border p-1.5 sm:size-36" />
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
            <ScanLine className="size-3.5" />
            {t("home.heroScanToDonate")}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-primary flex items-center gap-2 text-xs font-semibold">
            <span className="bg-primary size-2 rounded-full" aria-hidden="true" />
            {t("home.heroNowRaising")}
          </span>
          <h2 className="line-clamp-3 leading-snug font-semibold sm:text-lg">
            {localized(i18n.language, campaign.title, campaign.titleEn)}
          </h2>
          <div className="mt-auto flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-primary text-lg font-bold tabular-nums sm:text-xl">
                {formatVnd(campaign.currentAmount)}
              </span>
              <span className="text-primary shrink-0 text-sm font-semibold">{percent}%</span>
            </div>
            <Progress value={percent} />
            <p className="text-muted-foreground text-xs">
              {t("home.heroGoal", { amount: formatVnd(campaign.targetAmount) })}
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-sm">
          {t("campaignsPublic.donorCount", { count: campaign.donorCount })}
          {remaining !== null && ` · ${t("campaignsPublic.daysLeft", { count: remaining })}`}
        </p>
        <Button asChild className="w-full sm:w-auto">
          <Link to={`/campaigns/${campaign.slug}`}>
            {t("campaignsPublic.donateNow")}
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  )
}

/**
 * Renders the hero's right column: a lotus-pond (or photo) frame holding the live campaign card with its VietQR.
 */
export function HomeHeroVisual() {
  const { t } = useTranslation()
  // undefined while loading, null when no campaign is raising.
  const [campaign, setCampaign] = useState<CampaignSummary | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    listCampaigns({ status: "ACTIVE", size: 1 })
      .then((result) => {
        if (active) setCampaign(result.content[0] ?? null)
      })
      .catch(() => {
        if (active) setCampaign(null)
      })
    return () => {
      active = false
    }
  }, [])

  const photo = campaign?.thumbnailUrl ?? null

  return (
    <motion.div
      variants={fadeInUp}
      className={cn(
        "bg-deep text-deep-foreground relative flex items-center overflow-hidden rounded-3xl shadow-xl",
        "p-4 sm:p-8",
      )}
    >
      {photo ? (
        <>
          <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />
          {/* Darkens the photo's lower half so the card's edge still reads against bright images. */}
          <div className="from-deep/70 absolute inset-0 bg-gradient-to-t to-transparent" />
        </>
      ) : (
        <PondPattern className="text-[oklch(0.78_0.13_152)]" />
      )}

      <div className="relative w-full">
        {campaign === undefined ? (
          <Skeleton className="h-64 w-full rounded-2xl" />
        ) : campaign ? (
          <LiveCampaignCard campaign={campaign} />
        ) : (
          <div className="bg-card text-card-foreground flex flex-col items-start gap-4 rounded-2xl border p-6 shadow-xl">
            <p className="text-muted-foreground">{t("home.heroNoCampaign")}</p>
            <Button asChild variant="outline">
              <Link to="/campaigns">
                {t("home.heroCtaCampaigns")}
                <ArrowRight />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  )
}
