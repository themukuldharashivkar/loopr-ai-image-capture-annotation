import { Icon } from '../components/Icon'
import type { Annotation, Size } from '../types'

interface AnnotationListProps {
  annotations: Annotation[]
  selectedId: string | null
  /** Original image size, used to show boxes in real pixels. */
  imageSize: Size
  onSelect: (id: string) => void
  onRename: (id: string, label: string) => void
  onDelete: (id: string) => void
  onClearAll: () => void
}

export function AnnotationList({
  annotations,
  selectedId,
  imageSize,
  onSelect,
  onRename,
  onDelete,
  onClearAll,
}: AnnotationListProps) {
  return (
    <aside className="annotation-list" aria-label="Annotations">
      <header className="annotation-list__header">
        <h2>
          Annotations <span className="count">{annotations.length}</span>
        </h2>
        {annotations.length > 0 && (
          <button type="button" className="btn btn--ghost btn--small" onClick={onClearAll}>
            Clear all
          </button>
        )}
      </header>

      {annotations.length === 0 ? (
        <p className="annotation-list__empty">Drag on the photo to draw your first box.</p>
      ) : (
        <ul>
          {annotations.map((annotation) => {
            const width = Math.round(annotation.width * imageSize.width)
            const height = Math.round(annotation.height * imageSize.height)
            const isSelected = annotation.id === selectedId

            return (
              <li
                key={annotation.id}
                className={`annotation-item ${isSelected ? 'annotation-item--selected' : ''}`}
                onClick={() => onSelect(annotation.id)}
              >
                <span className="annotation-item__swatch" style={{ background: annotation.color }} />
                <div className="annotation-item__body">
                  <input
                    className="annotation-item__label"
                    value={annotation.label}
                    aria-label="Annotation label"
                    onFocus={() => onSelect(annotation.id)}
                    onChange={(event) => onRename(annotation.id, event.target.value)}
                  />
                  <span className="annotation-item__size">
                    {width} × {height} px
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-btn icon-btn--small"
                  aria-label={`Delete ${annotation.label}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onDelete(annotation.id)
                  }}
                >
                  <Icon name="trash" size={18} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
