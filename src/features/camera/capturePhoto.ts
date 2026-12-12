import type { CaptureMethod, Photo, Size } from '../../types'

const JPEG_QUALITY = 0.92

/** A photo counts as badly exposed if it's this much darker than the preview was. */
const UNDEREXPOSED_RATIO = 0.6

/** Minimal typing for the ImageCapture API, which TypeScript's DOM lib doesn't include. */
interface ImageCaptureLike {
  takePhoto(settings?: { imageWidth?: number; imageHeight?: number }): Promise<Blob>
  getPhotoCapabilities(): Promise<{ imageWidth?: { max?: number }; imageHeight?: { max?: number } }>
}
type ImageCaptureConstructor = new (track: MediaStreamTrack) => ImageCaptureLike

interface CaptureOptions {
  /** Whether the torch is currently lit. */
  torchOn: boolean
}

/**
 * Takes a still photo from the camera.
 *
 * By default we save the current video frame: it is exactly what the user saw in
 * the preview when they tapped the shutter.
 *
 * ImageCapture.takePhoto() switches the camera into a separate still-photo mode.
 * That mode can produce larger images than the video stream, but it can also
 * differ from the preview: on some devices it turns the torch off, and in low
 * light it can fire before its exposure has adjusted, giving a much darker photo.
 * So we only use it when it adds pixels, the torch is off, and its photo isn't
 * much darker than the preview.
 */
export async function captureStill(
  track: MediaStreamTrack,
  video: HTMLVideoElement,
  { torchOn }: CaptureOptions,
): Promise<{ blob: Blob; method: CaptureMethod }> {
  // Grab the preview frame first, so it reflects the moment the shutter was tapped.
  const previewBrightness = sampleBrightness(video)
  const frame = { blob: await grabVideoFrame(video), method: 'video-frame' as const }

  const ImageCapture = (globalThis as { ImageCapture?: ImageCaptureConstructor }).ImageCapture
  if (!ImageCapture || torchOn) return frame

  try {
    const imageCapture = new ImageCapture(track)
    const photoSize = await maxPhotoSize(imageCapture)

    // The photo API is only worth it when it gives more pixels than the stream.
    const streamPixels = video.videoWidth * video.videoHeight
    if (photoSize && photoSize.width * photoSize.height <= streamPixels) return frame

    const photo = await imageCapture.takePhoto(
      photoSize ? { imageWidth: photoSize.width, imageHeight: photoSize.height } : undefined,
    )
    if ((await photoBrightness(photo)) < previewBrightness * UNDEREXPOSED_RATIO) return frame

    return { blob: photo, method: 'image-capture' }
  } catch {
    // Some devices expose ImageCapture but fail to take photos.
    return frame
  }
}

async function maxPhotoSize(imageCapture: ImageCaptureLike): Promise<Size | null> {
  const capabilities = await imageCapture.getPhotoCapabilities().catch(() => null)
  const width = capabilities?.imageWidth?.max
  const height = capabilities?.imageHeight?.max
  return width && height ? { width, height } : null
}

function grabVideoFrame(video: HTMLVideoElement): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  canvas.getContext('2d')?.drawImage(video, 0, 0)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the photo.'))),
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}

async function photoBrightness(photo: Blob): Promise<number> {
  const bitmap = await createImageBitmap(photo)
  const brightness = sampleBrightness(bitmap)
  bitmap.close()
  return brightness
}

/** Average luminance (0–255) of an image, measured on a tiny copy so it's fast. */
function sampleBrightness(source: CanvasImageSource): number {
  const size = 32
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return 0

  context.drawImage(source, 0, 0, size, size)
  const { data } = context.getImageData(0, 0, size, size)
  let sum = 0
  for (let i = 0; i < data.length; i += 4) {
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  return sum / (data.length / 4)
}

/** Turns an image blob (from the camera or a file upload) into a Photo. */
export async function createPhoto(blob: Blob, method: CaptureMethod): Promise<Photo> {
  const bitmap = await createImageBitmap(blob)
  const { width, height } = bitmap
  bitmap.close()

  return { blob, url: URL.createObjectURL(blob), width, height, sizeBytes: blob.size, method }
}
