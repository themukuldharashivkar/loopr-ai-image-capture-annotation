import type { CaptureMethod, Photo } from '../../types'

const JPEG_QUALITY = 0.92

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
 * 1. ImageCapture.takePhoto() (Chromium, recent iOS Safari) uses the camera's photo pipeline and can
 *    return images larger than the video stream, so it's preferred.
 * 2. Otherwise the current video frame is drawn to a canvas at full stream size.
 *
 * When the torch is on we always use the video frame: takePhoto() reconfigures the
 * camera for a still shot, which switches the torch off on some devices and gives
 * a dark photo. The video frame is exactly what the (lit) preview shows.
 */
export async function captureStill(
  track: MediaStreamTrack,
  video: HTMLVideoElement,
  { torchOn }: CaptureOptions,
): Promise<{ blob: Blob; method: CaptureMethod }> {
  const ImageCapture = (globalThis as { ImageCapture?: ImageCaptureConstructor }).ImageCapture

  if (ImageCapture && !torchOn) {
    try {
      const blob = await takeFullResolutionPhoto(new ImageCapture(track))
      return { blob, method: 'image-capture' }
    } catch {
      // Some devices expose ImageCapture but fail to take photos; use the video frame.
    }
  }

  return { blob: await grabVideoFrame(video), method: 'video-frame' }
}

async function takeFullResolutionPhoto(imageCapture: ImageCaptureLike): Promise<Blob> {
  const capabilities = await imageCapture.getPhotoCapabilities().catch(() => null)
  const imageWidth = capabilities?.imageWidth?.max
  const imageHeight = capabilities?.imageHeight?.max

  return imageCapture.takePhoto(imageWidth && imageHeight ? { imageWidth, imageHeight } : undefined)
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

/** Turns an image blob (from the camera or a file upload) into a Photo. */
export async function createPhoto(blob: Blob, method: CaptureMethod): Promise<Photo> {
  const bitmap = await createImageBitmap(blob)
  const { width, height } = bitmap
  bitmap.close()

  return { blob, url: URL.createObjectURL(blob), width, height, sizeBytes: blob.size, method }
}
