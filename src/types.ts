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
