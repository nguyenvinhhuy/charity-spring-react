"use client"

import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import Lightbox from "yet-another-react-lightbox"
import Captions from "yet-another-react-lightbox/plugins/captions"
import Counter from "yet-another-react-lightbox/plugins/counter"
import Zoom from "yet-another-react-lightbox/plugins/zoom"
import "yet-another-react-lightbox/styles.css"
import "yet-another-react-lightbox/plugins/captions.css"
import "yet-another-react-lightbox/plugins/counter.css"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { FULL_TRANSFORM, cloudinaryUrl } from "@/features/media/cloudinary"

/** A photo to show in the lightbox; the caption is optional. */
export interface LightboxImage {
  url: string
  caption?: string | null
  captionEn?: string | null
  alt?: string | null
}

interface ImageLightboxProps {
  images: LightboxImage[]
  /** Index of the slide to show, or -1 while closed. */
  index: number
  onClose: () => void
}

/**
 * A full-screen photo viewer with swipe, pinch/scroll zoom, a "3/12" counter and captions in the active language.
 *
 * @param images the photos to browse
 * @param index the slide to open on, or -1 while closed
 * @param onClose called when the viewer should close
 */
export function ImageLightbox({ images, index, onClose }: ImageLightboxProps) {
  const { t, i18n } = useTranslation()

  const slides = useMemo(
    () =>
      images.map((image) => ({
        src: cloudinaryUrl(image.url, FULL_TRANSFORM),
        alt: image.alt ?? "",
        description: localized(i18n.language, image.caption ?? "", image.captionEn ?? null) || undefined,
      })),
    [images, i18n.language],
  )

  return (
    <Lightbox
      open={index >= 0}
      index={Math.max(index, 0)}
      close={onClose}
      slides={slides}
      plugins={[Captions, Counter, Zoom]}
      captions={{ descriptionTextAlign: "center" }}
      controller={{ closeOnBackdropClick: true }}
      labels={{
        Close: t("media.lightbox.close"),
        Previous: t("media.lightbox.previous"),
        Next: t("media.lightbox.next"),
        "Zoom in": t("media.lightbox.zoomIn"),
        "Zoom out": t("media.lightbox.zoomOut"),
      }}
    />
  )
}
