import { describe, expect, it } from 'vitest'
import { ANNOTATION_COLORS, annotationReducer, initialAnnotationState, type AnnotationState } from './annotationState'

const rect = { x: 0.1, y: 0.1, width: 0.2, height: 0.2 }

function withTwoBoxes(): AnnotationState {
  const one = annotationReducer(initialAnnotationState, { type: 'add', id: 'a', rect })
  return annotationReducer(one, { type: 'add', id: 'b', rect })
}

describe('annotationReducer', () => {
  it('adds boxes with default labels and colors, selecting the newest', () => {
    const state = withTwoBoxes()

    expect(state.annotations.map((a) => a.label)).toEqual(['Box 1', 'Box 2'])
    expect(state.annotations[1].color).toBe(ANNOTATION_COLORS[1])
    expect(state.selectedId).toBe('b')
  })

  it('updates only the targeted box', () => {
    const state = annotationReducer(withTwoBoxes(), { type: 'update', id: 'a', changes: { label: 'Car', x: 0.5 } })

    expect(state.annotations[0]).toMatchObject({ label: 'Car', x: 0.5 })
    expect(state.annotations[1].label).toBe('Box 2')
  })

  it('removes a box and clears the selection if it was selected', () => {
    const state = annotationReducer(withTwoBoxes(), { type: 'remove', id: 'b' })

    expect(state.annotations.map((a) => a.id)).toEqual(['a'])
    expect(state.selectedId).toBeNull()
  })

  it('keeps the selection when a different box is removed', () => {
    const state = annotationReducer(withTwoBoxes(), { type: 'remove', id: 'a' })
    expect(state.selectedId).toBe('b')
  })

  it('clears everything and restarts numbering', () => {
    const state = annotationReducer(withTwoBoxes(), { type: 'clear' })
    expect(state).toEqual(initialAnnotationState)
  })
})
