"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Pencil, Plus, Trash2, Users } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { getErrorMessage } from "@/api/axios"
import { formatVnd, localized } from "@/app/campaigns/components/campaign-constants"
import { BaseLayout } from "@/components/layouts/base-layout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { deleteProgram, listProgramsManage } from "@/features/program/api"
import { BeneficiariesDialog } from "@/features/program/components/beneficiaries-dialog"
import { ProgramFormDialog } from "@/features/program/components/program-form-dialog"
import { ProgramIcon } from "@/features/program/components/program-icon"
import { groupLabel } from "@/features/program/constants"
import type { ProgramDetail } from "@/features/program/types"
import { STATUS_BADGE_ACTIVE, STATUS_BADGE_INACTIVE } from "@/lib/status-badges"

/** Admin page listing every program with edit, recipients and delete actions. */
export default function ProgramsManagePage() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProgramDetail | null>(null)
  const [recipientsOf, setRecipientsOf] = useState<ProgramDetail | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProgramDetail | null>(null)

  const { data: programs = [], isLoading } = useQuery({
    queryKey: ["programs", "manage"],
    queryFn: listProgramsManage,
  })

  /** Refetches every program list (admin table, public pages, campaign pickers). */
  function refresh() {
    return queryClient.invalidateQueries({ queryKey: ["programs"] })
  }

  /** Opens the form dialog in create mode. */
  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  /**
   * Opens the form dialog in edit mode for the given program.
   *
   * @param program the program to edit
   */
  function openEdit(program: ProgramDetail) {
    setEditing(program)
    setFormOpen(true)
  }

  const deleteMutation = useMutation({
    mutationFn: (program: ProgramDetail) => deleteProgram(program.id),
    onSuccess: async () => {
      toast.success(t("programsManage.toast.deleted"))
      await refresh()
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <BaseLayout title={t("programsManage.title")} description={t("programsManage.description")}>
      <div className="flex flex-col gap-4 px-4 lg:px-6">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <span className="text-muted-foreground text-sm">{t("programsManage.total", { count: programs.length })}</span>
          <Button className="w-full sm:w-auto" onClick={openCreate}>
            <Plus />
            {t("programsManage.add")}
          </Button>
        </div>

        <Card className="overflow-hidden py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("programsManage.table.name")}</TableHead>
                  <TableHead>{t("programsManage.table.group")}</TableHead>
                  <TableHead className="text-right">{t("programsManage.table.raised")}</TableHead>
                  <TableHead className="text-right">{t("programsManage.table.campaigns")}</TableHead>
                  <TableHead className="text-right">{t("programsManage.table.recipients")}</TableHead>
                  <TableHead>{t("programsManage.table.status")}</TableHead>
                  <TableHead className="w-px pr-4 text-center whitespace-nowrap">{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-muted-foreground py-10 text-center">
                      {t("common.loading")}
                    </TableCell>
                  </TableRow>
                ) : programs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-muted-foreground py-10 text-center">
                      {t("programsManage.empty")}
                    </TableCell>
                  </TableRow>
                ) : (
                  programs.map((program) => (
                    <TableRow key={program.id}>
                      <TableCell className="max-w-[320px] min-w-60 pl-4">
                        <div className="flex items-center gap-3">
                          <ProgramIcon
                            icon={program.icon}
                            group={program.programGroup}
                            thumbnailUrl={program.thumbnailUrl}
                          />
                          <span className="line-clamp-2 font-medium break-words whitespace-normal">
                            {localized(i18n.language, program.name, program.nameEn)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{groupLabel(t, program.programGroup)}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {formatVnd(program.stats.totalRaised)}
                      </TableCell>
                      <TableCell className="text-right">{program.stats.campaignCount}</TableCell>
                      <TableCell className="text-right">{program.stats.beneficiaryCount}</TableCell>
                      <TableCell>
                        <Badge className={program.active ? STATUS_BADGE_ACTIVE : STATUS_BADGE_INACTIVE}>
                          {program.active ? t("programsManage.status.active") : t("programsManage.status.hidden")}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex items-center justify-center gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={t("programsManage.edit")}
                                onClick={() => openEdit(program)}
                              >
                                <Pencil />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t("programsManage.edit")}</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={t("programsManage.recipients")}
                                onClick={() => setRecipientsOf(program)}
                              >
                                <Users />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t("programsManage.recipients")}</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={t("programsManage.delete")}
                                onClick={() => setDeleteTarget(program)}
                              >
                                <Trash2 className="text-destructive" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t("programsManage.delete")}</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <ProgramFormDialog open={formOpen} onOpenChange={setFormOpen} program={editing} onSaved={refresh} />

      <BeneficiariesDialog
        program={recipientsOf}
        onOpenChange={(open) => !open && setRecipientsOf(null)}
        onChanged={refresh}
      />

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("programsManage.deleteDialog.title")}</DialogTitle>
          </DialogHeader>
          <DialogDescription>{t("programsManage.deleteDialog.description")}</DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t("common.deleting") : t("programsManage.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BaseLayout>
  )
}
