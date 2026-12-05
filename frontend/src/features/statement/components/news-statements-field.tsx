"use client"

import { useImperativeHandle, useRef, useState } from "react"
import type { ChangeEvent, Ref } from "react"
import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { FileText, Paperclip, X } from "lucide-react"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { uploadDocument } from "@/features/media/api"
import { createStatement, listStatements } from "@/features/statement/api"
import { formatFileSize, MONTHS, periodLabel } from "@/features/statement/utils"

const MAX_PDF_BYTES = 10 * 1024 * 1024
const MAX_PENDING = 10
const EXISTING_SIZE = 50
const WHOLE_YEAR = "all"
// Earliest period year the backend accepts (StatementRequest's @Min).
const MIN_YEAR = 2000

interface PendingStatement {
  key: string
  file: File
  title: string
  month: string
  year: string
}

export interface NewsStatementsHandle {
  // Checks every queued file's period, flagging invalid ones; true when all can be uploaded.
  validate: () => boolean
  // Uploads and attaches every pending file to the given post; resolves with how many failed.
  commit: (postId: number) => Promise<number>
}

interface NewsStatementsFieldProps {
  // The post being edited, whose already-attached statements are listed read-only; omit when creating.
  postId?: number
  ref?: Ref<NewsStatementsHandle>
}

/**
 * Renders the news form's "Attach statements" block: existing statements plus a queue of new PDFs.
 *
 * @param postId the post being edited, if any
 * @param ref imperative handle exposing {@link NewsStatementsHandle.commit}
 */
export function NewsStatementsField({ postId, ref }: NewsStatementsFieldProps) {
  const { t, i18n } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<PendingStatement[]>([])
  const [showErrors, setShowErrors] = useState(false)

  const { data: existing } = useQuery({
    queryKey: ["statements", "embedded", { postId }],
    queryFn: () => listStatements({ postId, size: EXISTING_SIZE }),
    enabled: postId !== undefined,
  })

  // PDFs upload only after the post is saved, so a failed upload never loses the article.
  useImperativeHandle(ref, () => ({
    /**
     * Flags queued files whose year is invalid and reports whether every file is ready to upload.
     *
     * @return true when no queued file has an invalid year
     */
    validate() {
      const valid = pending.every((item) => isValidYear(item.year))
      setShowErrors(!valid)
      if (!valid) toast.error(t("statements.newsField.invalidYear", { min: MIN_YEAR }))
      return valid
    },
    /**
     * Uploads every queued PDF and attaches it to the post.
     *
     * @param newPostId the saved post's id
     * @return how many files failed
     */
    async commit(newPostId: number) {
      let failed = 0
      for (const item of pending) {
        try {
          const uploaded = await uploadDocument(item.file)
          await createStatement({
            title: item.title.trim() || item.file.name.replace(/\.pdf$/i, ""),
            titleEn: null,
            periodYear: Number(item.year),
            periodMonth: item.month === WHOLE_YEAR ? null : Number(item.month),
            fileUrl: uploaded.url,
            fileSizeBytes: uploaded.sizeBytes,
            originalName: uploaded.originalName,
            programId: null,
            campaignId: null,
            postId: newPostId,
          })
        } catch {
          failed += 1
        }
      }
      setPending([])
      return failed
    },
  }))

  /**
   * Validates the chosen PDFs and adds them to the queue.
   *
   * @param event the input change event
   */
  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ""
    const now = new Date()
    const added: PendingStatement[] = []
    for (const file of files) {
      if (file.type !== "application/pdf") {
        toast.error(t("media.pdf.notPdf"))
        continue
      }
      if (file.size > MAX_PDF_BYTES) {
        toast.error(t("media.pdf.tooLarge"))
        continue
      }
      added.push({
        key: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        title: file.name.replace(/\.pdf$/i, ""),
        month: String(now.getMonth() + 1),
        year: String(now.getFullYear()),
      })
    }
    setPending((current) => [...current, ...added].slice(0, MAX_PENDING))
  }

  /**
   * Patches one queued statement's fields.
   *
   * @param key the queued item's key
   * @param patch the fields to change
   */
  function update(key: string, patch: Partial<Pick<PendingStatement, "title" | "month" | "year">>) {
    setPending((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  }

  return (
    <div className="flex flex-col gap-3">
      {existing?.content.map((statement) => (
        <div key={statement.id} className="flex items-center gap-3 rounded-lg border p-3">
          <FileText className="text-primary size-5 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">
              {localized(i18n.language, statement.title, statement.titleEn)}
            </span>
            <span className="text-muted-foreground text-xs">
              {periodLabel(t, statement.periodYear, statement.periodMonth)}
            </span>
          </div>
        </div>
      ))}

      {pending.map((item) => (
        <div key={item.key} className="flex flex-col gap-2 rounded-lg border border-dashed p-3">
          <div className="flex items-center gap-3">
            <FileText className="text-primary size-5 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{item.file.name}</span>
              <span className="text-muted-foreground text-xs">{formatFileSize(item.file.size)}</span>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("statements.newsField.remove")}
                  onClick={() => setPending((current) => current.filter((p) => p.key !== item.key))}
                >
                  <X />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("statements.newsField.remove")}</TooltipContent>
            </Tooltip>
          </div>
          <Input
            value={item.title}
            onChange={(e) => update(item.key, { title: e.target.value })}
            placeholder={t("statements.form.titlePlaceholder")}
            aria-label={t("statements.form.title")}
          />
          <div className="grid grid-cols-2 gap-2">
            <Select value={item.month} onValueChange={(month) => update(item.key, { month })}>
              <SelectTrigger className="w-full" aria-label={t("statements.form.month")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={WHOLE_YEAR}>{t("statements.form.wholeYear")}</SelectItem>
                {MONTHS.map((month) => (
                  <SelectItem key={month} value={String(month)}>
                    {t("statements.form.monthOption", { month })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              inputMode="numeric"
              value={item.year}
              onChange={(e) => update(item.key, { year: e.target.value })}
              aria-label={t("statements.form.year")}
              aria-invalid={showErrors && !isValidYear(item.year)}
            />
          </div>
        </div>
      ))}

      {pending.length < MAX_PENDING && (
        <Button type="button" variant="outline" className="self-start" onClick={() => inputRef.current?.click()}>
          <Paperclip />
          {t("statements.newsField.add")}
        </Button>
      )}
      <input ref={inputRef} type="file" accept="application/pdf" multiple onChange={onPick} className="hidden" />
      <p className="text-muted-foreground text-xs">{t("statements.form.privacyNote")}</p>
    </div>
  )
}

/**
 * Tells whether a typed period year is a whole number the backend accepts.
 *
 * @param year the year as typed
 * @return true when it is an integer of at least the minimum year
 */
function isValidYear(year: string) {
  const value = Number(year)
  return year.trim() !== "" && Number.isInteger(value) && value >= MIN_YEAR
}
