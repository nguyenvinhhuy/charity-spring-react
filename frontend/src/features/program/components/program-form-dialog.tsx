"use client"

import { useMemo, useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { z } from "zod"
import { getErrorMessage } from "@/api/axios"
import { ImageUploadField, type ImageUploadHandle } from "@/components/image-upload-field"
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
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { createProgram, updateProgram } from "@/features/program/api"
import { groupLabel, PROGRAM_GROUPS, PROGRAM_ICONS } from "@/features/program/constants"
import type { ProgramDetail, ProgramGroup, ProgramRequest } from "@/features/program/types"
import { cn } from "@/lib/utils"

const NAME_MAX = 255
const SUMMARY_MAX = 500
const SCHEDULE_MAX = 200
const DESCRIPTION_MAX = 20000
const ORDER_MAX = 10000
const DEFAULT_ICON = "gift"

interface ProgramFormValues {
  name: string
  nameEn: string
  programGroup: ProgramGroup
  icon: string
  summary: string
  summaryEn: string
  scheduleNote: string
  scheduleNoteEn: string
  description: string
  descriptionEn: string
  displayOrder: string
  active: boolean
}

/**
 * Builds the program form's zod schema with localized validation messages.
 *
 * @param t the translation function
 */
function buildProgramSchema(t: TFunction) {
  return z.object({
    name: z.string().min(1, t("programsManage.form.nameRequired")).max(NAME_MAX, t("programsManage.form.maxLength")),
    nameEn: z.string().max(NAME_MAX, t("programsManage.form.maxLength")),
    summary: z.string().max(SUMMARY_MAX, t("programsManage.form.maxLength")),
    summaryEn: z.string().max(SUMMARY_MAX, t("programsManage.form.maxLength")),
    scheduleNote: z.string().max(SCHEDULE_MAX, t("programsManage.form.maxLength")),
    scheduleNoteEn: z.string().max(SCHEDULE_MAX, t("programsManage.form.maxLength")),
    description: z.string().max(DESCRIPTION_MAX, t("programsManage.form.maxLength")),
    descriptionEn: z.string().max(DESCRIPTION_MAX, t("programsManage.form.maxLength")),
    displayOrder: z
      .number(t("programsManage.form.orderInvalid"))
      .int(t("programsManage.form.orderInvalid"))
      .min(0, t("programsManage.form.orderInvalid"))
      .max(ORDER_MAX, t("programsManage.form.orderInvalid")),
  })
}

// Default values for a brand-new program.
const EMPTY_VALUES: ProgramFormValues = {
  name: "",
  nameEn: "",
  programGroup: "REGULAR",
  icon: DEFAULT_ICON,
  summary: "",
  summaryEn: "",
  scheduleNote: "",
  scheduleNoteEn: "",
  description: "",
  descriptionEn: "",
  displayOrder: "0",
  active: true,
}

/**
 * Maps a program into flat form values.
 *
 * @param program the program being edited
 */
function toValues(program: ProgramDetail): ProgramFormValues {
  return {
    name: program.name,
    nameEn: program.nameEn ?? "",
    programGroup: program.programGroup,
    icon: program.icon,
    summary: program.summary ?? "",
    summaryEn: program.summaryEn ?? "",
    scheduleNote: program.scheduleNote ?? "",
    scheduleNoteEn: program.scheduleNoteEn ?? "",
    description: program.description ?? "",
    descriptionEn: program.descriptionEn ?? "",
    displayOrder: String(program.displayOrder),
    active: program.active,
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

interface ProgramFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  program?: ProgramDetail | null
  onSaved: () => void | Promise<void>
}

/**
 * Admin dialog for creating a program or editing an existing one.
 *
 * @param open whether the dialog is visible
 * @param onOpenChange invoked when the dialog's open state should change
 * @param program when set, the dialog edits this program; otherwise it creates a new one
 * @param onSaved invoked after a successful create or update
 */
export function ProgramFormDialog({ open, onOpenChange, program, onSaved }: ProgramFormDialogProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => buildProgramSchema(t), [t])
  const isEdit = Boolean(program)
  const [values, setValues] = useState<ProgramFormValues>(EMPTY_VALUES)
  const [thumbnailUrl, setThumbnailUrl] = useState("")
  const thumbnailRef = useRef<ImageUploadHandle>(null)
  const [committing, setCommitting] = useState(false)

  // Resets the fields the moment the dialog opens for a (possibly different) program, during render.
  const openKey = open ? (program?.id ?? "new") : null
  const [lastOpenKey, setLastOpenKey] = useState<typeof openKey>(null)
  if (openKey !== null && openKey !== lastOpenKey) {
    setLastOpenKey(openKey)
    setValues(program ? toValues(program) : EMPTY_VALUES)
    setThumbnailUrl(program?.thumbnailUrl ?? "")
  }

  const saveMutation = useMutation({
    mutationFn: (payload: ProgramRequest) => (program ? updateProgram(program.id, payload) : createProgram(payload)),
    onSuccess: async () => {
      toast.success(program ? t("programsManage.toast.updated") : t("programsManage.toast.created"))
      await onSaved()
      onOpenChange(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  /**
   * Updates one text-like field of the form.
   *
   * @param key the field name
   * @param value the new value
   */
  function setField<K extends keyof ProgramFormValues>(key: K, value: ProgramFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }))
  }

  /** Validates the form, uploads a newly picked thumbnail, and submits the request. */
  async function handleSave() {
    const parsed = schema.safeParse({
      name: values.name.trim(),
      nameEn: values.nameEn.trim(),
      summary: values.summary.trim(),
      summaryEn: values.summaryEn.trim(),
      scheduleNote: values.scheduleNote.trim(),
      scheduleNoteEn: values.scheduleNoteEn.trim(),
      description: values.description.trim(),
      descriptionEn: values.descriptionEn.trim(),
      displayOrder: Number(values.displayOrder),
    })
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message)
      return
    }
    let thumbnail: string
    setCommitting(true)
    try {
      thumbnail = (await thumbnailRef.current?.commit()) ?? thumbnailUrl
    } catch {
      return // ImageUploadField already surfaced the upload error.
    } finally {
      setCommitting(false)
    }
    const data = parsed.data
    saveMutation.mutate({
      name: data.name,
      nameEn: orNull(data.nameEn),
      programGroup: values.programGroup,
      icon: values.icon,
      summary: orNull(data.summary),
      summaryEn: orNull(data.summaryEn),
      description: orNull(data.description),
      descriptionEn: orNull(data.descriptionEn),
      scheduleNote: orNull(data.scheduleNote),
      scheduleNoteEn: orNull(data.scheduleNoteEn),
      thumbnailUrl: orNull(thumbnail),
      displayOrder: data.displayOrder,
      active: values.active,
    })
  }

  const busy = saveMutation.isPending || committing

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("programsManage.form.editTitle") : t("programsManage.add")}</DialogTitle>
          <DialogDescription>
            {isEdit ? t("programsManage.form.editDescription") : t("programsManage.form.createDescription")}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-name">{t("programsManage.form.name")}</Label>
                <Input id="program-name" value={values.name} onChange={(e) => setField("name", e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-name-en">{t("programsManage.form.nameEn")}</Label>
                <Input
                  id="program-name-en"
                  value={values.nameEn}
                  onChange={(e) => setField("nameEn", e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>{t("programsManage.form.group")}</Label>
                <Select value={values.programGroup} onValueChange={(g) => setField("programGroup", g as ProgramGroup)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROGRAM_GROUPS.map((group) => (
                      <SelectItem key={group} value={group}>
                        {groupLabel(t, group)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-order">{t("programsManage.form.order")}</Label>
                <Input
                  id="program-order"
                  type="number"
                  inputMode="numeric"
                  value={values.displayOrder}
                  onChange={(e) => setField("displayOrder", e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>{t("programsManage.form.icon")}</Label>
              <div className="grid grid-cols-7 gap-2">
                {Object.entries(PROGRAM_ICONS).map(([key, Icon]) => (
                  <Tooltip key={key}>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={t(`programsManage.icons.${key}`)}
                        aria-pressed={values.icon === key}
                        className={cn("w-full", values.icon === key && "border-primary bg-primary/10 text-primary")}
                        onClick={() => setField("icon", key)}
                      >
                        <Icon />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t(`programsManage.icons.${key}`)}</TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>{t("programsManage.form.thumbnail")}</Label>
              <div className="sm:max-w-xs">
                <ImageUploadField ref={thumbnailRef} value={thumbnailUrl} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-schedule">{t("programsManage.form.scheduleNote")}</Label>
                <Input
                  id="program-schedule"
                  value={values.scheduleNote}
                  onChange={(e) => setField("scheduleNote", e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-schedule-en">{t("programsManage.form.scheduleNoteEn")}</Label>
                <Input
                  id="program-schedule-en"
                  value={values.scheduleNoteEn}
                  onChange={(e) => setField("scheduleNoteEn", e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-summary">{t("programsManage.form.summary")}</Label>
                <Textarea
                  id="program-summary"
                  rows={3}
                  value={values.summary}
                  onChange={(e) => setField("summary", e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-summary-en">{t("programsManage.form.summaryEn")}</Label>
                <Textarea
                  id="program-summary-en"
                  rows={3}
                  value={values.summaryEn}
                  onChange={(e) => setField("summaryEn", e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-description">{t("programsManage.form.description")}</Label>
                <Textarea
                  id="program-description"
                  rows={5}
                  value={values.description}
                  onChange={(e) => setField("description", e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-description-en">{t("programsManage.form.descriptionEn")}</Label>
                <Textarea
                  id="program-description-en"
                  rows={5}
                  value={values.descriptionEn}
                  onChange={(e) => setField("descriptionEn", e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Switch
                id="program-active"
                checked={values.active}
                onCheckedChange={(active) => setField("active", active)}
              />
              <div className="flex flex-col">
                <Label htmlFor="program-active">{t("programsManage.form.active")}</Label>
                <span className="text-muted-foreground text-xs">{t("programsManage.form.activeHint")}</span>
              </div>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={handleSave} disabled={busy}>
            {busy ? t("common.saving") : isEdit ? t("programsManage.form.save") : t("programsManage.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
