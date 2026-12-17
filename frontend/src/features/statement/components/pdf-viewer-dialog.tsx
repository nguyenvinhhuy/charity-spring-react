"use client"

import { useTranslation } from "react-i18next"
import { Download, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { downloadUrl } from "@/features/statement/utils"

interface PdfViewerDialogProps {
  /** The PDF to show, or null when closed. */
  file: { url: string; title: string } | null
  onClose: () => void
}

/**
 * Large dialog that embeds a hosted PDF in an iframe, with download and open-in-new-tab shortcuts.
 *
 * @param file the PDF to show, or null when closed
 * @param onClose invoked when the dialog should close
 */
export function PdfViewerDialog({ file, onClose }: PdfViewerDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[88vh] flex-col gap-3 sm:max-w-[min(64rem,calc(100%-2rem))]">
        <DialogHeader className="pr-8">
          <DialogTitle className="truncate">{file?.title}</DialogTitle>
          <DialogDescription className="sr-only">{t("statements.viewerDescription")}</DialogDescription>
        </DialogHeader>
        {file && (
          <>
            <iframe src={file.url} title={file.title} className="bg-muted min-h-0 w-full flex-1 rounded-md border" />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" asChild>
                <a href={file.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  {t("statements.openNewTab")}
                </a>
              </Button>
              <Button asChild>
                <a href={downloadUrl(file.url)}>
                  <Download />
                  {t("statements.download")}
                </a>
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
