"use client"

import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react"
import { Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * Renders a figure inside the editor with caption and alt inputs and a delete button.
 *
 * @param node the figure node
 * @param updateAttributes updates the node's attributes
 * @param deleteNode removes the node from the document
 * @param selected whether the node is currently selected
 */
export function ImageFigureView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const { t } = useTranslation()
  const { src, alt, caption } = node.attrs as { src: string; alt: string; caption: string }

  return (
    <NodeViewWrapper as="figure" data-drag-handle className="my-4">
      <div className={cn("relative mx-auto w-fit max-w-full rounded-lg", selected && "ring-primary ring-2")}>
        <img src={src} alt={alt} className="mx-auto max-h-72 max-w-full rounded-lg object-contain" />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="secondary"
              className="absolute top-2 right-2 size-8 shadow"
              aria-label={t("media.figure.remove")}
              onClick={() => deleteNode()}
            >
              <Trash2 className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("media.figure.remove")}</TooltipContent>
        </Tooltip>
      </div>
      <div className="mx-auto mt-2 flex max-w-md flex-col gap-1.5" contentEditable={false}>
        <Input
          value={caption}
          maxLength={300}
          onChange={(event) => updateAttributes({ caption: event.target.value })}
          placeholder={t("media.figure.captionPlaceholder")}
          aria-label={t("media.figure.captionPlaceholder")}
          className="h-8 text-center text-xs"
        />
        <Input
          value={alt}
          maxLength={255}
          onChange={(event) => updateAttributes({ alt: event.target.value })}
          placeholder={t("media.figure.altPlaceholder")}
          aria-label={t("media.figure.altPlaceholder")}
          className="h-8 text-center text-xs"
        />
      </div>
    </NodeViewWrapper>
  )
}
