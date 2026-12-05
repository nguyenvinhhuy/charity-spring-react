"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link, useParams } from "react-router"
import { HeartHandshake } from "lucide-react"
import { useTranslation } from "react-i18next"
import { PublicLayout } from "@/components/layouts/public-layout"
import { getCampaign, listCampaigns, recordCampaignView } from "@/api/campaigns"
import { useRecordView } from "@/hooks/use-record-view"
import { ReactionBar } from "@/app/public/components/reaction-bar"
import { ViewCountBadge } from "@/app/public/components/view-count-badge"
import { CommentSection } from "@/app/public/components/comment-section"
import { CampaignRegistrationCard } from "@/app/public/campaigns/components/campaign-registration-card"
import { Badge } from "@/components/ui/badge"
import { PhotoAlbum } from "@/features/media/components/photo-album"
import { StatementsSection } from "@/features/statement/components/statements-section"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { DonationPanel } from "@/app/public/campaigns/components/donation-panel"
import { CampaignCard } from "@/shared/components/campaign-card"
import { RichOrPlainText } from "@/shared/components/rich-or-plain-text"
import { daysLeft } from "@/shared/lib/campaign-days"
import { Progress } from "@/components/ui/progress"
import {
  categoryLabel,
  formatVnd,
  localized,
  progressPercent,
  statusLabel,
  STATUS_BADGE_CLASSES,
} from "@/app/campaigns/components/campaign-constants"

/**
 * Formats an ISO date string as a Vietnamese short date.
 *
 * @param iso the ISO 8601 date string
 */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("vi-VN")
}

const RELATED_SIZE = 4

/** Renders the public campaign detail page: full campaign info alongside a VietQR donation card. */
export default function PublicCampaignDetailPage() {
  const { t, i18n } = useTranslation()
  const { slug } = useParams<{ slug: string }>()

  const [amount, setAmount] = useState<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const {
    data: campaign,
    isLoading: loading,
    isError: notFound,
  } = useQuery({
    queryKey: ["campaigns", "detail", slug],
    queryFn: () => getCampaign(slug!),
    enabled: !!slug,
  })

  useRecordView(campaign?.id ?? null, recordCampaignView)

  const { data: related } = useQuery({
    queryKey: ["campaigns", "related", campaign?.programId],
    queryFn: () => listCampaigns({ programId: campaign?.programId ?? undefined, status: "ACTIVE", size: RELATED_SIZE }),
    enabled: !!campaign?.programId,
  })

  if (loading) {
    return (
      <PublicLayout>
        <p className="text-muted-foreground py-10 text-center text-sm">{t("campaignsPublic.loading")}</p>
      </PublicLayout>
    )
  }

  if (notFound || !campaign) {
    return (
      <PublicLayout>
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-lg font-medium">{t("campaignsPublic.notFound")}</p>
          <Button asChild variant="outline">
            <Link to="/campaigns">{t("campaignsPublic.backToList")}</Link>
          </Button>
        </div>
      </PublicLayout>
    )
  }

  const remaining = campaign.status === "ACTIVE" ? daysLeft(campaign.endDate) : null
  const otherCampaigns = (related?.content ?? []).filter((c) => c.id !== campaign.id)
  const canDonate = campaign.status === "ACTIVE"

  return (
    <PublicLayout>
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/campaigns">{t("campaignsPublic.breadcrumbCampaigns")}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          {campaign.program && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to={`/programs/${campaign.program.slug}`}>
                    {localized(i18n.language, campaign.program.name, campaign.program.nameEn)}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
          <BreadcrumbSeparator />
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="line-clamp-1">
              {localized(i18n.language, campaign.title, campaign.titleEn)}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className={`mb-10 grid gap-8 lg:grid-cols-3 ${canDonate ? "max-lg:pb-20" : ""}`}>
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{categoryLabel(t, campaign.category)}</Badge>
              <Badge className={STATUS_BADGE_CLASSES[campaign.status]}>{statusLabel(t, campaign.status)}</Badge>
              <ViewCountBadge count={campaign.viewCount} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight break-words">
              {localized(i18n.language, campaign.title, campaign.titleEn)}
            </h1>
            {campaign.thumbnailUrl && (
              <img src={campaign.thumbnailUrl} alt="" className="aspect-[3/2] w-full rounded-lg object-cover" />
            )}
            <ReactionBar target="campaigns" targetId={campaign.id} />
          </div>

          <div className="flex flex-col gap-2">
            <Progress value={progressPercent(campaign.currentAmount, campaign.targetAmount)} />
            <span className="text-muted-foreground text-sm">
              {formatVnd(campaign.currentAmount)} / {formatVnd(campaign.targetAmount)}
              {" · "}
              {t("campaignsPublic.donorCount", { count: campaign.donorCount })}
              {remaining !== null && ` · ${t("campaignsPublic.daysLeft", { count: remaining })}`}
            </span>
          </div>

          {campaign.eventStartDate && (
            <p className="text-sm">
              {t("campaignsPublic.eventDates")}: {formatDate(campaign.eventStartDate)}
              {campaign.eventEndDate ? ` - ${formatDate(campaign.eventEndDate)}` : ""}
            </p>
          )}

          <RichOrPlainText
            text={localized(i18n.language, campaign.description, campaign.descriptionEn)}
            className="text-sm leading-relaxed"
          />

          {campaign.images.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="font-semibold">{t("campaignsPublic.images", { count: campaign.images.length })}</h2>
              <PhotoAlbum images={campaign.images} />
            </div>
          )}

          <StatementsSection filter={{ campaignId: campaign.id }} />
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-20 flex flex-col gap-4">
            <Card className={canDonate ? "max-lg:hidden" : undefined}>
              <CardHeader>
                <CardTitle>{t("campaignsPublic.donationInfo")}</CardTitle>
              </CardHeader>
              <CardContent>
                <DonationPanel campaign={campaign} amount={amount} onAmountChange={setAmount} />
              </CardContent>
            </Card>

            {campaign.capacity != null && campaign.eventStartDate && (
              <CampaignRegistrationCard
                campaignId={campaign.id}
                capacity={campaign.capacity}
                eventStartDate={campaign.eventStartDate}
              />
            )}
          </div>
        </div>
      </div>

      {otherCampaigns.length > 0 && (
        <section className="mb-10 flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{t("campaignsPublic.otherCampaigns")}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherCampaigns.slice(0, RELATED_SIZE - 1).map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        </section>
      )}

      <CommentSection target="campaigns" targetId={campaign.id} />

      {canDonate && (
        <>
          <div className="bg-background/95 fixed inset-x-0 bottom-0 z-30 border-t p-3 backdrop-blur lg:hidden">
            <Button size="lg" className="w-full" onClick={() => setDrawerOpen(true)}>
              <HeartHandshake />
              {t("campaignsPublic.donateNow")}
            </Button>
          </div>
          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DrawerContent className="max-h-[92vh]">
              <DrawerHeader>
                <DrawerTitle>{t("campaignsPublic.donationInfo")}</DrawerTitle>
                <DrawerDescription className="sr-only">{t("campaignsPublic.donationInfo")}</DrawerDescription>
              </DrawerHeader>
              <div className="overflow-y-auto px-4 pb-6">
                <DonationPanel campaign={campaign} amount={amount} onAmountChange={setAmount} />
              </div>
            </DrawerContent>
          </Drawer>
        </>
      )}
    </PublicLayout>
  )
}
