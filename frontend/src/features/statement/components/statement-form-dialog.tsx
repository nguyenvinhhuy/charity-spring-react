"use client"

import { useMemo, useRef, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import { z } from "zod"
import { toast } from "sonner"
import { getErrorMessage } from "@/api/axios"
import { listCampaigns } from "@/api/campaigns"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PdfUploadField, type PdfUploadHandle } from "@/features/media/components/pdf-upload-field"
import { createStatement, updateStatement } from "@/features/statement/api"
import type { Statement, StatementRequest } from "@/features/statement/types"
import { MONTHS } from "@/features/statement/utils"

const TITLE_MAX = 200
const MIN_YEAR = 2000
const MAX_YEAR = 2100
const CAMPAIGN_OPTIONS_SIZE = 100
const WHOLE_YEAR = "all"
const NO_CAMPAIGN = "none"

interface StatementFormValues {
  title: string
  titleEn: string
  year: string
  month: string
  campaignId: string
}

/**
 * Builds the statement form's zod schema with localized validation messages.
 *
 * @param t the translation function
 */
function buildStatementSchema(t: TFunction) {
  return z.object({
    title: z.string().min(1, t("statements.form.titleRequired")).max(TITLE_MAX, t("statements.form.titleMax")),
    titleEn: z.string().max(TITLE_MAX, t("statements.form.titleMax")),
    year: z
      .number(t("statements.form.yearInvalid"))
      .int(t("statements.form.yearInvalid"))
      .min(MIN_YEAR, t("statements.form.yearInvalid"))
      .max(MAX_YEAR, t("statements.form.yearInvalid")),
  })
}

/** Default values for a brand-new statement: the current month and year. */
function emptyValues(): StatementFormValues {
  const now = new Date()
  return {
    title: "",
    titleEn: "",
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1),
    campaignId: NO_CAMPAIGN,
  }
}

/**
 * Maps a statement into flat form values.
 *
 * @param statement the statement being edited
 */
function toValues(statement: Statement): StatementFormValues {
  return {
    title: statement.title,
    titleEn: statement.titleEn ?? "",
    year: String(statement.periodYear),
    month: statement.periodMonth === null ? WHOLE_YEAR : String(statement.periodMonth),
    campaignId: statement.campaignId === null ? NO_CAMPAIGN : String(statement.campaignId),
  }
}

interface StatementFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When set, the dialog edits this statement; otherwise it creates a new one. */
  statement?: Statement | null
  onSaved: () => void | Promise<void>
}

/**
 * Admin dialog for creating a statement (PDF + period + optional campaign) or editing an existing one.
 *
 * @param open whether the dialog is visible
 * @param onOpenChange invoked when the dialog's open state should change
 * @param statement when set, the dialog edits this statement; otherwise it creates a new one
 * @param onSaved invoked after a successful create or update
 */
export function StatementFormDialog({ open, onOpenChange, statement, onSaved }: StatementFormDialogProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => buildStatementSchema(t), [t])
  const isEdit = Boolean(statement)
  const [values, setValues] = useState<StatementFormValues>(emptyValues)
  const pdfRef = useRef<PdfUploadHandle>(null)
  const [committing, setCommitting] = useState(false)

  // Resets the fields the moment the dialog opens for a (possibly different) statement, during render.
  const openKey = open ? (statement?.id ?? "new") : null
  const [lastOpenKey, setLastOpenKey] = useState<typeof openKey>(null)
  if (openKey !== null && openKey !== lastOpenKey) {
    setLastOpenKey(openKey)
    setValues(statement ? toValues(statement) : emptyValues())
  }

  const { data: campaigns } = useQuery({
    queryKey: ["campaigns", "statement-options"],
    queryFn: () => listCampaigns({ size: CAMPAIGN_OPTIONS_SIZE }),
    enabled: open,
  })

  const saveMutation = useMutation({
    mutationFn: (payload: StatementRequest) =>
      statement ? updateStatement(statement.id, payload) : createStatement(payload),
    onSuccess: async () => {
      toast.success(statement ? t("statements.toast.updated") : t("statements.toast.created"))
      await onSaved()
      onOpenChange(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  /**
   * Fills the title from the picked file's name when the title is still empty.
   *
   * @param file the picked PDF
   */
  function handlePick(file: File | null) {
    if (!file) return
    setValues((v) => (v.title.trim() ? v : { ...v, title: file.name.replace(/\.pdf$/i, "") }))
  }

  /** Validates the form, uploads the PDF if a new one was picked, and submits the request. */
  async function handleSave() {
    const parsed = schema.safeParse({
      title: values.title.trim(),
      titleEn: values.titleEn.trim(),
      year: Number(values.year),
    })
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message)
      return
    }
    let file = statement
      ? { url: statement.fileUrl, sizeBytes: statement.fileSizeBytes, originalName: statement.originalName }
      : null
    setCommitting(true)
    try {
      const uploaded = await pdfRef.current?.commit()
      if (uploaded) file = { url: uploaded.url, sizeBytes: uploaded.sizeBytes, originalName: uploaded.originalName }
    } catch {
      return // PdfUploadField already surfaced the upload error.
    } finally {
      setCommitting(false)
    }
    if (!file) {
      toast.error(t("statements.form.fileRequired"))
      return
    }
    saveMutation.mutate({
      title: parsed.data.title,
      titleEn: parsed.data.titleEn || null,
      periodYear: parsed.data.year,
      periodMonth: values.month === WHOLE_YEAR ? null : Number(values.month),
      fileUrl: file.url,
      fileSizeBytes: file.sizeBytes,
      originalName: file.originalName,
      programId: statement?.programId ?? null,
      campaignId: values.campaignId === NO_CAMPAIGN ? null : Number(values.campaignId),
      postId: statement?.postId ?? null,
    })
  }

  const busy = saveMutation.isPending || committing

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("statements.form.editTitle") : t("statements.manage.add")}</DialogTitle>
          <DialogDescription>
            {isEdit ? t("statements.form.editDescription") : t("statements.form.createDescription")}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>{t("statements.form.file")}</Label>
              <PdfUploadField
                ref={pdfRef}
                onPick={handlePick}
                current={
                  statement
                    ? { name: statement.originalName ?? statement.title, sizeBytes: statement.fileSizeBytes }
                    : null
                }
              />
              <p className="text-muted-foreground text-xs">{t("statements.form.privacyNote")}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("statements.form.title")}</Label>
              <Input
                value={values.title}
                onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
                placeholder={t("statements.form.titlePlaceholder")}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("statements.form.titleEn")}</Label>
              <Input value={values.titleEn} onChange={(e) => setValues((v) => ({ ...v, titleEn: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>{t("statements.form.month")}</Label>
                <Select value={values.month} onValueChange={(month) => setValues((v) => ({ ...v, month }))}>
                  <SelectTrigger className="w-full">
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
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>{t("statements.form.year")}</Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  value={values.year}
                  onChange={(e) => setValues((v) => ({ ...v, year: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("statements.form.campaign")}</Label>
              <Select
                value={values.campaignId}
                onValueChange={(campaignId) => setValues((v) => ({ ...v, campaignId }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CAMPAIGN}>{t("statements.form.noCampaign")}</SelectItem>
                  {campaigns?.content.map((campaign) => (
                    <SelectItem key={campaign.id} value={String(campaign.id)}>
                      {campaign.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("statements.manage.cancel")}
          </Button>
          <Button type="button" onClick={handleSave} disabled={busy}>
            {busy ? t("statements.form.saving") : isEdit ? t("statements.form.save") : t("statements.manage.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
