import type Konva from 'konva'
import { useRef, useState } from 'react'
import { Image as KonvaImage, Layer, Rect, Stage } from 'react-konva'
import { useElementSize } from '../../hooks/useElementSize'
import { useLoadedImage } from '../../hooks/useLoadedImage'
import type { Photo, Point } from '../../types'
import type { Annotation, NormalizedRect } from './types'
import { AnnotationBox } from './AnnotationBox'
import { clampPoint, fitWithin, MIN_BOX_SIZE, rectFromPoints, toNormalized, toPixels } from './geometry'
import styles from './AnnotationCanvas.module.css'

interface AnnotationCanvasProps {
  photo: Photo
  annotations: Annotation[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onCreate: (rect: NormalizedRect) => void
  onChange: (id: string, rect: NormalizedRect) => void
}

type PointerEvent = Konva.KonvaEventObject<globalThis.PointerEvent>

/**
 * Shows the photo scaled to fit its container and lets the user draw and edit boxes.
 * Boxes are stored normalized (0..1) and converted to pixels for the current canvas
 * size on every render, which keeps them aligned when the layout changes.
 */
export function AnnotationCanvas({ photo, annotations, selectedId, onSelect, onCreate, onChange }: AnnotationCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const containerSize = useElementSize(containerRef)
  const image = useLoadedImage(photo.url)
  const canvasSize = fitWithin(photo, containerSize)

  // The box being drawn: where the drag started and where the pointer is now.
  const [draft, setDraft] = useState<{ start: Point; current: Point } | null>(null)

  function pointerPosition(event: PointerEvent): Point | null {
    const position = event.target.getStage()?.getPointerPosition()
    return position ? clampPoint(position, canvasSize) : null
  }

  function handlePointerDown(event: PointerEvent) {
    // Pressing on a box selects/moves it (handled by the box). Pressing on the
    // photo itself starts drawing a new box.
    const pressedOnPhoto = event.target === event.target.getStage() || event.target.name() === 'photo'
    if (!pressedOnPhoto) return

    onSelect(null)
    const point = pointerPosition(event)
    if (point) setDraft({ start: point, current: point })
  }

  function handlePointerMove(event: PointerEvent) {
    if (!draft) return
    const point = pointerPosition(event)
    if (point) setDraft({ ...draft, current: point })
  }

  function finishDrawing() {
    if (!draft) return
    const rect = rectFromPoints(draft.start, draft.current)
    // Ignore taps and tiny accidental drags.
    if (rect.width >= MIN_BOX_SIZE && rect.height >= MIN_BOX_SIZE) {
      onCreate(toNormalized(rect, canvasSize))
    }
    setDraft(null)
  }

  const isReady = image && canvasSize.width > 0 && canvasSize.height > 0

  return (
    <div ref={containerRef} className={styles.canvas}>
      {!isReady && <p className={styles.loading}>Loading photo…</p>}
      {isReady && (
        <Stage
          width={canvasSize.width}
          height={canvasSize.height}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrawing}
          onPointerLeave={finishDrawing}
        >
          <Layer>
            <KonvaImage name="photo" image={image} width={canvasSize.width} height={canvasSize.height} />

            {annotations.map((annotation) => (
              <AnnotationBox
                key={annotation.id}
                annotation={annotation}
                rect={toPixels(annotation, canvasSize)}
                bounds={canvasSize}
                isSelected={annotation.id === selectedId}
                onSelect={() => onSelect(annotation.id)}
                onChange={(rect) => onChange(annotation.id, toNormalized(rect, canvasSize))}
              />
            ))}

            {draft && (
              <Rect
                {...rectFromPoints(draft.start, draft.current)}
                stroke="#fff"
                strokeWidth={2}
                dash={[6, 4]}
                listening={false}
              />
            )}
          </Layer>
        </Stage>
      )}
    </div>
  )
}
