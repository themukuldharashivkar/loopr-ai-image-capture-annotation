import type { Annotation, NormalizedRect } from '../types'

/** Distinct, readable box colors, cycled as boxes are added. */
export const ANNOTATION_COLORS = ['#3b82f6', '#f97316', '#22c55e', '#e11d48', '#a855f7', '#eab308', '#14b8a6']

export interface AnnotationState {
  annotations: Annotation[]
  selectedId: string | null
  /** Used for default labels ("Box 1", "Box 2", …) and colors. */
  nextNumber: number
}

export type AnnotationAction =
  | { type: 'add'; id: string; rect: NormalizedRect }
  | { type: 'update'; id: string; changes: Partial<Omit<Annotation, 'id'>> }
  | { type: 'remove'; id: string }
  | { type: 'select'; id: string | null }
  | { type: 'clear' }

export const initialAnnotationState: AnnotationState = { annotations: [], selectedId: null, nextNumber: 1 }

export function annotationReducer(state: AnnotationState, action: AnnotationAction): AnnotationState {
  switch (action.type) {
    case 'add': {
      const annotation: Annotation = {
        ...action.rect,
        id: action.id,
        label: `Box ${state.nextNumber}`,
        color: ANNOTATION_COLORS[(state.nextNumber - 1) % ANNOTATION_COLORS.length],
      }
      return {
        annotations: [...state.annotations, annotation],
        selectedId: annotation.id,
        nextNumber: state.nextNumber + 1,
      }
    }

    case 'update':
      return {
        ...state,
        annotations: state.annotations.map((annotation) =>
          annotation.id === action.id ? { ...annotation, ...action.changes } : annotation,
        ),
      }

    case 'remove':
      return {
        ...state,
        annotations: state.annotations.filter((annotation) => annotation.id !== action.id),
        selectedId: state.selectedId === action.id ? null : state.selectedId,
      }

    case 'select':
      return { ...state, selectedId: action.id }

    case 'clear':
      return initialAnnotationState
  }
}
