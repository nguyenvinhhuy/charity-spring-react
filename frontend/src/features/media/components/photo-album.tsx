"use client"

import { useState } from "react"
import { ImageLightbox, type LightboxImage } from "@/features/media/components/image-lightbox"
import { PhotoGrid } from "@/features/media/components/photo-grid"

interface PhotoAlbumProps {
  images: LightboxImage[]
}

/**
 * A photo grid that opens a full-screen viewer (with captions, swipe and zoom) on the clicked photo.
 *
 * @param images the album photos
 */
export function PhotoAlbum({ images }: PhotoAlbumProps) {
  const [openIndex, setOpenIndex] = useState(-1)

  return (
    <>
      <PhotoGrid images={images} onOpen={setOpenIndex} />
      <ImageLightbox images={images} index={openIndex} onClose={() => setOpenIndex(-1)} />
    </>
  )
}
