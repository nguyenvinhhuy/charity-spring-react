"use client"

import { useEffect, useImperativeHandle, useRef, useState } from "react"
import type { ChangeEvent, DragEvent, Ref } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { restrictToVerticalAxis } from "@dnd-kit/modifiers"
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, ImagePlus, Trash2 } from "lucide-react"
import { getErrorMessage } from "@/api/axios"
import { uploadImage } from "@/features/media/api"
import { THUMB_TRANSFORM, cloudinaryUrl } from "@/features/media/cloudinary"
import { compressImage } from "@/features/media/compress"
import type { ImageInput, MediaImage } from "@/features/media/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/** Most photos one album may hold in the form (the server accepts more; this keeps the form usable). */
const MAX_IMAGES = 30

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"]

/** An album entry in the form: already uploaded (has `url`) or picked locally and waiting for save (has `file`). */
interface GalleryItem {
  key: string
  url: string | null
  file: File | null
  previewUrl: string
  caption: string
  captionEn: string
  alt: string
}

export interface GalleryUploadHandle {
  /** Uploads every newly picked photo and returns the whole album, in order, ready to send to the API. */
  commit: () => Promise<ImageInput[]>
}

interface GalleryUploadFieldProps {
  /** The saved album to start from; later changes to this prop are ignored (remount with a new `key` to reset). */
  value: MediaImage[]
  ref?: Ref<GalleryUploadHandle>
}

/**
 * Turns a saved album entry into an editable form item.
 *
 * @param image the saved image
 */
function fromSaved(image: MediaImage): GalleryItem {
  return {
    key: `saved-${image.id}`,
    url: image.url,
    file: null,
    previewUrl: cloudinaryUrl(image.url, THUMB_TRANSFORM),
    caption: image.caption ?? "",
    captionEn: image.captionEn ?? "",
    alt: image.alt ?? "",
  }
}

/**
 * Turns a picked file into a form item with a local preview.
 *
 * @param file the picked image file
 */
function fromFile(file: File): GalleryItem {
  return {
    key: `new-${crypto.randomUUID()}`,
    url: null,
    file,
    previewUrl: URL.createObjectURL(file),
    caption: "",
    captionEn: "",
    alt: "",
  }
}

/**
 * Turns an empty string into null, keeping non-empty strings trimmed.
 *
 * @param value the raw input value
 */
function orNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

interface RowProps {
  item: GalleryItem
  onChange: (patch: Partial<Pick<GalleryItem, "caption" | "captionEn" | "alt">>) => void
  onRemove: () => void
  disabled: boolean
}

/**
 * Renders one sortable album row with a drag handle, thumbnail, caption and alt fields, and a delete button.
 *
 * @param item the album entry to show
 * @param onChange called with the edited caption or alt fields
 * @param onRemove called when the delete button is pressed
 * @param disabled whether editing is locked (during upload)
 */
function GalleryRow({ item, onChange, onRemove, disabled }: RowProps) {
  const { t } = useTranslation()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.key })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("bg-background flex items-start gap-3 rounded-lg border p-3", isDragging && "z-10 shadow-lg")}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={t("media.gallery.reorder")}
            disabled={disabled}
            className="text-muted-foreground hover:text-foreground mt-1 cursor-grab touch-none rounded p-1 active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent>{t("media.gallery.reorder")}</TooltipContent>
      </Tooltip>

      <img src={item.previewUrl} alt="" className="bg-muted size-20 shrink-0 rounded-md object-cover" />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Input
          value={item.caption}
          maxLength={500}
          disabled={disabled}
          onChange={(event) => onChange({ caption: event.target.value })}
          placeholder={t("media.gallery.captionPlaceholder")}
          aria-label={t("media.gallery.captionPlaceholder")}
        />
        <Input
          value={item.captionEn}
          maxLength={500}
          disabled={disabled}
          onChange={(event) => onChange({ captionEn: event.target.value })}
          placeholder={t("media.gallery.captionEnPlaceholder")}
          aria-label={t("media.gallery.captionEnPlaceholder")}
        />
        <Input
          value={item.alt}
          maxLength={255}
          disabled={disabled}
          onChange={(event) => onChange({ alt: event.target.value })}
          placeholder={t("media.gallery.altPlaceholder")}
          aria-label={t("media.gallery.altPlaceholder")}
        />
      </div>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("media.gallery.remove")}
            disabled={disabled}
            onClick={onRemove}
          >
            <Trash2 className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t("media.gallery.remove")}</TooltipContent>
      </Tooltip>
    </li>
  )
}

/**
 * Renders an album editor with multi-pick, drag-to-reorder, per-photo captions and alt text, and deferred upload.
 *
 * @param value the saved album to start from
 * @param ref imperative handle exposing {@link GalleryUploadHandle.commit}
 */
export function GalleryUploadField({ value, ref }: GalleryUploadFieldProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<GalleryItem[]>(() => value.map(fromSaved))
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const itemsRef = useRef(items)
  const uploading = progress !== null

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  // Local previews hold object URLs; release them when the field goes away.
  useEffect(
    () => () => {
      itemsRef.current.forEach((item) => {
        if (item.file) URL.revokeObjectURL(item.previewUrl)
      })
    },
    [],
  )

  // Uploads wait for commit() so cancelling the form never leaves orphan files on Cloudinary.
  useImperativeHandle(ref, () => ({
    /**
     * Compresses and uploads the newly added photos, then returns the whole album in its current order.
     *
     * @return the album entries ready to send to the API
     */
    async commit() {
      const pending = items.filter((item) => item.file).length
      const result: ImageInput[] = []
      let done = 0
      if (pending > 0) setProgress({ done, total: pending })
      try {
        for (const item of items) {
          let url = item.url
          if (!url && item.file) {
            const compressed = await compressImage(item.file)
            url = (await uploadImage(compressed)).url
            done += 1
            setProgress({ done, total: pending })
            // Remember the uploaded URL so a failed save can be retried without re-uploading this photo.
            setItems((current) => current.map((c) => (c.key === item.key ? { ...c, url, file: null } : c)))
          }
          result.push({
            url: url as string,
            caption: orNull(item.caption),
            captionEn: orNull(item.captionEn),
            alt: orNull(item.alt),
          })
        }
        return result
      } catch (err) {
        toast.error(getErrorMessage(err))
        throw err
      } finally {
        setProgress(null)
      }
    },
  }))

  /**
   * Adds picked or dropped image files to the album, respecting the size cap.
   *
   * @param files the files to add
   */
  function addFiles(files: File[]) {
    const images = files.filter((file) => ACCEPTED_TYPES.includes(file.type))
    if (images.length < files.length) toast.error(t("media.gallery.badType"))
    const room = MAX_IMAGES - items.length
    if (images.length > room) toast.error(t("media.gallery.tooMany", { max: MAX_IMAGES }))
    const accepted = images.slice(0, Math.max(room, 0))
    if (accepted.length > 0) setItems((current) => [...current, ...accepted.map(fromFile)])
  }

  /**
   * Adds the files chosen in the file dialog.
   *
   * @param event the input change event
   */
  function onPick(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.target.files ?? []))
    event.target.value = ""
  }

  /**
   * Adds the files dropped onto the dropzone.
   *
   * @param event the drop event
   */
  function onDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    setDragOver(false)
    addFiles(Array.from(event.dataTransfer.files))
  }

  /**
   * Moves the dragged row to its new position in the album.
   *
   * @param event the drag-end event
   */
  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setItems((current) => {
      const from = current.findIndex((item) => item.key === active.id)
      const to = current.findIndex((item) => item.key === over.id)
      return arrayMove(current, from, to)
    })
  }

  /**
   * Removes one photo from the album and frees its local preview.
   *
   * @param key the album entry's key
   */
  function removeItem(key: string) {
    setItems((current) => {
      const removed = current.find((item) => item.key === key)
      if (removed?.file) URL.revokeObjectURL(removed.previewUrl)
      return current.filter((item) => item.key !== key)
    })
  }

  /**
   * Updates fields of one album entry.
   *
   * @param key the album entry's key
   * @param patch the fields to change
   */
  function patchItem(key: string, patch: Partial<GalleryItem>) {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  }

  return (
    <div className="flex flex-col gap-3">
      {items.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={items.map((item) => item.key)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-2">
              {items.map((item) => (
                <GalleryRow
                  key={item.key}
                  item={item}
                  disabled={uploading}
                  onChange={(patch) => patchItem(item.key, patch)}
                  onRemove={() => removeItem(item.key)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <button
        type="button"
        disabled={uploading || items.length >= MAX_IMAGES}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cn(
          "flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-5 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          dragOver
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
        )}
      >
        <ImagePlus className="text-muted-foreground/60 size-6" />
        <span className="text-sm font-medium">
          {uploading
            ? t("media.gallery.uploading", { done: progress.done, total: progress.total })
            : t("media.gallery.add")}
        </span>
        <span className="text-muted-foreground text-xs">
          {t("media.gallery.hint", { count: items.length, max: MAX_IMAGES })}
        </span>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        multiple
        onChange={onPick}
        className="hidden"
      />
    </div>
  )
}
