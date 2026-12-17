"use client"

import { useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { BaseLayout } from "@/components/layouts/base-layout"
import { deleteFaq, listFaqs, publishFaq } from "@/api/faqs"
import { getErrorMessage } from "@/api/axios"
import { useAuthStore } from "@/store/authStore"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { STATUS_BADGE_ACTIVE, STATUS_BADGE_INACTIVE } from "@/lib/status-badges"
import type { Faq } from "@/types/faq"
import { isFirstPage, isLastPage } from "@/types/common"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { FaqFormDialog } from "./components/faq-form-dialog"
import { faqCategoryLabel } from "./components/faq-constants"

const PAGE_SIZE = 10
const ALL = "ALL"

export default function FaqManagePage() {
  const { t } = useTranslation()
  const isAdmin = useAuthStore((s) => s.member?.role) === "ADMIN"

  const [page, setPage] = useState(0)
  const [publishedFilter, setPublishedFilter] = useState<typeof ALL | "true" | "false">(ALL)
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search)
  const queryClient = useQueryClient()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Faq | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Faq | null>(null)

  const { data, isLoading: loading } = useQuery({
    queryKey: ["faqs", { page, publishedFilter, debouncedSearch }],
    queryFn: () =>
      listFaqs({
        page,
        size: PAGE_SIZE,
        published: publishedFilter === ALL ? undefined : publishedFilter === "true",
        search: debouncedSearch || undefined,
      }),
    // Keeps the previous page/filter's rows on screen while the next one loads.
    placeholderData: keepPreviousData,
  })

  /** Refetches every FAQs list query, regardless of the current page/filter/search params. */
  function refreshFaqs() {
    return queryClient.invalidateQueries({ queryKey: ["faqs"] })
  }

  /** Opens the form dialog in create mode. */
  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  /**
   * Opens the form dialog in edit mode for the given FAQ.
   *
   * @param faq the FAQ to edit
   */
  function openEdit(faq: Faq) {
    setEditing(faq)
    setFormOpen(true)
  }

  const publishToggleMutation = useMutation({
    mutationFn: ({ faq, published }: { faq: Faq; published: boolean }) => publishFaq(faq.id, published),
    onSuccess: (_result, { published }) => {
      toast.success(published ? t("faqManage.toast.published") : t("faqManage.toast.unpublished"))
      refreshFaqs()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (faq: Faq) => deleteFaq(faq.id),
    onSuccess: async () => {
      toast.success(t("faqManage.toast.deleted"))
      await refreshFaqs()
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const faqs = data?.content ?? []

  return (
    <BaseLayout title={t("faqManage.title")} description={t("faqManage.description")}>
      <div className="flex flex-col gap-4 px-4 lg:px-6">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
            <div className="relative col-span-2 sm:col-span-1">
              <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(0)
                }}
                placeholder={t("faqManage.searchPlaceholder")}
                className="w-full pl-9 sm:w-64"
              />
            </div>
            <Select
              value={publishedFilter}
              onValueChange={(value) => {
                setPublishedFilter(value as typeof ALL | "true" | "false")
                setPage(0)
              }}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("faqManage.status.all")}</SelectItem>
                <SelectItem value="true">{t("faqManage.status.published")}</SelectItem>
                <SelectItem value="false">{t("faqManage.status.draft")}</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-muted-foreground text-sm">
              {t("faqManage.total", { count: data?.page.totalElements ?? 0 })}
            </span>
          </div>
          <Button className="w-full sm:w-auto" onClick={openCreate}>
            <Plus />
            {t("faqManage.addQuestion")}
          </Button>
        </div>

        <Card className="overflow-hidden py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("faqManage.table.question")}</TableHead>
                  <TableHead>{t("faqManage.table.category")}</TableHead>
                  <TableHead>{t("faqManage.table.sortOrder")}</TableHead>
                  <TableHead>{t("faqManage.table.status")}</TableHead>
                  <TableHead className="w-px pr-4 text-center whitespace-nowrap">{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground py-10 text-center">
                      {t("faqManage.loading")}
                    </TableCell>
                  </TableRow>
                ) : faqs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground py-10 text-center">
                      {t("faqManage.empty")}
                    </TableCell>
                  </TableRow>
                ) : (
                  faqs.map((faq) => (
                    <TableRow key={faq.id}>
                      <TableCell className="max-w-md pl-4">
                        <span className="line-clamp-2">{faq.question}</span>
                      </TableCell>
                      <TableCell>{faqCategoryLabel(t, faq.category)}</TableCell>
                      <TableCell>{faq.sortOrder}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Badge className={faq.isPublished ? STATUS_BADGE_ACTIVE : STATUS_BADGE_INACTIVE}>
                            {faq.isPublished ? t("faqManage.status.published") : t("faqManage.status.draft")}
                          </Badge>
                          {isAdmin && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                {/* Wrapper span keeps Tooltip's own data-state off the Switch's DOM
                                    node, since Switch uses data-state itself for checked/unchecked color. */}
                                <span className="inline-flex">
                                  <Switch
                                    aria-label={
                                      faq.isPublished ? t("faqManage.unpublishAction") : t("faqManage.publishAction")
                                    }
                                    checked={faq.isPublished}
                                    onCheckedChange={(checked) =>
                                      publishToggleMutation.mutate({ faq, published: checked })
                                    }
                                  />
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                {faq.isPublished ? t("faqManage.unpublishAction") : t("faqManage.publishAction")}
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex items-center justify-center gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={t("faqManage.edit")}
                                onClick={() => openEdit(faq)}
                              >
                                <Pencil />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t("faqManage.edit")}</TooltipContent>
                          </Tooltip>
                          {isAdmin && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={t("faqManage.delete")}
                                  onClick={() => setDeleteTarget(faq)}
                                >
                                  <Trash2 className="text-destructive" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("faqManage.delete")}</TooltipContent>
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

        <div className="flex items-center justify-end gap-4">
          <span className="text-muted-foreground text-sm">
            {t("faqManage.page", { current: (data?.page.number ?? 0) + 1, total: data?.page.totalPages ?? 1 })}
          </span>
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.previousPage")}
                  disabled={loading || (data ? isFirstPage(data.page) : true)}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("common.previousPage")}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.nextPage")}
                  disabled={loading || (data ? isLastPage(data.page) : true)}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("common.nextPage")}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      <FaqFormDialog open={formOpen} onOpenChange={setFormOpen} faq={editing} onSaved={refreshFaqs} />

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("faqManage.deleteDialog.title")}</DialogTitle>
          </DialogHeader>
          <DialogDescription>{t("faqManage.deleteDialog.description")}</DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t("faqManage.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t("faqManage.deleteDialog.deleting") : t("faqManage.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BaseLayout>
  )
}
