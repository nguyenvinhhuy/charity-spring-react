"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Link, useSearchParams } from "react-router"
import { ChevronLeft, ChevronRight, Search, SearchX } from "lucide-react"
import { useTranslation } from "react-i18next"
import { PublicLayout } from "@/components/layouts/public-layout"
import { getPublicCampaignStats, listCampaigns } from "@/api/campaigns"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import type { CampaignStatus } from "@/types/campaign"
import { isFirstPage, isLastPage } from "@/types/common"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { formatVnd, localized, statusLabel } from "@/app/campaigns/components/campaign-constants"
import { ProgramIcon } from "@/features/program/components/program-icon"
import { GROUP_DOT_CLASSES, GROUP_HEADER_CLASSES, groupLabel, PROGRAM_GROUPS } from "@/features/program/constants"
import { useProgramsQuery } from "@/features/program/hooks"
import type { ProgramGroup } from "@/features/program/types"
import { CampaignCard } from "@/shared/components/campaign-card"

const PAGE_SIZE = 12
const SKELETON_COUNT = 6
const DEFAULT_STATUS = "ACTIVE"
// At or below this many results the cards switch to the full-width horizontal layout.
const HORIZONTAL_MAX_RESULTS = 2
const STATS_STALE_MS = 60_000

// Public statuses selectable in the list filter: DRAFT and ARCHIVED campaigns must never be reachable here.
type PublicCampaignStatus = Extract<CampaignStatus, "ACTIVE" | "COMPLETED" | "CLOSED">

const PUBLIC_STATUS_OPTIONS: PublicCampaignStatus[] = ["ACTIVE", "COMPLETED", "CLOSED"]

/**
 * Renders a pill-shaped toggle chip; a group chip shows its color dot and fills with that color when selected.
 *
 * @param selected whether the chip is the active choice
 * @param onClick invoked when the chip is pressed
 * @param group the program group whose color the chip uses; omit for the neutral "all" chip
 * @param children the chip label
 */
function FilterChip({
  selected,
  onClick,
  group,
  children,
}: {
  selected: boolean
  onClick: () => void
  group?: ProgramGroup
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors",
        selected
          ? cn("border-transparent", group ? GROUP_HEADER_CLASSES[group] : "bg-primary text-primary-foreground")
          : "bg-background hover:bg-muted",
      )}
    >
      {group && !selected && (
        <span className={cn("size-2.5 rounded-full", GROUP_DOT_CLASSES[group])} aria-hidden="true" />
      )}
      {children}
    </button>
  )
}

/** Renders the public totals (raised, running campaigns, donations) as a compact strip above the filters. */
function StatsStrip() {
  const { t } = useTranslation()
  const { data } = useQuery({
    queryKey: ["campaigns", "public", "stats"],
    queryFn: getPublicCampaignStats,
    staleTime: STATS_STALE_MS,
  })
  if (!data) return <Skeleton className="h-20 rounded-xl" />
  const items = [
    { value: formatVnd(data.totalRaised), label: t("home.statsRaised") },
    { value: String(data.activeCount), label: t("home.statsCampaigns") },
    { value: String(data.totalDonors), label: t("home.statsDonors") },
  ]
  return (
    <dl className="bg-card grid grid-cols-3 divide-x rounded-xl border py-4 text-center shadow-sm">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col-reverse gap-0.5 px-2">
          <dt className="text-muted-foreground text-xs leading-tight sm:text-sm">{item.label}</dt>
          <dd className="truncate text-base font-bold tracking-tight sm:text-2xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Renders the public campaign list page: totals, group and program chips, status tabs, search and a card grid. */
export default function PublicCampaignsPage() {
  const { t, i18n } = useTranslation()
  const [params, setParams] = useSearchParams()
  const { data: programs = [] } = useProgramsQuery()

  const programSlug = params.get("program")
  const selectedProgram = programs.find((p) => p.slug === programSlug) ?? null
  const urlGroup = params.get("group") as ProgramGroup | null
  const group = selectedProgram?.programGroup ?? (PROGRAM_GROUPS.includes(urlGroup as ProgramGroup) ? urlGroup : null)
  const statusParam = params.get("status") as PublicCampaignStatus | null
  const statusFilter = PUBLIC_STATUS_OPTIONS.includes(statusParam as PublicCampaignStatus)
    ? (statusParam as PublicCampaignStatus)
    : DEFAULT_STATUS
  const search = params.get("q") ?? ""
  const page = Number(params.get("page")) || 0
  const debouncedSearch = useDebouncedValue(search)
  const groupPrograms = group ? programs.filter((p) => p.programGroup === group) : []
  const hasFilters = group !== null || search !== "" || statusFilter !== DEFAULT_STATUS

  /**
   * Updates the filter state in the URL, resetting to the first page unless the page itself is being changed.
   *
   * @param changes the query keys to set; a null or empty value removes the key
   */
  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    if (!("page" in changes)) next.delete("page")
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  const { data, isLoading: loading } = useQuery({
    queryKey: ["campaigns", "public", { page, statusFilter, debouncedSearch, group, programId: selectedProgram?.id }],
    queryFn: () =>
      listCampaigns({
        page,
        size: PAGE_SIZE,
        status: statusFilter,
        search: debouncedSearch || undefined,
        group: selectedProgram ? undefined : (group ?? undefined),
        programId: selectedProgram?.id,
      }),
    // Keeps the previous page/filter's cards on screen while the next one loads.
    placeholderData: keepPreviousData,
  })

  const campaigns = data?.content ?? []
  const horizontal =
    campaigns.length > 0 && campaigns.length <= HORIZONTAL_MAX_RESULTS && (data?.page.totalPages ?? 1) <= 1

  return (
    <PublicLayout title={t("campaignsPublic.title")} description={t("campaignsPublic.description")}>
      <div className="flex flex-col gap-6">
        <StatsStrip />

        <div className="flex flex-col gap-3">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
            <FilterChip selected={group === null} onClick={() => update({ group: null, program: null })}>
              {t("campaignsPublic.filter.all")}
            </FilterChip>
            {PROGRAM_GROUPS.map((g) => (
              <FilterChip key={g} group={g} selected={group === g} onClick={() => update({ group: g, program: null })}>
                {groupLabel(t, g)}
              </FilterChip>
            ))}
          </div>
          {groupPrograms.length > 0 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
              {groupPrograms.map((p) => (
                <FilterChip
                  key={p.id}
                  selected={selectedProgram?.id === p.id}
                  onClick={() => update({ program: selectedProgram?.id === p.id ? null : p.slug })}
                >
                  {localized(i18n.language, p.name, p.nameEn)}
                </FilterChip>
              ))}
            </div>
          )}
        </div>

        {selectedProgram && (
          <Card className="py-4">
            <CardContent className="flex flex-wrap items-center gap-4 px-4">
              <ProgramIcon
                icon={selectedProgram.icon}
                group={selectedProgram.programGroup}
                thumbnailUrl={selectedProgram.thumbnailUrl}
              />
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold break-words">
                  {localized(i18n.language, selectedProgram.name, selectedProgram.nameEn)}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {[
                    localized(i18n.language, selectedProgram.scheduleNote ?? "", selectedProgram.scheduleNoteEn),
                    t("campaignsPublic.programRaised", { amount: formatVnd(selectedProgram.stats.totalRaised) }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to={`/programs/${selectedProgram.slug}`}>{t("campaignsPublic.programPage")}</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={statusFilter}
            onValueChange={(value) => update({ status: value === DEFAULT_STATUS ? null : value })}
          >
            <TabsList className="w-full sm:w-auto">
              {PUBLIC_STATUS_OPTIONS.map((status) => (
                <TabsTrigger key={status} value={status} className="flex-1 sm:flex-none">
                  {statusLabel(t, status)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground text-sm whitespace-nowrap max-sm:hidden">
              {t("campaignsPublic.total", { count: data?.page.totalElements ?? 0 })}
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => update({ q: e.target.value })}
                placeholder={t("campaignsPublic.searchPlaceholder")}
                aria-label={t("campaignsPublic.searchPlaceholder")}
                className="w-full pl-9"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <Skeleton key={i} className="h-72 rounded-xl" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-4 py-14 text-center">
            <span className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-full">
              <SearchX className="size-7" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">{t("campaignsPublic.emptyTitle")}</h2>
              <p className="text-muted-foreground max-w-md text-sm">{t("campaignsPublic.empty")}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {hasFilters && (
                <Button variant="outline" onClick={() => setParams({}, { replace: true })}>
                  {t("campaignsPublic.filter.clear")}
                </Button>
              )}
              {statusFilter === DEFAULT_STATUS && (
                <Button variant="outline" onClick={() => update({ status: "COMPLETED" })}>
                  {t("campaignsPublic.viewCompleted")}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className={cn("grid grid-cols-1 gap-6", !horizontal && "sm:grid-cols-2 lg:grid-cols-3")}>
            {campaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} horizontal={horizontal} />
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-4">
          <span className="text-muted-foreground text-sm">
            {t("common.page", {
              current: (data?.page.number ?? 0) + 1,
              total: Math.max(1, data?.page.totalPages ?? 1),
            })}
          </span>
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.previousPage")}
                  disabled={loading || (data ? isFirstPage(data.page) : true)}
                  onClick={() => update({ page: String(Math.max(0, page - 1)) })}
                >
                  <ChevronLeft />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("common.previousPage")}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.nextPage")}
                  disabled={loading || (data ? isLastPage(data.page) : true)}
                  onClick={() => update({ page: String(page + 1) })}
                >
                  <ChevronRight />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("common.nextPage")}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}
