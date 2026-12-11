import type Konva from 'konva'
import type { Box } from 'konva/lib/shapes/Transformer'
import { useEffect, useRef } from 'react'
import { Label, Rect, Tag, Text, Transformer } from 'react-konva'
import type { Rect as PixelRect, Size } from '../../types'
import type { Annotation } from './types'
import { clamp, clampRect, MIN_BOX_SIZE } from './geometry'

interface AnnotationBoxProps {
  annotation: Annotation
  /** The box in canvas pixels. */
  rect: PixelRect
  /** Canvas size; the box can't leave it. */
  bounds: Size
  isSelected: boolean
  onSelect: () => void
  onChange: (rect: PixelRect) => void
}

// Bigger resize handles on touch screens, where fingers need larger targets.
const HANDLE_SIZE = window.matchMedia?.('(pointer: coarse)').matches ? 18 : 10

/** One editable bounding box: drag to move, use the handles to resize. */
export function AnnotationBox({ annotation, rect, bounds, isSelected, onSelect, onChange }: AnnotationBoxProps) {
  const boxRef = useRef<Konva.Rect>(null)
  const labelRef = useRef<Konva.Label>(null)
  const transformerRef = useRef<Konva.Transformer>(null)

  // Attach the resize handles to this box while it's selected.
  useEffect(() => {
    if (isSelected && transformerRef.current && boxRef.current) {
      transformerRef.current.nodes([boxRef.current])
      transformerRef.current.getLayer()?.batchDraw()
    }
  }, [isSelected])

  // Konva moves the box itself during drag/resize; keep the label following it.
  function moveLabelToBox() {
    const box = boxRef.current
    if (box) labelRef.current?.position({ x: box.x(), y: box.y() })
  }

  function keepInsideWhileDragging(position: Konva.Vector2d): Konva.Vector2d {
    return {
      x: clamp(position.x, 0, bounds.width - rect.width),
      y: clamp(position.y, 0, bounds.height - rect.height),
    }
  }

  function handleDragEnd() {
    const box = boxRef.current
    if (box) onChange({ ...rect, x: box.x(), y: box.y() })
  }

  function handleTransformEnd() {
    const box = boxRef.current
    if (!box) return

    // The transformer resizes by scaling; convert that scale back into width/height.
    const width = box.width() * box.scaleX()
    const height = box.height() * box.scaleY()
    box.scale({ x: 1, y: 1 })
    onChange(clampRect({ x: box.x(), y: box.y(), width, height }, bounds))
  }

  function limitResize(oldBox: Box, newBox: Box): Box {
    const tolerance = 1
    const tooSmall = newBox.width < MIN_BOX_SIZE || newBox.height < MIN_BOX_SIZE
    const outside =
      newBox.x < -tolerance ||
      newBox.y < -tolerance ||
      newBox.x + newBox.width > bounds.width + tolerance ||
      newBox.y + newBox.height > bounds.height + tolerance
    return tooSmall || outside ? oldBox : newBox
  }

  return (
    <>
      <Rect
        ref={boxRef}
        {...rect}
        stroke={annotation.color}
        strokeWidth={isSelected ? 3 : 2}
        strokeScaleEnabled={false}
        fill={withAlpha(annotation.color, isSelected ? 0.2 : 0.1)}
        draggable
        dragBoundFunc={keepInsideWhileDragging}
        onPointerDown={onSelect}
        onDragMove={moveLabelToBox}
        onDragEnd={handleDragEnd}
        onTransform={moveLabelToBox}
        onTransformEnd={handleTransformEnd}
        onMouseEnter={(event) => setCursor(event, 'move')}
        onMouseLeave={(event) => setCursor(event, '')}
      />
      <Label ref={labelRef} x={rect.x} y={rect.y} listening={false}>
        <Tag fill={annotation.color} />
        <Text text={annotation.label} fill="#fff" fontSize={12} padding={4} fontStyle="600" />
      </Label>
      {isSelected && (
        <Transformer
          ref={transformerRef}
          rotateEnabled={false}
          flipEnabled={false}
          keepRatio={false}
          ignoreStroke
          anchorSize={HANDLE_SIZE}
          anchorCornerRadius={HANDLE_SIZE / 2}
          borderStroke={annotation.color}
          anchorStroke={annotation.color}
          boundBoxFunc={limitResize}
        />
      )}
    </>
  )
}

function setCursor(event: Konva.KonvaEventObject<MouseEvent>, cursor: string) {
  const container = event.target.getStage()?.container()
  if (container) container.style.cursor = cursor
}

/** "#3b82f6" + 0.2 → "rgba(59, 130, 246, 0.2)" */
function withAlpha(hex: string, alpha: number): string {
  const value = parseInt(hex.slice(1), 16)
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`
}
