import { useMemo, useReducer } from 'react'
import type { Annotation, NormalizedRect } from '../types'
import { annotationReducer, initialAnnotationState } from './annotationState'

export function useAnnotations() {
  const [state, dispatch] = useReducer(annotationReducer, initialAnnotationState)

  const actions = useMemo(
    () => ({
      add: (rect: NormalizedRect) => dispatch({ type: 'add', id: crypto.randomUUID(), rect }),
      update: (id: string, changes: Partial<Omit<Annotation, 'id'>>) => dispatch({ type: 'update', id, changes }),
      remove: (id: string) => dispatch({ type: 'remove', id }),
      select: (id: string | null) => dispatch({ type: 'select', id }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [],
  )

  return { annotations: state.annotations, selectedId: state.selectedId, ...actions }
}

export type AnnotationsApi = ReturnType<typeof useAnnotations>
