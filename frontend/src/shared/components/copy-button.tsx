"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const COPIED_RESET_MS = 1500

interface CopyButtonProps {
  text: string
  // What is being copied, used in the tooltip and the accessible name (e.g. "account number").
  label: string
}

/**
 * Renders an icon button that copies the given text to the clipboard and confirms with a toast.
 *
 * @param text the text to copy
 * @param label what is being copied, for the tooltip and accessible name
 */
export function CopyButton({ text, label }: CopyButtonProps) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const name = t("common.copyLabel", { label })

  /** Writes the text to the clipboard and flashes the check icon. */
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success(t("common.copied"))
      window.setTimeout(() => setCopied(false), COPIED_RESET_MS)
    } catch {
      toast.error(t("common.copyFailed"))
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          aria-label={name}
          onClick={handleCopy}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  )
}
