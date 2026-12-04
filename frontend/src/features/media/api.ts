import { api } from "@/api/axios"
import type { UploadedDocument } from "@/features/media/types"

export { uploadImage } from "@/api/media"

/**
 * Uploads a PDF document (multipart/form-data, field "file", staff only); returns its URL, size and file name.
 *
 * @param file the PDF file to upload
 */
export async function uploadDocument(file: File): Promise<UploadedDocument> {
  const formData = new FormData()
  formData.append("file", file)
  const { data } = await api.post<UploadedDocument>("/media/documents", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data
}
