"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { addDonation, deleteDonation, listDonations } from "@/api/donations"
import { getErrorMessage } from "@/api/axios"
import type { CampaignSummary } from "@/types/campaign"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DateInput } from "@/shared/components/date-input"
import { MoneyInput } from "@/shared/components/money-input"
import { Label } from "@/components/ui/label"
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
import { ImportDonationsDialog } from "@/features/donation/components/import-donations-dialog"
import { formatVnd } from "./campaign-constants"
import { formatDate } from "@/shared/lib/date-format"

interface DonationsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign: CampaignSummary | null
  /** Called after any change so the parent can refresh the campaign totals. */
  onChanged: () => void
}

/** Returns today's date as a yyyy-MM-dd string for the date input default. */
function today(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Dialog to record and manage a campaign's donation ledger (admin only).
 *
 * @param open whether the dialog is visible
 * @param onOpenChange invoked when the dialog's open state should change
 * @param campaign the campaign whose donations are being managed
 * @param onChanged invoked after any change so the parent can refresh the campaign totals
 */
export function DonationsDialog({ open, onOpenChange, campaign, onChanged }: DonationsDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const campaignId = campaign?.id ?? null

  const [amount, setAmount] = useState("")
  const [donorName, setDonorName] = useState("")
  const [donatedAt, setDonatedAt] = useState(today())
  const [importOpen, setImportOpen] = useState(false)

  // Resets the fields during render rather than in an effect so React never paints the stale values first.
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setAmount("")
      setDonorName("")
      setDonatedAt(today())
    }
  }

  const { data: donationsPage, isLoading: loading } = useQuery({
    queryKey: ["donations", campaignId],
    queryFn: () => listDonations(campaignId!, { size: 50 }),
    enabled: open && campaignId != null,
  })
  const donations = donationsPage?.content ?? []

  /** Refetches this campaign's donation ledger. */
  function refreshDonations() {
    if (campaignId != null) void queryClient.invalidateQueries({ queryKey: ["donations", campaignId] })
  }

  const addMutation = useMutation({
    mutationFn: (payload: { amount: number; donorName: string | null; donatedAt: string }) =>
      addDonation(campaignId!, { ...payload, note: null }),
    onSuccess: () => {
      toast.success(t("campaigns.donations.added"))
      setAmount("")
      setDonorName("")
      refreshDonations()
      onChanged()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDonation(campaignId!, id),
    onSuccess: () => {
      toast.success(t("campaigns.donations.deleted"))
      refreshDonations()
      onChanged()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  /** Validates and records a new donation. */
  function handleAdd() {
    if (campaignId == null) return
    if (Number(amount) <= 0) {
      toast.error(t("campaigns.donations.amountMustBePositive"))
      return
    }
    addMutation.mutate({
      amount: Number(amount),
      donorName: donorName.trim() ? donorName.trim() : null,
      donatedAt,
    })
  }

  const total = donations.reduce((sum, d) => sum + d.amount, 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("campaigns.donations.title")}</DialogTitle>
          <DialogDescription>{campaign?.title}</DialogDescription>
        </DialogHeader>

        {/* Add form */}
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-amount">{t("campaigns.donations.amountLabel")}</Label>
            <MoneyInput
              id="don-amount"
              value={amount === "" ? null : Number(amount)}
              onValueChange={(v) => setAmount(v == null ? "" : String(v))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-donor">{t("campaigns.donations.donorLabel")}</Label>
            <Input
              id="don-donor"
              value={donorName}
              placeholder={t("campaigns.donations.anonymous")}
              onChange={(e) => setDonorName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-date">{t("campaigns.donations.dateLabel")}</Label>
            <DateInput id="don-date" value={donatedAt} onChange={setDonatedAt} />
          </div>
          <Button type="button" onClick={handleAdd} disabled={addMutation.isPending}>
            {addMutation.isPending ? t("campaigns.donations.adding") : t("campaigns.donations.addButton")}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload />
            {t("campaigns.donations.import.button")}
          </Button>
        </div>

        <div className="text-muted-foreground text-sm">
          {t("campaigns.donations.totalRecorded")}{" "}
          <span className="text-foreground font-medium">{formatVnd(total)}</span>
          {" · "}
          {t("campaigns.donations.count", { count: donations.length })}
        </div>

        <Table containerClassName="min-h-0 flex-1 overflow-y-auto rounded-md border">
          <TableHeader className="bg-background sticky top-0 z-10">
            <TableRow>
              <TableHead className="pl-4">{t("campaigns.donations.tableDate")}</TableHead>
              <TableHead>{t("campaigns.donations.tableDonor")}</TableHead>
              <TableHead className="text-right">{t("campaigns.donations.tableAmount")}</TableHead>
              <TableHead className="w-px pr-4 text-center whitespace-nowrap">{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground py-8 text-center">
                  {t("common.loading")}
                </TableCell>
              </TableRow>
            ) : donations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground py-8 text-center">
                  {t("campaigns.donations.empty")}
                </TableCell>
              </TableRow>
            ) : (
              donations.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="pl-4">{formatDate(d.donatedAt)}</TableCell>
                  <TableCell className="break-words whitespace-normal">
                    {d.donorName ?? t("campaigns.donations.anonymous")}
                  </TableCell>
                  <TableCell className="text-right font-medium">{formatVnd(d.amount)}</TableCell>
                  <TableCell className="pr-4 text-center">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(d.id)}
                          aria-label={t("common.delete")}
                        >
                          <Trash2 className="text-destructive" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("common.delete")}</TooltipContent>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
      <ImportDonationsDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        campaign={campaign}
        onImported={() => {
          refreshDonations()
          onChanged()
        }}
      />
    </Dialog>
  )
}
