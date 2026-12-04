"use client"

import { useTranslation } from "react-i18next"
import { Download, Eye, FileText } from "lucide-react"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { Button } from "@/components/ui/button"
import type { Statement } from "@/features/statement/types"
import { downloadUrl, formatFileSize, isHostedPdf, periodLabel } from "@/features/statement/utils"

interface StatementCardProps {
  statement: Statement
  /** Invoked when the user taps "View". */
  onView: (statement: Statement) => void
}

/**
 * A row/card for one statement: PDF icon, localized title, period and size, with View and Download buttons.
 *
 * @param statement the statement to show
 * @param onView invoked when the user taps "View"
 */
export function StatementCard({ statement, onView }: StatementCardProps) {
  const { t, i18n } = useTranslation()
  const title = localized(i18n.language, statement.title, statement.titleEn)
  const hosted = isHostedPdf(statement.fileUrl)

  return (
    <div className="bg-card flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
          <FileText className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="line-clamp-2 text-sm font-semibold break-words sm:text-base">{title}</h3>
          <p className="text-muted-foreground text-xs">
            {periodLabel(t, statement.periodYear, statement.periodMonth)}
            {statement.fileSizeBytes ? ` · PDF · ${formatFileSize(statement.fileSizeBytes)}` : ""}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={() => onView(statement)}>
          <Eye />
          {t("statements.view")}
        </Button>
        <Button size="sm" className="flex-1 sm:flex-none" asChild>
          <a
            href={downloadUrl(statement.fileUrl)}
            {...(hosted ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          >
            <Download />
            {t("statements.download")}
          </a>
        </Button>
      </div>
    </div>
  )
}
