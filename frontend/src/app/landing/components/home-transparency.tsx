"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Copy, FileText, Landmark } from "lucide-react"
import { motion } from "motion/react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { getPublicBank, listStatements } from "@/features/statement/api"
import { periodLabel } from "@/features/statement/utils"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { fadeInUp, revealOnce } from "@/lib/motion"

// How many of the newest statements the home page lists.
const LATEST_STATEMENTS = 3

/**
 * Renders the proof under the donation steps: the club's own bank account and its newest published statements.
 */
export function HomeTransparency() {
  const { t, i18n } = useTranslation()
  const { data: bank } = useQuery({ queryKey: ["settings", "bank", "public"], queryFn: getPublicBank })
  const { data: statements } = useQuery({
    queryKey: ["statements", "public", "latest"],
    queryFn: () => listStatements({ size: LATEST_STATEMENTS }),
  })
  const latest = statements?.content ?? []

  /** Copies the club's bank account number to the clipboard. */
  async function copyAccount() {
    if (!bank) return
    await navigator.clipboard.writeText(bank.bankAccountNo)
    toast.success(t("statements.bank.copied"))
  }

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      whileInView="show"
      viewport={revealOnce}
      className="bg-card mt-14 grid grid-cols-1 overflow-hidden rounded-2xl border shadow-sm lg:grid-cols-5"
    >
      <div className="bg-primary/5 flex flex-col gap-4 border-b p-6 sm:p-8 lg:col-span-2 lg:border-r lg:border-b-0">
        <span className="text-primary flex items-center gap-2 text-sm font-semibold">
          <Landmark className="size-4" />
          {t("statements.bank.title")}
        </span>
        {bank ? (
          <div className="flex flex-col gap-1">
            <span className="text-2xl font-bold tracking-wide break-all tabular-nums">{bank.bankAccountNo}</span>
            <span className="text-muted-foreground text-sm">
              {bank.bankName} · {bank.bankAccountName}
            </span>
          </div>
        ) : null}
        <p className="text-muted-foreground text-sm">{t("home.transparencyDirect")}</p>
        {bank && (
          <Button variant="outline" onClick={copyAccount} className="bg-background w-full sm:w-fit">
            <Copy />
            {t("statements.bank.copy")}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-4 p-6 sm:p-8 lg:col-span-3">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-semibold">{t("home.transparencyStatementsTitle")}</h3>
          <Link
            to="/statements"
            className="text-primary group inline-flex shrink-0 items-center gap-1 text-sm font-medium hover:underline"
          >
            {t("home.viewAll")}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        {latest.length === 0 ? (
          <div className="text-muted-foreground flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-10 text-center text-sm">
            <FileText className="size-7" />
            {t("statements.empty")}
          </div>
        ) : (
          <ul className="divide-border/70 flex flex-col divide-y">
            {latest.map((statement) => (
              <li key={statement.id}>
                <Link to="/statements" className="group flex items-center gap-3 py-3">
                  <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                    <FileText className="size-5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="group-hover:text-primary truncate text-sm font-medium transition-colors">
                      {localized(i18n.language, statement.title, statement.titleEn)}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {periodLabel(t, statement.periodYear, statement.periodMonth)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  )
}
