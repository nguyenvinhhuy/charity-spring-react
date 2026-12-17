"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { createFaq, updateFaq } from "@/api/faqs"
import { getErrorMessage } from "@/api/axios"
import type { CreateFaqRequest, Faq } from "@/types/faq"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FAQ_CATEGORIES, faqCategoryLabel } from "./faq-constants"

/** Sentinel Select value for "pick a custom category" — never sent to the backend as-is. */
const OTHER_CATEGORY = "__other__"

interface FaqFormValues {
  question: string
  answer: string
  questionEn: string
  answerEn: string
  category: string
  sortOrder: string
}

const EMPTY_VALUES: FaqFormValues = {
  question: "",
  answer: "",
  questionEn: "",
  answerEn: "",
  category: FAQ_CATEGORIES[0],
  sortOrder: "0",
}

/** Maps a fetched FAQ into the flat form values. */
function faqToValues(faq: Faq): FaqFormValues {
  return {
    question: faq.question,
    answer: faq.answer,
    questionEn: faq.questionEn ?? "",
    answerEn: faq.answerEn ?? "",
    category: faq.category ?? FAQ_CATEGORIES[0],
    sortOrder: String(faq.sortOrder),
  }
}

/** Turns an empty string into null, keeping non-empty strings as-is. */
function orNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

interface FaqFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When set, the dialog edits this FAQ; otherwise it creates a new one. */
  faq?: Faq | null
  onSaved: () => void | Promise<void>
}

/**
 * Dialog form for creating a new FAQ or editing an existing one.
 *
 * @param open whether the dialog is visible
 * @param onOpenChange invoked when the dialog's open state should change
 * @param faq when set, the dialog edits this FAQ; otherwise it creates a new one
 * @param onSaved invoked after a successful create or update
 */
export function FaqFormDialog({ open, onOpenChange, faq, onSaved }: FaqFormDialogProps) {
  const { t } = useTranslation()
  const isEdit = Boolean(faq)
  const [values, setValues] = useState<FaqFormValues>(EMPTY_VALUES)
  const isKnownCategory = (FAQ_CATEGORIES as readonly string[]).includes(values.category)
  const categorySelectValue = isKnownCategory ? values.category : OTHER_CATEGORY

  // Resets the fields the moment the dialog opens for a (possibly different) FAQ, computed during
  // render instead of an effect so React doesn't paint the stale values first.
  const openKey = open ? (faq?.id ?? "new") : null
  const [lastOpenKey, setLastOpenKey] = useState<typeof openKey>(null)
  if (openKey !== null && openKey !== lastOpenKey) {
    setLastOpenKey(openKey)
    setValues(faq ? faqToValues(faq) : EMPTY_VALUES)
  }

  const saveMutation = useMutation({
    mutationFn: (payload: CreateFaqRequest) => (faq ? updateFaq(faq.id, payload) : createFaq(payload)),
    // Awaits the refetch before closing so the list behind it never briefly shows stale data.
    onSuccess: async () => {
      toast.success(faq ? t("faqManage.toast.updated") : t("faqManage.toast.created"))
      await onSaved()
      onOpenChange(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  /** Validates the form and submits the create or update request. */
  function handleSave() {
    if (!values.question.trim()) {
      toast.error(t("faqManage.form.questionRequired"))
      return
    }
    if (!values.answer.trim()) {
      toast.error(t("faqManage.form.answerRequired"))
      return
    }
    saveMutation.mutate({
      question: values.question.trim(),
      answer: values.answer.trim(),
      questionEn: orNull(values.questionEn),
      answerEn: orNull(values.answerEn),
      category: orNull(values.category),
      sortOrder: Number(values.sortOrder) || 0,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("faqManage.form.editTitle") : t("faqManage.addQuestion")}</DialogTitle>
          <DialogDescription>
            {isEdit ? t("faqManage.form.editDescription") : t("faqManage.form.createDescription")}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <Tabs defaultValue="vi">
            <TabsList className="w-full">
              <TabsTrigger value="vi">{t("faqManage.form.tabVi")}</TabsTrigger>
              <TabsTrigger value="en">{t("faqManage.form.tabEn")}</TabsTrigger>
            </TabsList>

            <TabsContent value="vi" className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label>{t("faqManage.form.question")}</Label>
                <Input
                  value={values.question}
                  onChange={(e) => setValues((v) => ({ ...v, question: e.target.value }))}
                  placeholder={t("faqManage.form.questionPlaceholder")}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>{t("faqManage.form.answer")}</Label>
                <Textarea
                  rows={4}
                  value={values.answer}
                  onChange={(e) => setValues((v) => ({ ...v, answer: e.target.value }))}
                  placeholder={t("faqManage.form.answerPlaceholder")}
                />
              </div>
            </TabsContent>

            <TabsContent value="en" className="mt-4 flex flex-col gap-4">
              <p className="text-muted-foreground text-xs">{t("faqManage.form.enHint")}</p>
              <div className="flex flex-col gap-1.5">
                <Label>{t("faqManage.form.question")}</Label>
                <Input
                  value={values.questionEn}
                  onChange={(e) => setValues((v) => ({ ...v, questionEn: e.target.value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>{t("faqManage.form.answer")}</Label>
                <Textarea
                  rows={4}
                  value={values.answerEn}
                  onChange={(e) => setValues((v) => ({ ...v, answerEn: e.target.value }))}
                />
              </div>
            </TabsContent>
          </Tabs>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>{t("faqManage.form.category")}</Label>
              <Select
                value={categorySelectValue}
                onValueChange={(value) =>
                  setValues((v) => ({
                    ...v,
                    category: value === OTHER_CATEGORY ? (isKnownCategory ? "" : v.category) : value,
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FAQ_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {faqCategoryLabel(t, category)}
                    </SelectItem>
                  ))}
                  <SelectItem value={OTHER_CATEGORY}>{t("faqManage.form.categoryOther")}</SelectItem>
                </SelectContent>
              </Select>
              {categorySelectValue === OTHER_CATEGORY && (
                <Input
                  value={values.category}
                  onChange={(e) => setValues((v) => ({ ...v, category: e.target.value }))}
                  placeholder={t("faqManage.form.categoryOtherPlaceholder")}
                  className="mt-1.5"
                />
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("faqManage.form.sortOrder")}</Label>
              <Input
                type="number"
                value={values.sortOrder}
                onChange={(e) => setValues((v) => ({ ...v, sortOrder: e.target.value }))}
              />
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("faqManage.cancel")}
          </Button>
          <Button type="button" onClick={handleSave} disabled={saveMutation.isPending}>
            {saveMutation.isPending
              ? t("faqManage.form.saving")
              : isEdit
                ? t("faqManage.form.save")
                : t("faqManage.addQuestion")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
