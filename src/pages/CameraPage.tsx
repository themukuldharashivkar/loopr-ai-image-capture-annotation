import { useState } from 'react'
import { Icon } from '../components/Icon'
import { PhotoUploadButton } from '../features/camera/PhotoUploadButton'
import type { Photo } from '../types'
import { formatMegapixels, formatResolution } from '../utils/format'
import { useCamera } from '../features/camera/useCamera'
import styles from './CameraPage.module.css'

interface CameraPageProps {
  onPhoto: (photo: Photo) => void
}

export function CameraPage({ onPhoto }: CameraPageProps) {
  const camera = useCamera()
  const [isCapturing, setIsCapturing] = useState(false)
  const [captureError, setCaptureError] = useState<string | null>(null)

  async function handleCapture() {
    setIsCapturing(true)
    setCaptureError(null)
    try {
      onPhoto(await camera.capture())
    } catch {
      setCaptureError('Could not take the photo. Please try again.')
      setIsCapturing(false)
    }
  }

  const isLive = camera.status === 'live'
  const mirrored = camera.facingMode === 'user' // selfie previews feel natural mirrored

  return (
    <main className={styles.page}>
      <video
        ref={camera.videoRef}
        className={mirrored ? `${styles.video} ${styles.mirrored}` : styles.video}
        hidden={camera.status === 'error'}
        playsInline
        muted
        autoPlay
      />

      {camera.status === 'starting' && <p className={styles.message}>Starting camera…</p>}

      {camera.status === 'error' && camera.error && (
        <section className={styles.error} role="alert">
          <h1>{camera.error.title}</h1>
          <p>{camera.error.message}</p>
          <div className={styles.errorActions}>
            {camera.error.kind !== 'unsupported' && camera.error.kind !== 'insecure-context' && (
              <button type="button" className="btn btn--primary" onClick={camera.restart}>
                Try again
              </button>
            )}
            <PhotoUploadButton onPhoto={onPhoto} label="Upload a photo instead" />
          </div>
        </section>
      )}

      {isLive && (
        <>
          <header className={styles.topbar}>
            {camera.resolution && (
              <span className="chip" title="Live camera resolution">
                {formatResolution(camera.resolution.width, camera.resolution.height)} ·{' '}
                {formatMegapixels(camera.resolution.width, camera.resolution.height)}
              </span>
            )}
            <button
              type="button"
              className={`icon-btn ${camera.torch.on ? 'icon-btn--active' : ''}`}
              onClick={camera.torch.toggle}
              disabled={!camera.torch.supported}
              aria-pressed={camera.torch.on}
              aria-label={camera.torch.on ? 'Turn torch off' : 'Turn torch on'}
              title={camera.torch.supported ? 'Torch' : 'Torch is not supported on this device or browser'}
            >
              <Icon name={camera.torch.on ? 'torch' : 'torchOff'} />
            </button>
          </header>

          {captureError && (
            <p className={styles.toast} role="alert">
              {captureError}
            </p>
          )}

          <footer className={styles.controls}>
            <PhotoUploadButton onPhoto={onPhoto} className="icon-btn icon-btn--labelless" label="Upload" />
            <button
              type="button"
              className={styles.shutter}
              onClick={handleCapture}
              disabled={isCapturing}
              aria-label="Take photo"
            />
            {camera.canSwitchCamera ? (
              <button type="button" className="icon-btn" onClick={camera.switchCamera} aria-label="Switch camera">
                <Icon name="switchCamera" />
              </button>
            ) : (
              <span className={styles.controlPlaceholder} />
            )}
          </footer>
        </>
      )}
    </main>
  )
}
