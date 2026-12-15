"use client"

import { useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { FileSpreadsheet, Upload } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { getErrorMessage } from "@/api/axios"
import { checkDonationRefs, importDonations } from "@/features/donation/api"
import { parseBankStatement, StatementParseError } from "@/features/donation/statement-parser"
import type { ExistingDonationRef, ParsedStatement, StatementRow } from "@/features/donation/types"
import type { CampaignSummary } from "@/types/campaign"
import { formatVnd } from "@/app/campaigns/components/campaign-constants"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

// Same cap as the backend's per-request limit.
const MAX_IMPORT_ROWS = 500

// A statement row plus the admin's choices in the preview table.
interface PreviewRow extends StatementRow {
  duplicate: boolean
  // Title of another campaign that already holds this transaction, or null when it is this one (or new).
  otherCampaignTitle: string | null
  selected: boolean
}

interface ImportDonationsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign: CampaignSummary | null
  // Called after a successful import so the parent can refresh the ledger and campaign totals.
  onImported: () => void
}

/**
 * Formats an ISO yyyy-MM-dd date as dd/MM/yyyy without going through a timezone-shifting Date.
 *
 * @param iso the ISO date string
 */
function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split("-")
  return `${day}/${month}/${year}`
}

/**
 * Dialog that reads an MB Bank statement .xlsx, previews its incoming rows and records the chosen ones as donations.
 *
 * @param open whether the dialog is visible
 * @param onOpenChange invoked when the dialog's open state should change
 * @param campaign the campaign the donations are recorded for
 * @param onImported invoked after a successful import so the parent can refresh the ledger and totals
 */
export function ImportDonationsDialog({ open, onOpenChange, campaign, onImported }: ImportDonationsDialogProps) {
  const { t } = useTranslation()
  const campaignId = campaign?.id ?? null
  const fileInput = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<PreviewRow[]>([])
  const [ignoredDebits, setIgnoredDebits] = useState(0)
  const [duplicatesInFile, setDuplicatesInFile] = useState(0)
  const [skippedLongRefs, setSkippedLongRefs] = useState(0)
  const [fileName, setFileName] = useState("")

  // Clears the preview during render when the dialog opens, so React never paints the previous file first.
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setRows([])
      setIgnoredDebits(0)
      setDuplicatesInFile(0)
      setSkippedLongRefs(0)
      setFileName("")
    }
  }

  const parseMutation = useMutation({
    mutationFn: async (file: File): Promise<ParsedStatement & { existing: Map<string, ExistingDonationRef> }> => {
      const parsed = await parseBankStatement(file)
      if (parsed.rows.length > MAX_IMPORT_ROWS) throw new StatementParseError("noRows")
      const found = await checkDonationRefs(
        campaignId!,
        parsed.rows.map((r) => r.externalRef),
      )
      return { ...parsed, existing: new Map(found.map((f) => [f.externalRef, f])) }
    },
    onSuccess: ({
      rows: parsedRows,
      ignoredDebits: debits,
      duplicatesInFile: repeated,
      skippedLongRefs: tooLong,
      existing,
    }) => {
      setRows(
        parsedRows.map((r) => {
          const hit = existing.get(r.externalRef)
          return {
            ...r,
            duplicate: hit != null,
            otherCampaignTitle: hit && hit.campaignId !== campaignId ? hit.campaignTitle : null,
            selected: hit == null,
          }
        }),
      )
      setIgnoredDebits(debits)
      setDuplicatesInFile(repeated)
      setSkippedLongRefs(tooLong)
    },
    onError: (err) => {
      setRows([])
      toast.error(
        err instanceof StatementParseError ? t(`campaigns.donations.import.error.${err.code}`) : getErrorMessage(err),
      )
    },
  })

  const importMutation = useMutation({
    mutationFn: () =>
      importDonations(
        campaignId!,
        rows
          .filter((r) => r.selected && !r.duplicate)
          .map((r) => ({
            externalRef: r.externalRef,
            amount: r.amount,
            donorName: r.donorName.trim() || null,
            donatedAt: r.donatedAt,
          })),
      ),
    onSuccess: (result) => {
      toast.success(
        t("campaigns.donations.import.done", { count: result.imported, amount: formatVnd(result.totalAmount) }),
      )
      onImported()
      onOpenChange(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  /**
   * Reads the chosen file and builds the preview.
   *
   * @param event the file input change event
   */
  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Resets the input so choosing the same file again still fires a change event.
    event.target.value = ""
    if (!file || campaignId == null) return
    setFileName(file.name)
    parseMutation.mutate(file)
  }

  /**
   * Updates one preview row.
   *
   * @param ref the row's bank transaction number
   * @param patch the fields to change
   */
  function updateRow(ref: string, patch: Partial<PreviewRow>) {
    setRows((current) => current.map((r) => (r.externalRef === ref ? { ...r, ...patch } : r)))
  }

  /**
   * Selects or clears every row that is not already recorded.
   *
   * @param selected whether the rows should be selected
   */
  function setAllSelected(selected: boolean) {
    setRows((current) => current.map((r) => (r.duplicate ? r : { ...r, selected })))
  }

  const importable = rows.filter((r) => !r.duplicate)
  const chosen = importable.filter((r) => r.selected)
  const chosenTotal = chosen.reduce((sum, r) => sum + r.amount, 0)
  const allSelected = importable.length > 0 && chosen.length === importable.length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("campaigns.donations.import.title")}</DialogTitle>
          <DialogDescription>
            {t("campaigns.donations.import.description", { title: campaign?.title })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-3">
          <input ref={fileInput} type="file" accept=".xlsx" className="hidden" onChange={handleFile} />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInput.current?.click()}
            disabled={parseMutation.isPending}
          >
            <Upload />
            {rows.length > 0
              ? t("campaigns.donations.import.chooseAnother")
              : t("campaigns.donations.import.chooseFile")}
          </Button>
          {fileName && (
            <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
              <FileSpreadsheet className="size-4" />
              {parseMutation.isPending ? t("campaigns.donations.import.reading") : fileName}
            </span>
          )}
        </div>

        {rows.length > 0 && (
          <>
            <div className="text-muted-foreground text-sm">
              {t("campaigns.donations.import.summary", {
                total: rows.length,
                fresh: importable.length,
                duplicates: rows.length - importable.length,
                debits: ignoredDebits,
              })}
              {skippedLongRefs > 0 && (
                <span className="text-foreground block font-medium">
                  {t("campaigns.donations.import.skippedLongRefs", { count: skippedLongRefs })}
                </span>
              )}
              {duplicatesInFile > 0 && (
                <span className="text-foreground block font-medium">
                  {t("campaigns.donations.import.repeatedInFile", { count: duplicatesInFile })}
                </span>
              )}
            </div>

            <div className="max-h-[45vh] overflow-y-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-px pl-4">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex">
                            <Checkbox
                              checked={allSelected}
                              disabled={importable.length === 0}
                              onCheckedChange={(v) => setAllSelected(v === true)}
                              aria-label={t("campaigns.donations.import.selectAll")}
                            />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>{t("campaigns.donations.import.selectAll")}</TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead>{t("campaigns.donations.tableDate")}</TableHead>
                    <TableHead>{t("campaigns.donations.tableDonor")}</TableHead>
                    <TableHead className="text-right">{t("campaigns.donations.tableAmount")}</TableHead>
                    <TableHead className="pr-4">{t("campaigns.donations.import.status")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.externalRef} className={r.duplicate ? "opacity-60" : undefined}>
                      <TableCell className="pl-4">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex">
                              <Checkbox
                                checked={r.selected}
                                disabled={r.duplicate}
                                onCheckedChange={(v) => updateRow(r.externalRef, { selected: v === true })}
                                aria-label={t("campaigns.donations.import.selectRow")}
                              />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>{t("campaigns.donations.import.selectRow")}</TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{formatIsoDate(r.donatedAt)}</TableCell>
                      <TableCell>
                        <Input
                          value={r.donorName}
                          disabled={r.duplicate}
                          placeholder={t("campaigns.donations.anonymous")}
                          aria-label={t("campaigns.donations.tableDonor")}
                          onChange={(e) => updateRow(r.externalRef, { donorName: e.target.value })}
                        />
                      </TableCell>
                      <TableCell className="text-right font-medium whitespace-nowrap">{formatVnd(r.amount)}</TableCell>
                      <TableCell className="pr-4">
                        <Badge
                          variant={r.duplicate ? "secondary" : "outline"}
                          className="h-auto max-w-56 justify-start py-0.5 text-left whitespace-normal"
                        >
                          {r.otherCampaignTitle != null
                            ? t("campaigns.donations.import.statusOtherCampaign", { title: r.otherCampaignTitle })
                            : r.duplicate
                              ? t("campaigns.donations.import.statusDuplicate")
                              : t("campaigns.donations.import.statusNew")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="text-sm">
              {t("campaigns.donations.import.selected", { count: chosen.length })}{" "}
              <span className="font-medium">{formatVnd(chosenTotal)}</span>
            </div>
          </>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          {rows.length > 0 && (
            <Button
              type="button"
              disabled={chosen.length === 0 || importMutation.isPending}
              onClick={() => importMutation.mutate()}
            >
              {importMutation.isPending
                ? t("campaigns.donations.import.importing")
                : t("campaigns.donations.import.confirm", { count: chosen.length })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
