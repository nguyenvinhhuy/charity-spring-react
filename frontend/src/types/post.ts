import type { ImageInput, MediaImage } from "@/features/media/types"

export interface PostSummary {
  id: number
  title: string
  slug: string
  summary: string | null
  titleEn: string | null
  summaryEn: string | null
  thumbnailUrl: string | null
  tags: string[]
  isPublished: boolean
  publishedAt: string | null
  createdAt: string
}

export interface PostDetail extends PostSummary {
  content: string
  contentEn: string | null
  images: MediaImage[]
  viewCount: number
  createdBy: number | null
  updatedAt: string
}

export interface CreatePostRequest {
  title: string
  summary: string | null
  content: string
  titleEn: string | null
  summaryEn: string | null
  contentEn: string | null
  thumbnailUrl: string | null
  tags: string[]
  /** The whole album in display order; omit to leave the stored album unchanged. */
  images?: ImageInput[]
}

export type UpdatePostRequest = CreatePostRequest
