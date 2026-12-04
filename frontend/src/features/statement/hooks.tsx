import { useState } from "react"
import type { ReactNode } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { PdfViewerDialog } from "@/features/statement/components/pdf-viewer-dialog"
import { isHostedPdf } from "@/features/statement/utils"

/**
 * Provides an `open(url, title)` function plus the viewer element that the caller renders once.
 *
 * @return the open function and the viewer element
 */
export function useStatementViewer(): { open: (url: string, title: string) => void; viewer: ReactNode } {
  const isMobile = useIsMobile()
  const [file, setFile] = useState<{ url: string; title: string } | null>(null)

  /**
   * Shows a statement file the best way this device supports.
   *
   * @param url the file URL
   * @param title the title to show in the viewer
   */
  function open(url: string, title: string) {
    // Mobile browsers can't embed PDFs and external links may block framing, so both open in a new tab.
    if (isMobile || !isHostedPdf(url)) {
      window.open(url, "_blank", "noopener,noreferrer")
      return
    }
    setFile({ url, title })
  }

  return { open, viewer: <PdfViewerDialog file={file} onClose={() => setFile(null)} /> }
}
