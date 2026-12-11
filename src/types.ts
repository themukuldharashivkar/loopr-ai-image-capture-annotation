/** How a photo was obtained. Shown in the UI and useful when debugging quality. */
export type CaptureMethod = 'image-capture' | 'video-frame' | 'upload'

/** A captured (or uploaded) photo, ready to review and annotate. */
export interface Photo {
  blob: Blob
  /** Object URL used to display the photo. Revoke it when the photo is discarded. */
  url: string
  /** Natural size of the image in pixels. */
  width: number
  height: number
  sizeBytes: number
  method: CaptureMethod
}

export interface Size {
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

/** A rectangle in pixels. */
export interface Rect extends Point, Size {}

/**
 * A rectangle in normalized image coordinates: every value is a fraction (0..1)
 * of the image's width or height. Storing boxes this way keeps them aligned with
 * the photo no matter what size it is displayed at.
 */
export type NormalizedRect = Rect

export interface Annotation extends NormalizedRect {
  id: string
  label: string
  color: string
}
