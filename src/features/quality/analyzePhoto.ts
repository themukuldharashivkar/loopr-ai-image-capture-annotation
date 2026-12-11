import type { Photo } from '../../types'
import { laplacianVariance, meanBrightness, toGrayscale } from './pixelMetrics'

/**
 * Sharpness and brightness are measured on a downscaled copy: it's fast even for
 * 12 MP photos, and it makes the sharpness score independent of the photo's size.
 */
export const ANALYSIS_SIZE = 512

export interface PhotoMetrics {
  width: number
  height: number
  sizeBytes: number
  /** Missing when the pixel analysis couldn't run. */
  brightness?: number
  sharpness?: number
}

export async function analyzePhoto(photo: Photo): Promise<PhotoMetrics> {
  const bitmap = await createImageBitmap(photo.blob)
  const scale = Math.min(1, ANALYSIS_SIZE / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas is not available.')

  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const gray = toGrayscale(context.getImageData(0, 0, width, height).data)

  return {
    width: photo.width,
    height: photo.height,
    sizeBytes: photo.sizeBytes,
    brightness: meanBrightness(gray),
    sharpness: laplacianVariance(gray, width, height),
  }
}
