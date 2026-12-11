import type { Point, Rect, Size } from '../../types'
import type { NormalizedRect } from './types'

/** Smallest box (in screen pixels) that counts as a deliberate drawing. */
export const MIN_BOX_SIZE = 8

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Largest size with the content's aspect ratio that fits inside the container. */
export function fitWithin(content: Size, container: Size): Size {
  if (content.width <= 0 || content.height <= 0) return { width: 0, height: 0 }
  const scale = Math.min(container.width / content.width, container.height / content.height)
  return { width: Math.floor(content.width * scale), height: Math.floor(content.height * scale) }
}

/** The rectangle spanned by two corners, whichever direction the user dragged. */
export function rectFromPoints(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  }
}

export function clampPoint(point: Point, bounds: Size): Point {
  return { x: clamp(point.x, 0, bounds.width), y: clamp(point.y, 0, bounds.height) }
}

/** Shrinks and moves a rectangle so it lies fully inside the bounds. */
export function clampRect(rect: Rect, bounds: Size): Rect {
  const width = clamp(rect.width, 0, bounds.width)
  const height = clamp(rect.height, 0, bounds.height)
  return {
    x: clamp(rect.x, 0, bounds.width - width),
    y: clamp(rect.y, 0, bounds.height - height),
    width,
    height,
  }
}

/** Pixels on a canvas of `size` → fractions of the image (0..1). */
export function toNormalized(rect: Rect, size: Size): NormalizedRect {
  const inside = clampRect(rect, size)
  return {
    x: inside.x / size.width,
    y: inside.y / size.height,
    width: inside.width / size.width,
    height: inside.height / size.height,
  }
}

/** Fractions of the image (0..1) → pixels on a canvas of `size`. */
export function toPixels(rect: NormalizedRect, size: Size): Rect {
  return {
    x: rect.x * size.width,
    y: rect.y * size.height,
    width: rect.width * size.width,
    height: rect.height * size.height,
  }
}
