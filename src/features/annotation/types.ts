import type { Rect } from '../../types'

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
