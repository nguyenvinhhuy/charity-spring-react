import imageCompression from "browser-image-compression"

/** Longest side after compression; phone photos are far larger than any screen needs. */
const MAX_DIMENSION = 2048

/** Backend limit per image is 5MB; aim a little below it. */
const MAX_SIZE_MB = 4.5

const INITIAL_QUALITY = 0.85

/**
 * Downscales and recompresses a photo in the browser before upload.
 *
 * @param file the picked image file
 * @return the compressed file, or the original when compression fails
 */
export async function compressImage(file: File): Promise<File> {
  try {
    return await imageCompression(file, {
      maxSizeMB: MAX_SIZE_MB,
      maxWidthOrHeight: MAX_DIMENSION,
      useWebWorker: true,
      initialQuality: INITIAL_QUALITY,
    })
  } catch {
    // The server still enforces its own size limit, so the original is safe to upload.
    return file
  }
}
