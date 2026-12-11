import { Icon } from '../components/Icon'
import { QualityIndicator } from '../quality/QualityIndicator'
import type { QualityReport } from '../quality/assessQuality'
import type { Photo } from '../types'
import { formatResolution } from '../utils/format'

interface ReviewScreenProps {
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
export function ReviewScreen({ photo, quality, onRetake, onContinue }: ReviewScreenProps) {
  // When the photo is poor, nudge the user towards retaking it.
  const suggestRetake = quality?.level === 'poor'

  return (
    <main className="review-screen">
      <div className="review-screen__photo">
        <img src={photo.url} alt="Captured photo" />
      </div>

      <div className="review-screen__panel">
        <QualityIndicator report={quality} />
        <p className="review-screen__meta">
          {formatResolution(photo.width, photo.height)} · {METHOD_LABEL[photo.method]}
        </p>
        <div className="review-screen__actions">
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
