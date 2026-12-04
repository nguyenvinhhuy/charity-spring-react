/** A saved gallery image as returned by the API (post or campaign album). */
export interface MediaImage {
  id: number
  url: string
  caption: string | null
  captionEn: string | null
  alt: string | null
  sortOrder: number
}

/** One album entry as sent to the API; the position in the array is its sort order. */
export interface ImageInput {
  url: string
  caption: string | null
  captionEn: string | null
  alt: string | null
}

/** The shape returned by the document upload endpoint. */
export interface UploadedDocument {
  url: string
  sizeBytes: number
  originalName: string
}
