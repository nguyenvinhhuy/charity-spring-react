"use client"

import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { FileText } from "lucide-react"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { listStatements } from "@/features/statement/api"
import { StatementCard } from "@/features/statement/components/statement-card"
import { useStatementViewer } from "@/features/statement/hooks"
import type { ListStatementsParams } from "@/features/statement/types"

const SECTION_PAGE_SIZE = 50

interface StatementsSectionProps {
  /** Which owner statements to show (post, campaign or program id). */
  filter: Pick<ListStatementsParams, "postId" | "campaignId" | "programId">
}

/**
 * Embedded "Statement documents" block for a news, campaign or program detail page; renders nothing when there are none.
 *
 * @param filter which owner's statements to show
 */
export function StatementsSection({ filter }: StatementsSectionProps) {
  const { t, i18n } = useTranslation()
  const { open, viewer } = useStatementViewer()
  const { data } = useQuery({
    queryKey: ["statements", "embedded", filter],
    queryFn: () => listStatements({ ...filter, size: SECTION_PAGE_SIZE }),
  })
  const statements = data?.content ?? []
  if (statements.length === 0) return null

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <FileText className="text-primary size-5" />
        {t("statements.attachments", { count: statements.length })}
      </h2>
      <div className="flex flex-col gap-3">
        {statements.map((statement) => (
          <StatementCard
            key={statement.id}
            statement={statement}
            onView={(s) => open(s.fileUrl, localized(i18n.language, s.title, s.titleEn))}
          />
        ))}
      </div>
      {viewer}
    </section>
  )
}
