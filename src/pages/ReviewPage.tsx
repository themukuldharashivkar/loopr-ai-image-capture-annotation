import { Icon } from '../components/Icon'
import { QualityIndicator } from '../features/quality/QualityIndicator'
import type { QualityReport } from '../features/quality/assessQuality'
import type { Photo } from '../types'
import { formatResolution } from '../utils/format'
import styles from './ReviewPage.module.css'

interface ReviewPageProps {
  photo: Photo
  quality: QualityReport | null
  onRetake: () => void
  onContinue: () => void
}

const METHOD_LABEL: Record<Photo['method'], string> = {
  'image-capture': 'Full-resolution still (ImageCapture)',
  'video-frame': 'Video frame',
  upload: 'Uploaded file',
}

/** Shows the captured photo with its quality report before annotating. */
export function ReviewPage({ photo, quality, onRetake, onContinue }: ReviewPageProps) {
  // When the photo is poor, nudge the user towards retaking it.
  const suggestRetake = quality?.level === 'poor'

  return (
    <main className={styles.page}>
      <div className={styles.photo}>
        <img src={photo.url} alt="Captured photo" />
      </div>

      <div className={styles.panel}>
        <QualityIndicator report={quality} />
        <p className={styles.meta}>
          {formatResolution(photo.width, photo.height)} · {METHOD_LABEL[photo.method]}
        </p>
        <div className={styles.actions}>
          <button type="button" className={`btn ${suggestRetake ? 'btn--primary' : ''}`} onClick={onRetake}>
            <Icon name="retake" />
            <span>Retake</span>
          </button>
          <button type="button" className={`btn ${suggestRetake ? '' : 'btn--primary'}`} onClick={onContinue}>
            <Icon name="check" />
            <span>{suggestRetake ? 'Annotate anyway' : 'Annotate'}</span>
          </button>
        </div>
      </div>
    </main>
  )
}
