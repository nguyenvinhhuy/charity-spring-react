"use client"

import { useTranslation } from "react-i18next"
import { Link } from "react-router"
import { ArrowRight, HeartHandshake } from "lucide-react"
import type { CampaignSummary } from "@/types/campaign"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { GROUP_DOT_CLASSES, GROUP_HEADER_CLASSES, GROUP_ICONS, GROUP_TINT_CLASSES } from "@/features/program/constants"
import { daysLeft } from "@/shared/lib/campaign-days"
import {
  STATUS_BADGE_CLASSES,
  categoryLabel,
  formatVnd,
  localized,
  progressPercent,
  statusLabel,
} from "@/app/campaigns/components/campaign-constants"

interface CampaignCardProps {
  campaign: CampaignSummary
  horizontal?: boolean
}

// The band color used when a campaign belongs to no program.
const DEFAULT_BAND_CLASSES = "bg-primary text-primary-foreground"

/**
 * Renders one campaign as a card: thumbnail (or a group-colored band) on top, or beside the details when horizontal.
 *
 * @param campaign the campaign to show
 * @param horizontal whether to lay the thumbnail beside the details from the `sm` breakpoint
 */
export function CampaignCard({ campaign, horizontal = false }: CampaignCardProps) {
  const { t, i18n } = useTranslation()
  const remaining = campaign.status === "ACTIVE" ? daysLeft(campaign.endDate) : null
  const group = campaign.program?.programGroup ?? null
  const GroupIcon = group ? GROUP_ICONS[group] : HeartHandshake
  const percent = progressPercent(campaign.currentAmount, campaign.targetAmount)
  const active = campaign.status === "ACTIVE"

  return (
    <Link to={`/campaigns/${campaign.slug}`} className="group">
      <Card
        className={cn(
          "h-full gap-0 overflow-hidden py-0 transition-all hover:-translate-y-1 hover:shadow-lg",
          horizontal && "sm:flex-row",
        )}
      >
        {campaign.thumbnailUrl ? (
          <div className={cn("aspect-[3/2] w-full shrink-0 overflow-hidden", horizontal && "sm:w-1/2")}>
            <img
              src={campaign.thumbnailUrl}
              alt=""
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        ) : (
          <div
            className={cn(
              "relative flex shrink-0 items-center overflow-hidden px-5",
              horizontal ? "h-20 sm:h-auto sm:w-56 sm:justify-center sm:px-0" : "h-20",
              group ? GROUP_HEADER_CLASSES[group] : DEFAULT_BAND_CLASSES,
            )}
          >
            <GroupIcon
              className={cn("relative size-9 opacity-90", horizontal && "sm:size-16")}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <GroupIcon
              className={cn("absolute -right-3 -bottom-5 size-24 opacity-15", horizontal && "sm:hidden")}
              strokeWidth={1}
              aria-hidden="true"
            />
          </div>
        )}
        <CardContent
          className={cn("flex flex-1 flex-col gap-3 p-4", horizontal && "sm:justify-center sm:gap-4 sm:p-8")}
        >
          <div className="flex flex-wrap items-center gap-2">
            {campaign.program && group && (
              <span
                className={cn(
                  "inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                  GROUP_TINT_CLASSES[group],
                )}
              >
                <span className={cn("size-2 shrink-0 rounded-full", GROUP_DOT_CLASSES[group])} aria-hidden="true" />
                <span className="truncate">
                  {localized(i18n.language, campaign.program.name, campaign.program.nameEn)}
                </span>
              </span>
            )}
            <Badge variant="outline">{categoryLabel(t, campaign.category)}</Badge>
            {!active && (
              <Badge className={STATUS_BADGE_CLASSES[campaign.status]}>{statusLabel(t, campaign.status)}</Badge>
            )}
          </div>
          <h3
            className={cn(
              "group-hover:text-primary line-clamp-2 font-semibold transition-colors",
              horizontal && "sm:text-2xl sm:font-bold sm:tracking-tight",
            )}
          >
            {localized(i18n.language, campaign.title, campaign.titleEn)}
          </h3>
          {horizontal && campaign.summary && (
            <p className="text-muted-foreground line-clamp-3 text-sm max-sm:hidden">
              {localized(i18n.language, campaign.summary, campaign.summaryEn)}
            </p>
          )}
          <div className="mt-auto flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <p className="min-w-0 truncate">
                <span className="font-semibold">{formatVnd(campaign.currentAmount)}</span>
                <span className="text-muted-foreground"> / {formatVnd(campaign.targetAmount)}</span>
              </p>
              <span className="text-primary shrink-0 font-semibold">{percent}%</span>
            </div>
            <Progress value={percent} />
            <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-3 text-xs">
              <span>
                {t("campaignsPublic.donorCount", { count: campaign.donorCount })}
                {remaining !== null && ` · ${t("campaignsPublic.daysLeft", { count: remaining })}`}
              </span>
              {active && !horizontal && (
                <span className="text-primary flex items-center gap-1 text-sm font-medium">
                  {t("campaignsPublic.donate")}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              )}
            </div>
          </div>
          {horizontal && active && (
            // The whole card is already a link, so the cue is a styled span rather than a nested button.
            <span className={cn(buttonVariants({ size: "lg" }), "mt-2 w-fit max-sm:hidden")}>
              {t("campaignsPublic.donateNow")}
              <ArrowRight />
            </span>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
