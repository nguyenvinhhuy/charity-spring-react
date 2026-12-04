"use client"

import { useImperativeHandle, useRef, useState } from "react"
import type { ChangeEvent, Ref } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { FileText, Upload } from "lucide-react"
import { getErrorMessage } from "@/api/axios"
import { uploadDocument } from "@/features/media/api"
import type { UploadedDocument } from "@/features/media/types"
import { formatFileSize } from "@/features/statement/utils"
import { cn } from "@/lib/utils"

/** Largest PDF the server accepts. */
const MAX_PDF_BYTES = 10 * 1024 * 1024

export interface PdfUploadHandle {
  /** Uploads the picked file (if any) and returns it; returns null when nothing new was picked. */
  commit: () => Promise<UploadedDocument | null>
  /** True when a file has been picked and not uploaded yet. */
  hasPending: () => boolean
}

interface PdfUploadFieldProps {
  /** The already-saved file to show (name and size), if any. */
  current?: { name: string; sizeBytes: number | null } | null
  /** Called when the picked file changes (null when cleared), so the form can auto-fill a title. */
  onPick?: (file: File | null) => void
  ref?: Ref<PdfUploadHandle>
}

/**
 * Renders a single-PDF picker that shows the chosen file's name and size and uploads it on demand.
 *
 * @param current the already-saved file to show
 * @param onPick called when the picked file changes
 * @param ref imperative handle exposing {@link PdfUploadHandle.commit}
 */
export function PdfUploadField({ current, onPick, ref }: PdfUploadFieldProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  // The upload waits for commit() so cancelling the form never leaves an orphan file on Cloudinary.
  useImperativeHandle(ref, () => ({
    hasPending: () => pending !== null,
    /**
     * Uploads the picked PDF, if any.
     *
     * @return the uploaded document, or null when nothing new was picked
     */
    async commit() {
      if (!pending) return null
      setUploading(true)
      try {
        const uploaded = await uploadDocument(pending)
        setPending(null)
        return uploaded
      } catch (err) {
        toast.error(getErrorMessage(err))
        throw err
      } finally {
        setUploading(false)
      }
    },
  }))

  /**
   * Validates the chosen file and remembers it for upload.
   *
   * @param event the input change event
   */
  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (file.type !== "application/pdf") {
      toast.error(t("media.pdf.notPdf"))
      return
    }
    if (file.size > MAX_PDF_BYTES) {
      toast.error(t("media.pdf.tooLarge"))
      return
    }
    setPending(file)
    onPick?.(file)
  }

  const shown = pending ? { name: pending.name, sizeBytes: pending.size } : (current ?? null)

  return (
    <div>
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          shown
            ? "border-primary/30 bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
        )}
      >
        <span className="bg-background text-primary flex size-10 shrink-0 items-center justify-center rounded-md border">
          <FileText className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">
            {uploading ? t("media.pdf.uploading") : (shown?.name ?? t("media.pdf.choose"))}
          </span>
          <span className="text-muted-foreground text-xs">
            {shown?.sizeBytes ? formatFileSize(shown.sizeBytes) : t("media.pdf.hint")}
          </span>
        </span>
        <Upload className="text-muted-foreground size-4 shrink-0" />
      </button>
      <input ref={inputRef} type="file" accept="application/pdf" onChange={onChange} className="hidden" />
    </div>
  )
}
