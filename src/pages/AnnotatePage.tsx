import { useEffect } from 'react'
import { AnnotationCanvas } from '../features/annotation/AnnotationCanvas'
import { AnnotationList } from '../features/annotation/AnnotationList'
import { exportAnnotations } from '../features/annotation/exportAnnotations'
import type { AnnotationsApi } from '../features/annotation/useAnnotations'
import { Icon } from '../components/Icon'
import { QualityIndicator } from '../features/quality/QualityIndicator'
import type { QualityReport } from '../features/quality/assessQuality'
import type { Photo } from '../types'
import { downloadTextFile } from '../utils/downloadFile'
import styles from './AnnotatePage.module.css'

interface AnnotatePageProps {
  photo: Photo
  quality: QualityReport | null
  annotations: AnnotationsApi
  onBack: () => void
  onNewPhoto: () => void
}

export function AnnotatePage({ photo, quality, annotations, onBack, onNewPhoto }: AnnotatePageProps) {
  useDeleteShortcut(annotations)

  function handleExport() {
    const data = exportAnnotations(annotations.annotations, photo)
    downloadTextFile('annotations.json', JSON.stringify(data, null, 2))
  }

  return (
    <main className={styles.page}>
      <header className={styles.toolbar}>
        <button type="button" className="btn btn--ghost" onClick={onBack} aria-label="Back to review">
          <Icon name="back" />
          <span className="hide-on-mobile">Back</span>
        </button>
        <QualityIndicator report={quality} variant="compact" />
        <div className={styles.toolbarEnd}>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={handleExport}
            disabled={annotations.annotations.length === 0}
          >
            <Icon name="download" />
            <span className="hide-on-mobile">Export</span>
          </button>
          <button type="button" className="btn" onClick={onNewPhoto}>
            <Icon name="retake" />
            <span className="hide-on-mobile">New photo</span>
          </button>
        </div>
      </header>

      <div className={styles.workspace}>
        <section className={styles.canvasArea}>
          <AnnotationCanvas
            photo={photo}
            annotations={annotations.annotations}
            selectedId={annotations.selectedId}
            onSelect={annotations.select}
            onCreate={annotations.add}
            onChange={annotations.update}
          />
          <p className={styles.hint}>Drag on the photo to draw a box. Drag a box to move it; use its handles to resize.</p>
        </section>

        <AnnotationList
          annotations={annotations.annotations}
          selectedId={annotations.selectedId}
          imageSize={photo}
          onSelect={annotations.select}
          onRename={(id, label) => annotations.update(id, { label })}
          onDelete={annotations.remove}
          onClearAll={annotations.clear}
        />
      </div>
    </main>
  )
}

/** Delete/Backspace removes the selected box; Escape deselects it. */
function useDeleteShortcut({ selectedId, remove, select }: AnnotationsApi) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const isTyping = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement
      if (isTyping || !selectedId) return

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        remove(selectedId)
      } else if (event.key === 'Escape') {
        select(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedId, remove, select])
}
