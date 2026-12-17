"use client"

import { useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  HandCoins,
  Pencil,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { BaseLayout } from "@/components/layouts/base-layout"
import { deleteCampaign, listCampaigns, updateCampaignStatus } from "@/api/campaigns"
import { getErrorMessage } from "@/api/axios"
import { useAuthStore } from "@/store/authStore"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import type { CampaignStatus, CampaignSummary } from "@/types/campaign"
import { isFirstPage, isLastPage } from "@/types/common"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  allowedTransitions,
  categoryLabel,
  formatVnd,
  localized,
  progressPercent,
  statusLabel,
  STATUS_OPTIONS,
  STATUS_BADGE_CLASSES,
} from "./components/campaign-constants"
import { CampaignFormDialog } from "./components/campaign-form-dialog"
import { DonationsDialog } from "./components/donations-dialog"
import { RegistrationsDialog } from "./components/registrations-dialog"
import { formatDate } from "@/shared/lib/date-format"

const PAGE_SIZE = 10
const ALL = "ALL"

/** Renders the campaign management page: a filterable, paginated list with create, edit, status and donation actions. */
export default function CampaignsPage() {
  const { t, i18n } = useTranslation()
  const isAdmin = useAuthStore((s) => s.member?.role) === "ADMIN"

  const [page, setPage] = useState(0)
  const [statusFilter, setStatusFilter] = useState<CampaignStatus | typeof ALL>(ALL)
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search)
  const queryClient = useQueryClient()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<CampaignSummary | null>(null)
  const [donationsOpen, setDonationsOpen] = useState(false)
  const [donationsTarget, setDonationsTarget] = useState<CampaignSummary | null>(null)
  const [registrationsOpen, setRegistrationsOpen] = useState(false)
  const [registrationsTarget, setRegistrationsTarget] = useState<CampaignSummary | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CampaignSummary | null>(null)

  const campaignsQueryKey = ["campaigns", { page, statusFilter, debouncedSearch }]

  const { data, isLoading: loading } = useQuery({
    queryKey: campaignsQueryKey,
    queryFn: () =>
      listCampaigns({
        page,
        size: PAGE_SIZE,
        status: statusFilter === ALL ? undefined : statusFilter,
        search: debouncedSearch || undefined,
      }),
    // Keeps the previous page/filter's rows on screen while the next one loads.
    placeholderData: keepPreviousData,
  })

  /** Refetches every campaigns list query, regardless of the current page/filter/search params. */
  function refreshCampaigns() {
    return queryClient.invalidateQueries({ queryKey: ["campaigns"] })
  }

  /** Opens the form dialog in create mode. */
  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  /**
   * Opens the form dialog in edit mode for the given campaign.
   *
   * @param campaign the campaign to edit
   */
  function openEdit(campaign: CampaignSummary) {
    setEditing(campaign)
    setFormOpen(true)
  }

  /**
   * Opens the donations management dialog for the given campaign.
   *
   * @param campaign the campaign whose donations to manage
   */
  function openDonations(campaign: CampaignSummary) {
    setDonationsTarget(campaign)
    setDonationsOpen(true)
  }

  /**
   * Opens the registrants management dialog for the given campaign.
   *
   * @param campaign the campaign whose registrants to manage
   */
  function openRegistrations(campaign: CampaignSummary) {
    setRegistrationsTarget(campaign)
    setRegistrationsOpen(true)
  }

  const statusChangeMutation = useMutation({
    mutationFn: ({ campaign, status }: { campaign: CampaignSummary; status: CampaignStatus }) =>
      updateCampaignStatus(campaign.id, status),
    onSuccess: (_result, { status }) => {
      toast.success(t("campaigns.statusChanged", { status: statusLabel(t, status) }))
      refreshCampaigns()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (campaign: CampaignSummary) => deleteCampaign(campaign.id),
    onSuccess: async () => {
      toast.success(t("campaigns.deleted"))
      await refreshCampaigns()
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const campaigns = data?.content ?? []

  return (
    <BaseLayout title={t("campaigns.title")} description={t("campaigns.description")}>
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
                placeholder={t("campaigns.searchPlaceholder")}
                className="w-full pl-9 sm:w-64"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as CampaignStatus | typeof ALL)
                setPage(0)
              }}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("campaigns.allStatuses")}</SelectItem>
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem key={status} value={status}>
                    {statusLabel(t, status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-muted-foreground text-sm">
              {t("common.total", { count: data?.page.totalElements ?? 0 })}
            </span>
          </div>
          <Button className="w-full sm:w-auto" onClick={openCreate}>
            <Plus />
            {t("campaigns.createButton")}
          </Button>
        </div>

        <Card className="overflow-hidden py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("campaigns.table.campaign")}</TableHead>
                  <TableHead>{t("campaigns.table.progress")}</TableHead>
                  <TableHead>{t("campaigns.table.status")}</TableHead>
                  <TableHead>{t("campaigns.table.startDate")}</TableHead>
                  <TableHead className="w-px pr-4 text-center whitespace-nowrap">{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground py-10 text-center">
                      {t("common.loading")}
                    </TableCell>
                  </TableRow>
                ) : campaigns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground py-10 text-center">
                      {t("campaigns.empty")}
                    </TableCell>
                  </TableRow>
                ) : (
                  campaigns.map((campaign) => {
                    const transitions = allowedTransitions(campaign.status)
                    const canDelete = isAdmin
                    return (
                      <TableRow key={campaign.id}>
                        <TableCell className="pl-4">
                          <div className="flex items-center gap-3">
                            {campaign.thumbnailUrl ? (
                              <img
                                src={campaign.thumbnailUrl}
                                alt=""
                                className="size-10 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <div className="bg-muted size-10 shrink-0 rounded-md" />
                            )}
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {localized(i18n.language, campaign.title, campaign.titleEn)}
                              </span>
                              <span className="text-muted-foreground text-xs">
                                {categoryLabel(t, campaign.category)}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex w-48 flex-col gap-1">
                            <Progress value={progressPercent(campaign.currentAmount, campaign.targetAmount)} />
                            <span className="text-muted-foreground text-xs">
                              {formatVnd(campaign.currentAmount)} / {formatVnd(campaign.targetAmount)}
                              <span className="block">{t("campaigns.donorCount", { count: campaign.donorCount })}</span>
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={STATUS_BADGE_CLASSES[campaign.status]}>
                            {statusLabel(t, campaign.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(campaign.startDate)}</TableCell>
                        <TableCell className="pr-4">
                          <div className="flex items-center justify-center gap-1">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={t("campaigns.actions.edit")}
                                  onClick={() => openEdit(campaign)}
                                >
                                  <Pencil />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("campaigns.actions.edit")}</TooltipContent>
                            </Tooltip>

                            {isAdmin && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={t("campaigns.actions.manageDonations")}
                                    onClick={() => openDonations(campaign)}
                                  >
                                    <HandCoins />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t("campaigns.actions.manageDonations")}</TooltipContent>
                              </Tooltip>
                            )}

                            {isAdmin && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={t("campaigns.actions.manageRegistrations")}
                                    onClick={() => openRegistrations(campaign)}
                                  >
                                    <Users />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t("campaigns.actions.manageRegistrations")}</TooltipContent>
                              </Tooltip>
                            )}

                            {isAdmin && transitions.length > 0 && (
                              <DropdownMenu>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={t("campaigns.actions.changeStatus")}
                                      >
                                        <ArrowRightLeft />
                                      </Button>
                                    </DropdownMenuTrigger>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("campaigns.actions.changeStatus")}</TooltipContent>
                                </Tooltip>
                                <DropdownMenuContent align="end">
                                  {transitions.map((status) => (
                                    <DropdownMenuItem
                                      key={status}
                                      onClick={() => statusChangeMutation.mutate({ campaign, status })}
                                    >
                                      {statusLabel(t, status)}
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                            {/* Keeps the status slot when there is no transition so icons stay in one column. */}
                            {isAdmin && transitions.length === 0 && (
                              <span aria-hidden="true" className="size-9 shrink-0" />
                            )}

                            {canDelete && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={t("common.delete")}
                                    onClick={() => setDeleteTarget(campaign)}
                                  >
                                    <Trash2 className="text-destructive" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t("common.delete")}</TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-4">
          <span className="text-muted-foreground text-sm">
            {t("common.page", { current: (data?.page.number ?? 0) + 1, total: data?.page.totalPages ?? 1 })}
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

      <CampaignFormDialog open={formOpen} onOpenChange={setFormOpen} campaign={editing} onSaved={refreshCampaigns} />

      <DonationsDialog
        open={donationsOpen}
        onOpenChange={setDonationsOpen}
        campaign={donationsTarget}
        onChanged={refreshCampaigns}
      />

      <RegistrationsDialog
        open={registrationsOpen}
        onOpenChange={setRegistrationsOpen}
        campaign={registrationsTarget}
      />

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("campaigns.deleteDialog.title")}</DialogTitle>
          </DialogHeader>
          <DialogDescription>
            {t("campaigns.deleteDialog.description", { title: deleteTarget?.title })}
          </DialogDescription>
          {deleteTarget && deleteTarget.status !== "DRAFT" && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{t("campaigns.deleteDialog.startedNotice")}</span>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t("common.deleting") : t("common.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BaseLayout>
  )
}
