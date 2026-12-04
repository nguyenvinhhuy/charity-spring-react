"use client"

import { useState } from "react"
import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Banknote, Copy, FileText, FolderOpen, ShieldCheck } from "lucide-react"
import { formatVnd, localized } from "@/app/campaigns/components/campaign-constants"
import { PublicLayout } from "@/components/layouts/public-layout"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getPublicBank, getStatementSummary, getStatementYears, listStatements } from "@/features/statement/api"
import { StatementCard } from "@/features/statement/components/statement-card"
import { useStatementViewer } from "@/features/statement/hooks"
import { groupByPeriod, periodLabel } from "@/features/statement/utils"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 12
const SKELETON_COUNT = 3

interface StatTileProps {
  icon: typeof FileText
  label: string
  value: string
}

/**
 * One headline number with an icon, used in the summary strip.
 *
 * @param icon the tile's icon
 * @param label what the number is
 * @param value the formatted number
 */
function StatTile({ icon: Icon, label, value }: StatTileProps) {
  return (
    <div className="bg-card flex items-center gap-3 rounded-xl border p-4">
      <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-lg leading-tight font-bold">{value}</span>
        <span className="text-muted-foreground text-xs">{label}</span>
      </div>
    </div>
  )
}

/** Public "financial transparency" page: headline numbers, the club's bank account, and statements by month. */
export default function StatementsPage() {
  const { t, i18n } = useTranslation()
  const { open, viewer } = useStatementViewer()
  const [year, setYear] = useState<number | null>(null)

  const { data: summary } = useQuery({ queryKey: ["statements", "summary"], queryFn: getStatementSummary })
  const { data: years = [] } = useQuery({ queryKey: ["statements", "years"], queryFn: getStatementYears })
  const { data: bank } = useQuery({ queryKey: ["settings", "bank", "public"], queryFn: getPublicBank })

  const list = useInfiniteQuery({
    queryKey: ["statements", "public", { year }],
    queryFn: ({ pageParam }) => listStatements({ year: year ?? undefined, page: pageParam, size: PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page.number + 1 < last.page.totalPages ? last.page.number + 1 : undefined),
  })
  const groups = groupByPeriod(list.data?.pages.flatMap((p) => p.content) ?? [])

  /** Copies the club's bank account number to the clipboard. */
  async function copyAccount() {
    if (!bank) return
    await navigator.clipboard.writeText(bank.bankAccountNo)
    toast.success(t("statements.bank.copied"))
  }

  const latestPeriod =
    summary?.latestPeriodYear != null ? periodLabel(t, summary.latestPeriodYear, summary.latestPeriodMonth) : "—"

  return (
    <PublicLayout title={t("statements.title")} description={t("statements.description")}>
      <div className="flex flex-col gap-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile
            icon={Banknote}
            label={t("statements.stat.totalRaised")}
            value={formatVnd(summary?.totalRaised ?? 0)}
          />
          <StatTile icon={FolderOpen} label={t("statements.stat.fileCount")} value={String(summary?.fileCount ?? 0)} />
          <StatTile icon={ShieldCheck} label={t("statements.stat.latestPeriod")} value={latestPeriod} />
        </div>

        {bank && (
          <div className="bg-primary/5 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-muted-foreground text-xs">{t("statements.bank.title")}</span>
              <span className="text-lg font-bold tracking-wide break-all">{bank.bankAccountNo}</span>
              <span className="text-muted-foreground text-sm">
                {bank.bankName} · {bank.bankAccountName}
              </span>
            </div>
            <Button variant="outline" onClick={copyAccount} className="shrink-0">
              <Copy />
              {t("statements.bank.copy")}
            </Button>
          </div>
        )}

        {years.length > 0 && (
          <div
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0"
            role="group"
            aria-label={t("statements.filter.year")}
          >
            {[null, ...years].map((y) => (
              <button
                key={y ?? "all"}
                type="button"
                onClick={() => setYear(y)}
                aria-pressed={year === y}
                className={cn(
                  "h-9 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors",
                  year === y ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted",
                )}
              >
                {y ?? t("statements.filter.all")}
              </button>
            ))}
          </div>
        )}

        {list.isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed py-14 text-center text-sm">
            <FileText className="size-8" />
            {t("statements.empty")}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((group) => (
              <section key={group.key} className="flex flex-col gap-3">
                <h2 className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">
                  {periodLabel(t, group.year, group.month)}
                </h2>
                {group.items.map((statement) => (
                  <StatementCard
                    key={statement.id}
                    statement={statement}
                    onView={(s) => open(s.fileUrl, localized(i18n.language, s.title, s.titleEn))}
                  />
                ))}
              </section>
            ))}
            {list.hasNextPage && (
              <Button
                variant="outline"
                className="self-center"
                onClick={() => list.fetchNextPage()}
                disabled={list.isFetchingNextPage}
              >
                {list.isFetchingNextPage ? t("statements.loading") : t("statements.loadMore")}
              </Button>
            )}
          </div>
        )}
      </div>
      {viewer}
    </PublicLayout>
  )
}
