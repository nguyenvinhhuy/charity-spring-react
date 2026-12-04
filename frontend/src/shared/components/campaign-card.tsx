"use client"

import { useTranslation } from "react-i18next"
import { Link } from "react-router"
import { HeartHandshake } from "lucide-react"
import type { CampaignSummary } from "@/types/campaign"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  STATUS_BADGE_CLASSES,
  categoryLabel,
  formatVnd,
  localized,
  progressPercent,
  statusLabel,
} from "@/app/campaigns/components/campaign-constants"

/**
 * Renders one campaign as a vertical card with the thumbnail on top and the details below.
 *
 * @param campaign the campaign to show
 */
export function CampaignCard({ campaign }: { campaign: CampaignSummary }) {
  const { t, i18n } = useTranslation()
  return (
    <Link to={`/campaigns/${campaign.slug}`} className="group">
      <Card className="h-full overflow-hidden py-0 transition-all hover:-translate-y-1 hover:shadow-lg">
        <div className="aspect-[3/2] w-full overflow-hidden">
          {campaign.thumbnailUrl ? (
            <img
              src={campaign.thumbnailUrl}
              alt=""
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="bg-muted flex h-full w-full items-center justify-center">
              <HeartHandshake className="text-muted-foreground/40 size-10" />
            </div>
          )}
        </div>
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{categoryLabel(t, campaign.category)}</Badge>
            <Badge className={STATUS_BADGE_CLASSES[campaign.status]}>{statusLabel(t, campaign.status)}</Badge>
          </div>
          <h3 className="group-hover:text-primary line-clamp-2 font-semibold transition-colors">
            {localized(i18n.language, campaign.title, campaign.titleEn)}
          </h3>
          <Progress value={progressPercent(campaign.currentAmount, campaign.targetAmount)} />
          <p className="text-muted-foreground text-sm">
            {formatVnd(campaign.currentAmount)} / {formatVnd(campaign.targetAmount)}
            {" · "}
            {t("campaignsPublic.donorCount", { count: campaign.donorCount })}
          </p>
        </CardContent>
      </Card>
    </Link>
  )
}
