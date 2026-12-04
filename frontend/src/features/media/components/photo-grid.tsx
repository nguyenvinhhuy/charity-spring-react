"use client"

import { useTranslation } from "react-i18next"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { THUMB_TRANSFORM, cloudinaryUrl } from "@/features/media/cloudinary"
import type { LightboxImage } from "@/features/media/components/image-lightbox"
import { cn } from "@/lib/utils"

/** Most thumbnails shown before the last cell turns into a "+N" overflow tile. */
const MAX_VISIBLE = 9

/** Smallest album size where the first photo is enlarged to make a focal point. */
const FEATURE_MIN_COUNT = 3

interface PhotoGridProps {
  images: LightboxImage[]
  /** Called with the index of the clicked photo (index into `images`, not the visible subset). */
  onOpen: (index: number) => void
}

/**
 * Renders a responsive square-crop photo album with an enlarged first photo and a "+N" overflow tile.
 *
 * @param images the album photos
 * @param onOpen called with the clicked photo's index
 */
export function PhotoGrid({ images, onOpen }: PhotoGridProps) {
  const { t, i18n } = useTranslation()
  const visible = images.slice(0, MAX_VISIBLE)
  const hidden = images.length - visible.length
  const featureFirst = images.length >= FEATURE_MIN_COUNT

  return (
    <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
      {visible.map((image, index) => {
        const caption = localized(i18n.language, image.caption ?? "", image.captionEn ?? null)
        const isLast = index === visible.length - 1 && hidden > 0
        return (
          <li key={image.url} className={cn(featureFirst && index === 0 && "col-span-2 row-span-2")}>
            <button
              type="button"
              onClick={() => onOpen(index)}
              aria-label={caption || t("media.openPhoto", { index: index + 1 })}
              className="group bg-muted focus-visible:ring-ring relative block aspect-square h-full w-full cursor-pointer overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:outline-none"
            >
              <img
                src={cloudinaryUrl(image.url, THUMB_TRANSFORM)}
                alt={image.alt ?? caption}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              {caption && !isLast && (
                <span className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/70 to-transparent p-2 pt-6 text-left text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 md:block">
                  <span className="line-clamp-2">{caption}</span>
                </span>
              )}
              {isLast && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-2xl font-semibold text-white">
                  +{hidden}
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
