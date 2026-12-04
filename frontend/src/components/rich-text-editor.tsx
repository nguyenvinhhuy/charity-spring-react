"use client"

import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, ReactNode } from "react"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Bold, Heading2, ImagePlus, Italic, Link as LinkIcon, List, ListOrdered, Loader2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { getErrorMessage } from "@/api/axios"
import { uploadImage } from "@/features/media/api"
import { compressImage } from "@/features/media/compress"
import { IMAGE_FIGURE_NODE, ImageFigure } from "@/features/media/tiptap/image-figure"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp"

/**
 * Reads the editor's HTML without the trailing empty paragraph.
 *
 * @param editor the editor to read
 */
function toStoredHtml(editor: Editor): string {
  // Tiptap 3 keeps that paragraph so the cursor can escape a trailing heading or list; it is not content.
  return editor.getHTML().replace(/(<p><\/p>)+$/, "")
}

interface ToolbarButtonProps {
  label: string
  active?: boolean
  disabled?: boolean
  onClick?: () => void
  children: ReactNode
}

/**
 * Renders an icon-only toolbar button with the shared tooltip and an accessible label.
 *
 * @param label the tooltip text and aria-label
 * @param active whether the matching format is active at the cursor
 * @param disabled whether the button is disabled
 * @param onClick called when the button is pressed
 * @param children the button's icon
 */
function ToolbarButton({ label, active = false, disabled, onClick, children }: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant={active ? "secondary" : "ghost"}
          className="size-8"
          aria-label={label}
          disabled={disabled}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

interface LinkButtonProps {
  editor: Editor
  active: boolean
}

/**
 * Renders the toolbar's link button, a popover with a URL field to set or remove the link on the selection.
 *
 * @param editor the editor the link applies to
 * @param active whether the cursor is inside a link
 */
function LinkButton({ editor, active }: LinkButtonProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState("")

  /**
   * Prefills the field with the current link when the popover opens.
   *
   * @param next the popover's new open state
   */
  function handleOpenChange(next: boolean) {
    if (next) setUrl((editor.getAttributes("link").href as string | undefined) ?? "")
    setOpen(next)
  }

  /** Applies the typed URL (adding https:// when no scheme is given) to the selection. */
  function apply() {
    const trimmed = url.trim()
    if (!trimmed) return
    const href = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run()
    setOpen(false)
  }

  /** Removes the link from the selection. */
  function remove() {
    editor.chain().focus().extendMarkRange("link").unsetLink().run()
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant={active ? "secondary" : "ghost"}
              className="size-8"
              aria-label={t("richTextEditor.link")}
            >
              <LinkIcon className="size-4" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("richTextEditor.link")}</TooltipContent>
      </Tooltip>
      <PopoverContent className="w-72 p-3" align="start">
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            // The popover is portaled, but React still bubbles its submit to the enclosing post form and would save it.
            event.stopPropagation()
            apply()
          }}
        >
          <Input
            autoFocus
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder={t("richTextEditor.linkPlaceholder")}
            aria-label={t("richTextEditor.link")}
          />
          <div className="flex justify-end gap-2">
            {active && (
              <Button type="button" variant="outline" size="sm" onClick={remove}>
                {t("richTextEditor.linkRemove")}
              </Button>
            )}
            <Button type="submit" size="sm" disabled={!url.trim()}>
              {t("richTextEditor.linkApply")}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}

interface RichTextEditorProps {
  value: string
  onChange: (html: string) => void
  className?: string
}

/**
 * Renders a Tiptap WYSIWYG editor that behaves like a controlled input and emits HTML on every change.
 *
 * @param value the current HTML content
 * @param onChange called with the new HTML content on every edit
 * @param className optional classes applied to the editor's outer wrapper
 */
export function RichTextEditor({ value, onChange, className }: RichTextEditorProps) {
  const { t } = useTranslation()
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } }), ImageFigure],
    content: value,
    editorProps: {
      attributes: {
        class:
          "min-h-32 px-3 py-2 text-sm focus:outline-none [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_h2]:text-lg [&_h2]:font-semibold [&_a]:text-primary [&_a]:underline",
      },
    },
    onUpdate: ({ editor }) => onChange(toStoredHtml(editor)),
  })

  // Tiptap 3 stops re-rendering per transaction, so the toolbar's active states must be subscribed to explicitly.
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      heading: current?.isActive("heading", { level: 2 }) ?? false,
      bulletList: current?.isActive("bulletList") ?? false,
      orderedList: current?.isActive("orderedList") ?? false,
      link: current?.isActive("link") ?? false,
    }),
  })

  // Syncs external value changes (form.reset on open-for-edit) without fighting typing, as no-op setContent is ignored.
  useEffect(() => {
    if (!editor) return
    if (value !== toStoredHtml(editor)) {
      editor.commands.setContent(value || "", { emitUpdate: false })
    }
  }, [value, editor])

  if (!editor) return null

  /**
   * Compresses and uploads each picked photo, then inserts it as a figure at the cursor.
   *
   * @param event the file input change event
   */
  async function onPickImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ""
    if (files.length === 0 || !editor) return
    setUploadingImage(true)
    // Uploads happen immediately because the editor needs a URL to show the photo.
    try {
      for (const file of files) {
        const { url } = await uploadImage(await compressImage(file))
        editor
          .chain()
          .focus()
          .insertContent({ type: IMAGE_FIGURE_NODE, attrs: { src: url, alt: "", caption: "" } })
          .run()
      }
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setUploadingImage(false)
    }
  }

  return (
    <div className={cn("rounded-md border", className)}>
      <div className="flex flex-wrap items-center gap-1 border-b p-1">
        <ToolbarButton
          label={t("richTextEditor.bold")}
          active={active.bold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t("richTextEditor.italic")}
          active={active.italic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t("richTextEditor.heading")}
          active={active.heading}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t("richTextEditor.bulletList")}
          active={active.bulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t("richTextEditor.numberedList")}
          active={active.orderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-4" />
        </ToolbarButton>
        <LinkButton editor={editor} active={active.link} />
        <ToolbarButton
          label={uploadingImage ? t("richTextEditor.imageUploading") : t("richTextEditor.image")}
          disabled={uploadingImage}
          onClick={() => imageInputRef.current?.click()}
        >
          {uploadingImage ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
        </ToolbarButton>
      </div>
      <EditorContent editor={editor} />
      <input
        ref={imageInputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        multiple
        onChange={onPickImages}
        className="hidden"
      />
    </div>
  )
}
