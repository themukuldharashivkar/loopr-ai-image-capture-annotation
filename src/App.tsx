import { lazy, Suspense, useEffect, useState } from 'react'
import { useAnnotations } from './annotation/useAnnotations'
import { usePhotoQuality } from './quality/usePhotoQuality'
import { CameraScreen } from './screens/CameraScreen'
import { ReviewScreen } from './screens/ReviewScreen'
import type { Photo } from './types'

// The annotation editor pulls in Konva (the bulk of the bundle), so it's only
// downloaded once the user reaches that step — the camera opens faster.
const AnnotateScreen = lazy(() => import('./screens/AnnotateScreen').then((m) => ({ default: m.AnnotateScreen })))

type Step = 'camera' | 'review' | 'annotate'

/** The app is a three-step flow: capture → review quality → annotate. */
export default function App() {
  const [step, setStep] = useState<Step>('camera')
  const [photo, setPhoto] = useState<Photo | null>(null)
  const quality = usePhotoQuality(photo)
  const annotations = useAnnotations()

  // Free the photo's memory when it's replaced or discarded.
  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo.url)
    }
  }, [photo])

  function handlePhoto(newPhoto: Photo) {
    setPhoto(newPhoto)
    annotations.clear()
    setStep('review')
  }

  function handleRetake() {
    setPhoto(null)
    setStep('camera')
  }

  if (!photo || step === 'camera') {
    return <CameraScreen onPhoto={handlePhoto} />
  }

  if (step === 'review') {
    return (
      <ReviewScreen photo={photo} quality={quality} onRetake={handleRetake} onContinue={() => setStep('annotate')} />
    )
  }

  return (
    <Suspense fallback={<p className="screen-loading">Loading editor…</p>}>
      <AnnotateScreen
        photo={photo}
        quality={quality}
        annotations={annotations}
        onBack={() => setStep('review')}
        onNewPhoto={handleRetake}
      />
    </Suspense>
  )
}
