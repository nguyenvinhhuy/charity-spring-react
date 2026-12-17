"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { getErrorMessage } from "@/api/axios"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { BaseLayout } from "@/components/layouts/base-layout"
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
import { deleteStatement, listStatements } from "@/features/statement/api"
import { StatementFormDialog } from "@/features/statement/components/statement-form-dialog"
import type { Statement } from "@/features/statement/types"
import { formatFileSize, periodLabel } from "@/features/statement/utils"
import { useAuthStore } from "@/store/authStore"

const MANAGE_PAGE_SIZE = 100

/** Admin page listing every statement with add, edit, view and (admin-only) delete actions. */
export default function StatementsManagePage() {
  const { t, i18n } = useTranslation()
  const isAdmin = useAuthStore((s) => s.member?.role) === "ADMIN"
  const queryClient = useQueryClient()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Statement | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Statement | null>(null)

  const { data, isLoading: loading } = useQuery({
    queryKey: ["statements", "manage"],
    queryFn: () => listStatements({ size: MANAGE_PAGE_SIZE }),
  })
  const statements = data?.content ?? []

  /** Refetches every statement list (admin table, public page, embedded blocks). */
  function refresh() {
    return queryClient.invalidateQueries({ queryKey: ["statements"] })
  }

  /** Opens the form dialog in create mode. */
  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  /**
   * Opens the form dialog in edit mode for the given statement.
   *
   * @param statement the statement to edit
   */
  function openEdit(statement: Statement) {
    setEditing(statement)
    setFormOpen(true)
  }

  const deleteMutation = useMutation({
    mutationFn: (statement: Statement) => deleteStatement(statement.id),
    onSuccess: async () => {
      toast.success(t("statements.toast.deleted"))
      await refresh()
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <BaseLayout title={t("statements.manage.title")} description={t("statements.manage.description")}>
      <div className="flex flex-col gap-4 px-4 lg:px-6">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <span className="text-muted-foreground text-sm">
            {t("statements.manage.total", { count: data?.page.totalElements ?? 0 })}
          </span>
          <Button className="w-full sm:w-auto" onClick={openCreate}>
            <Plus />
            {t("statements.manage.add")}
          </Button>
        </div>

        <Card className="overflow-hidden py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("statements.manage.table.title")}</TableHead>
                  <TableHead>{t("statements.manage.table.period")}</TableHead>
                  <TableHead>{t("statements.manage.table.size")}</TableHead>
                  <TableHead className="w-px pr-4 text-center whitespace-nowrap">{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-muted-foreground py-10 text-center">
                      {t("statements.manage.loading")}
                    </TableCell>
                  </TableRow>
                ) : statements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-muted-foreground py-10 text-center">
                      {t("statements.manage.empty")}
                    </TableCell>
                  </TableRow>
                ) : (
                  statements.map((statement) => (
                    <TableRow key={statement.id}>
                      <TableCell className="max-w-[320px] min-w-48 pl-4 font-medium">
                        <span className="line-clamp-2 break-words whitespace-normal">
                          {localized(i18n.language, statement.title, statement.titleEn)}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {periodLabel(t, statement.periodYear, statement.periodMonth)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {statement.fileSizeBytes ? formatFileSize(statement.fileSizeBytes) : "—"}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex items-center justify-center gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label={t("statements.manage.open")} asChild>
                                <a href={statement.fileUrl} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink />
                                </a>
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t("statements.manage.open")}</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={t("statements.manage.edit")}
                                onClick={() => openEdit(statement)}
                              >
                                <Pencil />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t("statements.manage.edit")}</TooltipContent>
                          </Tooltip>
                          {isAdmin && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={t("statements.manage.delete")}
                                  onClick={() => setDeleteTarget(statement)}
                                >
                                  <Trash2 className="text-destructive" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("statements.manage.delete")}</TooltipContent>
                            </Tooltip>
                          )}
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

      <StatementFormDialog open={formOpen} onOpenChange={setFormOpen} statement={editing} onSaved={refresh} />

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("statements.manage.deleteDialog.title")}</DialogTitle>
          </DialogHeader>
          <DialogDescription>{t("statements.manage.deleteDialog.description")}</DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t("statements.manage.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t("statements.manage.deleteDialog.deleting") : t("statements.manage.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BaseLayout>
  )
}
