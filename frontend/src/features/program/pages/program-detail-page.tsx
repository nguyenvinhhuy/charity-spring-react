"use client"

import { Link, useParams } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { ArrowLeft, CalendarClock, HeartHandshake } from "lucide-react"
import { formatVnd, localized } from "@/app/campaigns/components/campaign-constants"
import { PublicLayout } from "@/components/layouts/public-layout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getProgram, listProgramBeneficiaries, listProgramCampaigns, listProgramDonors } from "@/features/program/api"
import { ProgramIcon } from "@/features/program/components/program-icon"
import { BeneficiariesPanel, CampaignsPanel, DonorsPanel } from "@/features/program/components/program-tab-panels"
import { groupLabel } from "@/features/program/constants"
import { useAccumulatedPages } from "@/features/program/hooks"
import type { ProgramDetail } from "@/features/program/types"
import { listStatements } from "@/features/statement/api"
import { StatementsSection } from "@/features/statement/components/statements-section"
import { RichOrPlainText } from "@/shared/components/rich-or-plain-text"

const CAMPAIGN_PAGE_SIZE = 12
const ROW_PAGE_SIZE = 20

type PanelKey = "campaigns" | "donors" | "beneficiaries" | "statements"

/**
 * Renders the four headline figures of a program.
 *
 * @param program the program whose figures to show
 */
function StatsStrip({ program }: { program: ProgramDetail }) {
  const { t } = useTranslation()
  const { stats } = program
  const items = [
    { label: t("programs.stats.raised"), value: formatVnd(stats.totalRaised) },
    { label: t("programs.stats.donors"), value: stats.donorCount.toLocaleString() },
    { label: t("programs.stats.campaigns"), value: stats.campaignCount.toLocaleString() },
    {
      label: t("programs.stats.recipients"),
      value: stats.beneficiaryCount.toLocaleString(),
      hint: stats.totalSupport > 0 ? formatVnd(stats.totalSupport) : null,
    },
  ]
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="py-4">
          <CardContent className="px-4">
            <dt className="text-muted-foreground text-xs">{item.label}</dt>
            <dd className="mt-1 text-lg font-bold break-words">{item.value}</dd>
            {item.hint && <p className="text-muted-foreground mt-0.5 text-xs">{item.hint}</p>}
          </CardContent>
        </Card>
      ))}
    </dl>
  )
}

/** Renders one program page: header, headline figures, a donate call to action and the non-empty detail tabs. */
export default function ProgramDetailPage() {
  const { slug = "" } = useParams()
  const { t, i18n } = useTranslation()

  const {
    data: program,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["program", slug],
    queryFn: () => getProgram(slug),
    enabled: slug !== "",
  })
  const campaigns = useAccumulatedPages(
    ["program", slug, "campaigns"],
    (page) => listProgramCampaigns(slug, { page, size: CAMPAIGN_PAGE_SIZE }),
    !!program,
  )
  const donors = useAccumulatedPages(
    ["program", slug, "donors"],
    (page) => listProgramDonors(slug, { page, size: ROW_PAGE_SIZE }),
    !!program,
  )
  const beneficiaries = useAccumulatedPages(
    ["program", slug, "beneficiaries"],
    (page) => listProgramBeneficiaries(slug, { page, size: ROW_PAGE_SIZE }),
    !!program,
  )
  const { data: statements } = useQuery({
    queryKey: ["statements", "program-count", program?.id],
    queryFn: () => listStatements({ programId: program?.id, size: 1 }),
    enabled: !!program,
  })

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </PublicLayout>
    )
  }

  if (isError || !program) {
    return (
      <PublicLayout>
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <h1 className="text-2xl font-bold">{t("programs.notFoundTitle")}</h1>
          <p className="text-muted-foreground">{t("programs.notFoundDescription")}</p>
          <Button asChild>
            <Link to="/programs">{t("programs.backToAll")}</Link>
          </Button>
        </div>
      </PublicLayout>
    )
  }

  const activeCampaign = campaigns.items.find((c) => c.status === "ACTIVE")
  const panels: { key: PanelKey; label: string; count: number }[] = [
    { key: "campaigns" as const, label: t("programs.tabs.campaigns"), count: campaigns.total },
    { key: "donors" as const, label: t("programs.tabs.donors"), count: donors.total },
    { key: "beneficiaries" as const, label: t("programs.tabs.beneficiaries"), count: beneficiaries.total },
    { key: "statements" as const, label: t("programs.tabs.statements"), count: statements?.page.totalElements ?? 0 },
  ].filter((panel) => panel.count > 0)
  const description = localized(i18n.language, program.description ?? "", program.descriptionEn)
  const summary = localized(i18n.language, program.summary ?? "", program.summaryEn)
  const note = localized(i18n.language, program.scheduleNote ?? "", program.scheduleNoteEn)

  return (
    <PublicLayout>
      <div className="flex flex-col gap-8 pb-24 lg:pb-0">
        <Link
          to="/programs"
          className="text-muted-foreground hover:text-primary inline-flex w-fit items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" />
          {t("programs.backToAll")}
        </Link>

        <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <ProgramIcon icon={program.icon} group={program.programGroup} thumbnailUrl={program.thumbnailUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="outline">{groupLabel(t, program.programGroup)}</Badge>
              {program.stats.hasActiveCampaign && (
                <Badge className="border-transparent bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                  {t("programs.activeBadge")}
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight break-words sm:text-3xl">
              {localized(i18n.language, program.name, program.nameEn)}
            </h1>
            {summary && <p className="text-muted-foreground mt-2 max-w-3xl">{summary}</p>}
            {note && (
              <p className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
                <CalendarClock className="size-4" />
                {note}
              </p>
            )}
          </div>
          {activeCampaign && (
            <Button size="lg" className="max-lg:hidden" asChild>
              <Link to={`/campaigns/${activeCampaign.slug}`}>
                <HeartHandshake />
                {t("programs.donateNow")}
              </Link>
            </Button>
          )}
        </header>

        <StatsStrip program={program} />

        {description && (
          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">{t("programs.about")}</h2>
            <RichOrPlainText text={description} className="text-muted-foreground max-w-3xl" />
          </section>
        )}

        {panels.length > 0 ? (
          <Tabs defaultValue={panels[0].key} className="gap-4">
            <TabsList className="h-auto max-w-full flex-wrap justify-start">
              {panels.map((panel) => (
                <TabsTrigger key={panel.key} value={panel.key} className="px-3 py-1.5">
                  {panel.label}
                  <span className="text-muted-foreground text-xs">({panel.count.toLocaleString()})</span>
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="campaigns">
              <CampaignsPanel pages={campaigns} />
            </TabsContent>
            <TabsContent value="donors">
              <DonorsPanel pages={donors} />
            </TabsContent>
            <TabsContent value="beneficiaries">
              <BeneficiariesPanel pages={beneficiaries} />
            </TabsContent>
            <TabsContent value="statements">
              <StatementsSection filter={{ programId: program.id }} />
            </TabsContent>
          </Tabs>
        ) : (
          <p className="text-muted-foreground py-8 text-center">{t("programs.empty")}</p>
        )}
      </div>

      {activeCampaign && (
        <div className="bg-background/95 fixed inset-x-0 bottom-0 z-30 border-t p-3 backdrop-blur lg:hidden">
          <Button size="lg" className="w-full" asChild>
            <Link to={`/campaigns/${activeCampaign.slug}`}>
              <HeartHandshake />
              {t("programs.donateNow")}
            </Link>
          </Button>
        </div>
      )}
    </PublicLayout>
  )
}
