"use client"

import { useTranslation } from "react-i18next"
import { Loader2, UserRound } from "lucide-react"
import { formatVnd } from "@/app/campaigns/components/campaign-constants"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CampaignCard } from "@/shared/components/campaign-card"
import type { AccumulatedPages } from "@/features/program/hooks"
import type { DonorSummary, PublicBeneficiary } from "@/features/program/types"
import type { CampaignSummary } from "@/types/campaign"
import { formatDate } from "@/shared/lib/date-format"

/**
 * Renders the "load more" button under an accumulating list; renders nothing when there are no more pages.
 *
 * @param pages the accumulating list state
 */
function LoadMore({ pages }: { pages: AccumulatedPages<unknown> }) {
  const { t } = useTranslation()
  if (!pages.hasMore) return null
  return (
    <div className="mt-4 flex justify-center">
      <Button variant="outline" onClick={pages.loadMore} disabled={pages.isLoadingMore}>
        {pages.isLoadingMore && <Loader2 className="animate-spin" />}
        {t("programs.loadMore")}
      </Button>
    </div>
  )
}

/**
 * Formats an ISO date as a short localized date.
 *
 * @param iso the ISO date string
 * @param lang the active i18n language code
 */
function shortDate(iso: string, lang: string): string {
  return formatDate(iso, lang)
}

/**
 * Renders a program's campaigns as a grid of cards.
 *
 * @param pages the accumulated campaign pages
 */
export function CampaignsPanel({ pages }: { pages: AccumulatedPages<CampaignSummary> }) {
  return (
    <div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {pages.items.map((campaign) => (
          <CampaignCard key={campaign.id} campaign={campaign} />
        ))}
      </div>
      <LoadMore pages={pages} />
    </div>
  )
}

/**
 * Renders a program's donors as rows with the name (or anonymous), gift count, total and last date.
 *
 * @param pages the accumulated donor pages
 */
export function DonorsPanel({ pages }: { pages: AccumulatedPages<DonorSummary> }) {
  const { t, i18n } = useTranslation()
  return (
    <div>
      <Card className="py-0">
        <CardContent className="divide-y px-0">
          {pages.items.map((donor, index) => (
            <div key={`${donor.donorName ?? "anonymous"}-${index}`} className="flex items-center gap-3 px-4 py-3">
              <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-full">
                {donor.anonymous ? <UserRound className="size-5" /> : donor.donorName?.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{donor.donorName ?? t("programs.anonymous")}</p>
                <p className="text-muted-foreground text-xs">
                  {t("programs.giftCount", { count: donor.donationCount })}
                  {" · "}
                  {shortDate(donor.lastDonatedAt, i18n.language)}
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold">{formatVnd(donor.totalAmount)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
      <LoadMore pages={pages} />
    </div>
  )
}

/**
 * Renders a program's support recipients as rows with the masked name, area, support and amount.
 *
 * @param pages the accumulated beneficiary pages
 */
export function BeneficiariesPanel({ pages }: { pages: AccumulatedPages<PublicBeneficiary> }) {
  const { i18n } = useTranslation()
  return (
    <div>
      <Card className="py-0">
        <CardContent className="divide-y px-0">
          {pages.items.map((row) => (
            <div key={row.id} className="flex items-start gap-3 px-4 py-3">
              <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-full">
                <UserRound className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{row.displayName}</p>
                <p className="text-muted-foreground text-xs">
                  {[row.area, row.supportedOn ? shortDate(row.supportedOn, i18n.language) : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-1 text-sm">{row.supportDescription}</p>
              </div>
              {row.amount != null && <span className="shrink-0 text-sm font-semibold">{formatVnd(row.amount)}</span>}
            </div>
          ))}
        </CardContent>
      </Card>
      <LoadMore pages={pages} />
    </div>
  )
}
