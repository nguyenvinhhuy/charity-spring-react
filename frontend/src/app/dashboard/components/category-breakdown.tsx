"use client"

import { useTranslation } from "react-i18next"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { CategoryAmount } from "@/types/dashboard"
import { categoryLabel, formatVnd } from "@/app/campaigns/components/campaign-constants"
import { cn } from "@/lib/utils"

interface CategoryBreakdownProps {
  items: CategoryAmount[]
}

/**
 * Renders donation totals by campaign category as a ranked list with thin share bars.
 *
 * @param items the donation totals grouped by category
 */
export function CategoryBreakdown({ items }: CategoryBreakdownProps) {
  const { t } = useTranslation()
  const rows = [...items].sort((a, b) => b.amount - a.amount)
  const total = rows.reduce((sum, row) => sum + row.amount, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.categoryBreakdown.title")}</CardTitle>
        <CardDescription>{t("dashboard.categoryBreakdown.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center text-sm">{t("dashboard.noData")}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {rows.map((row, index) => {
              const share = total > 0 ? Math.round((row.amount / total) * 100) : 0
              return (
                <li key={row.category} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate">{categoryLabel(t, row.category)}</span>
                    <span className="text-muted-foreground shrink-0 tabular-nums">
                      {formatVnd(row.amount)} · {share}%
                    </span>
                  </div>
                  <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                    {/* Only the largest category carries the accent; the rest stay neutral. */}
                    <div
                      className={cn("h-full rounded-full", index === 0 ? "bg-primary" : "bg-muted-foreground/40")}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
