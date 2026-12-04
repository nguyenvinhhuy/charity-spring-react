"use client"

import { useMemo, useRef, useState } from "react"
import type { MouseEvent } from "react"
import DOMPurify from "dompurify"
import { ImageLightbox, type LightboxImage } from "@/features/media/components/image-lightbox"
import { cn } from "@/lib/utils"

interface ArticleContentProps {
  /** Untrusted HTML (a post body); it is sanitized here before rendering. */
  html: string
  className?: string
}

/**
 * Renders a post body as sanitized HTML whose photos open in a swipeable lightbox.
 *
 * @param html the post body HTML
 * @param className extra classes for the content wrapper
 */
export function ArticleContent({ html, className }: ArticleContentProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [photos, setPhotos] = useState<LightboxImage[]>([])
  const [openIndex, setOpenIndex] = useState(-1)
  const sanitized = useMemo(() => DOMPurify.sanitize(html), [html])

  /**
   * Collects every photo in the article and opens the viewer on the one that was clicked.
   *
   * @param event the click event on the article body
   */
  function onClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target
    if (!(target instanceof HTMLImageElement) || !containerRef.current) return
    const images = Array.from(containerRef.current.querySelectorAll("img"))
    setPhotos(
      images.map((img) => ({
        url: img.getAttribute("src") ?? "",
        alt: img.getAttribute("alt"),
        caption: img.closest("figure")?.querySelector("figcaption")?.textContent ?? null,
      })),
    )
    setOpenIndex(images.indexOf(target))
  }

  return (
    <>
      {/* The click only upgrades an image to a lightbox; the same photos are reachable in the album and as links. */}
      <div
        ref={containerRef}
        onClick={onClick}
        className={cn("[&_img]:cursor-zoom-in", className)}
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
      <ImageLightbox images={photos} index={openIndex} onClose={() => setOpenIndex(-1)} />
    </>
  )
}
