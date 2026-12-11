import type { Size } from '../../types'
import type { Annotation } from './types'

export interface ExportedAnnotation {
  label: string
  /** Box in the original image's pixels. */
  x: number
  y: number
  width: number
  height: number
}

/** Converts annotations to pixel coordinates of the original image, ready to save as JSON. */
export function exportAnnotations(annotations: Annotation[], imageSize: Size) {
  return {
    image: { width: imageSize.width, height: imageSize.height },
    annotations: annotations.map<ExportedAnnotation>((annotation) => ({
      label: annotation.label,
      x: Math.round(annotation.x * imageSize.width),
      y: Math.round(annotation.y * imageSize.height),
      width: Math.round(annotation.width * imageSize.width),
      height: Math.round(annotation.height * imageSize.height),
    })),
  }
}
