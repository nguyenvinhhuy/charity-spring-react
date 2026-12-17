"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { getErrorMessage } from "@/api/axios"
import { formatVnd } from "@/app/campaigns/components/campaign-constants"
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
import { DateInput } from "@/shared/components/date-input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MoneyInput } from "@/shared/components/money-input"
import {
  createBeneficiary,
  deleteBeneficiary,
  listBeneficiariesManage,
  updateBeneficiary,
} from "@/features/program/api"
import type { Beneficiary, BeneficiaryRequest, ProgramDetail } from "@/features/program/types"

const LIST_SIZE = 100
const NAME_MAX = 150
const DESCRIPTION_MAX = 500

interface BeneficiaryFormValues {
  fullName: string
  area: string
  supportDescription: string
  amount: number | null
  supportedOn: string
  note: string
}

// Default values for a brand-new recipient.
const EMPTY_VALUES: BeneficiaryFormValues = {
  fullName: "",
  area: "",
  supportDescription: "",
  amount: null,
  supportedOn: "",
  note: "",
}

/**
 * Maps a recipient into flat form values.
 *
 * @param beneficiary the recipient being edited
 */
function toValues(beneficiary: Beneficiary): BeneficiaryFormValues {
  return {
    fullName: beneficiary.fullName,
    area: beneficiary.area ?? "",
    supportDescription: beneficiary.supportDescription,
    amount: beneficiary.amount,
    supportedOn: beneficiary.supportedOn ?? "",
    note: beneficiary.note ?? "",
  }
}

/**
 * Turns a blank string into null.
 *
 * @param value the trimmed text
 */
function orNull(value: string): string | null {
  return value === "" ? null : value
}

interface BeneficiariesDialogProps {
  program: ProgramDetail | null
  onOpenChange: (open: boolean) => void
  onChanged: () => void | Promise<void>
}

/**
 * Admin dialog listing a program's support recipients with an inline add and edit form.
 *
 * @param program the program whose recipients to manage, or null while closed
 * @param onOpenChange invoked when the dialog should close
 * @param onChanged invoked after any add, edit or delete, so the caller can refresh its figures
 */
export function BeneficiariesDialog({ program, onOpenChange, onChanged }: BeneficiariesDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const programId = program?.id
  const [editing, setEditing] = useState<Beneficiary | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [values, setValues] = useState<BeneficiaryFormValues>(EMPTY_VALUES)

  const { data, isLoading } = useQuery({
    queryKey: ["programs", "beneficiaries", programId],
    queryFn: () => listBeneficiariesManage(programId!, { size: LIST_SIZE }),
    enabled: programId !== undefined,
  })
  const rows = data?.content ?? []

  /** Refetches the recipient list and tells the caller its figures changed. */
  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["programs"] })
    await onChanged()
  }

  const saveMutation = useMutation({
    mutationFn: (payload: BeneficiaryRequest) =>
      editing ? updateBeneficiary(programId!, editing.id, payload) : createBeneficiary(programId!, payload),
    onSuccess: async () => {
      toast.success(
        editing ? t("programsManage.beneficiaries.toast.updated") : t("programsManage.beneficiaries.toast.created"),
      )
      await refresh()
      closeForm()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (beneficiary: Beneficiary) => deleteBeneficiary(programId!, beneficiary.id),
    onSuccess: async () => {
      toast.success(t("programsManage.beneficiaries.toast.deleted"))
      await refresh()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  /** Hides the inline form and clears what was being edited. */
  function closeForm() {
    setFormOpen(false)
    setEditing(null)
  }

  /** Shows the inline form empty, for a new recipient. */
  function openCreate() {
    setEditing(null)
    setValues(EMPTY_VALUES)
    setFormOpen(true)
  }

  /**
   * Shows the inline form filled with the given recipient.
   *
   * @param beneficiary the recipient to edit
   */
  function openEdit(beneficiary: Beneficiary) {
    setEditing(beneficiary)
    setValues(toValues(beneficiary))
    setFormOpen(true)
  }

  /**
   * Updates one field of the inline form.
   *
   * @param key the field name
   * @param value the new value
   */
  function setField<K extends keyof BeneficiaryFormValues>(key: K, value: BeneficiaryFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }))
  }

  /** Validates the inline form and submits the recipient. */
  function handleSave() {
    const fullName = values.fullName.trim()
    const supportDescription = values.supportDescription.trim()
    if (!fullName) return void toast.error(t("programsManage.beneficiaries.nameRequired"))
    if (!supportDescription) return void toast.error(t("programsManage.beneficiaries.descriptionRequired"))
    saveMutation.mutate({
      fullName,
      area: orNull(values.area.trim()),
      supportDescription,
      amount: values.amount,
      supportedOn: orNull(values.supportedOn),
      note: orNull(values.note.trim()),
      campaignId: editing?.campaignId ?? null,
    })
  }

  return (
    <Dialog
      open={program !== null}
      onOpenChange={(open) => {
        if (!open) closeForm()
        onOpenChange(open)
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-[min(48rem,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>{t("programsManage.beneficiaries.title", { name: program?.name ?? "" })}</DialogTitle>
          <DialogDescription>{t("programsManage.beneficiaries.description")}</DialogDescription>
        </DialogHeader>

        <DialogBody>
          {formOpen ? (
            <div className="flex flex-col gap-4 rounded-lg border p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="beneficiary-name">{t("programsManage.beneficiaries.fullName")}</Label>
                  <Input
                    id="beneficiary-name"
                    maxLength={NAME_MAX}
                    value={values.fullName}
                    onChange={(e) => setField("fullName", e.target.value)}
                  />
                  <span className="text-muted-foreground text-xs">{t("programsManage.beneficiaries.maskHint")}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="beneficiary-area">{t("programsManage.beneficiaries.area")}</Label>
                  <Input
                    id="beneficiary-area"
                    maxLength={NAME_MAX}
                    value={values.area}
                    onChange={(e) => setField("area", e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="beneficiary-support">{t("programsManage.beneficiaries.support")}</Label>
                <Input
                  id="beneficiary-support"
                  maxLength={DESCRIPTION_MAX}
                  value={values.supportDescription}
                  onChange={(e) => setField("supportDescription", e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="beneficiary-amount">{t("programsManage.beneficiaries.amount")}</Label>
                  <MoneyInput
                    id="beneficiary-amount"
                    value={values.amount}
                    onValueChange={(amount) => setField("amount", amount)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="beneficiary-date">{t("programsManage.beneficiaries.date")}</Label>
                  <DateInput
                    id="beneficiary-date"
                    value={values.supportedOn}
                    onChange={(value) => setField("supportedOn", value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="beneficiary-note">{t("programsManage.beneficiaries.note")}</Label>
                <Input
                  id="beneficiary-note"
                  maxLength={DESCRIPTION_MAX}
                  value={values.note}
                  onChange={(e) => setField("note", e.target.value)}
                />
                <span className="text-muted-foreground text-xs">{t("programsManage.beneficiaries.noteHint")}</span>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={closeForm}>
                  {t("common.cancel")}
                </Button>
                <Button type="button" onClick={handleSave} disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? t("common.saving") : t("programsManage.beneficiaries.save")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button type="button" onClick={openCreate}>
                <Plus />
                {t("programsManage.beneficiaries.add")}
              </Button>
            </div>
          )}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-2">{t("programsManage.beneficiaries.fullName")}</TableHead>
                <TableHead>{t("programsManage.beneficiaries.area")}</TableHead>
                <TableHead>{t("programsManage.beneficiaries.support")}</TableHead>
                <TableHead className="text-right">{t("programsManage.beneficiaries.amount")}</TableHead>
                <TableHead className="w-px pr-2 text-center whitespace-nowrap">{t("common.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground py-8 text-center">
                    {t("common.loading")}
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground py-8 text-center">
                    {t("programsManage.beneficiaries.empty")}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="pl-2 font-medium whitespace-normal">{row.fullName}</TableCell>
                    <TableCell className="whitespace-normal">{row.area ?? "—"}</TableCell>
                    <TableCell className="max-w-[220px] whitespace-normal">{row.supportDescription}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {row.amount === null ? "—" : formatVnd(row.amount)}
                    </TableCell>
                    <TableCell className="pr-2">
                      <div className="flex items-center justify-center gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={t("programsManage.beneficiaries.edit")}
                              onClick={() => openEdit(row)}
                            >
                              <Pencil />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("programsManage.beneficiaries.edit")}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={t("programsManage.beneficiaries.delete")}
                              disabled={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate(row)}
                            >
                              <Trash2 className="text-destructive" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("programsManage.beneficiaries.delete")}</TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
