/** Square crop used by album thumbnails (about 2x the largest rendered cell, for sharp retina screens). */
export const THUMB_TRANSFORM = "w_600,h_600,c_fill,f_auto,q_auto"

/** Wide transform used for lightbox slides and in-article figures. */
export const FULL_TRANSFORM = "w_1600,c_limit,f_auto,q_auto"

const UPLOAD_MARKER = "/image/upload/"

/**
 * Inserts a Cloudinary delivery transformation into an uploaded image URL; other URLs pass through untouched.
 *
 * @param url the stored image URL
 * @param transform the Cloudinary transformation string, e.g. `w_600,c_fill`
 */
export function cloudinaryUrl(url: string, transform: string): string {
  if (!url.includes("res.cloudinary.com") || !url.includes(UPLOAD_MARKER)) return url
  return url.replace(UPLOAD_MARKER, `${UPLOAD_MARKER}${transform}/`)
}
