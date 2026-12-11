import { useState } from 'react'
import { Icon } from '../components/Icon'
import { PhotoUploadButton } from '../components/PhotoUploadButton'
import type { Photo } from '../types'
import { formatMegapixels, formatResolution } from '../utils/format'
import { useCamera } from '../camera/useCamera'

interface CameraScreenProps {
  onPhoto: (photo: Photo) => void
}

export function CameraScreen({ onPhoto }: CameraScreenProps) {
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
    <main className="camera-screen">
      <video
        ref={camera.videoRef}
        className={`camera-video ${mirrored ? 'camera-video--mirrored' : ''}`}
        hidden={camera.status === 'error'}
        playsInline
        muted
        autoPlay
      />

      {camera.status === 'starting' && <p className="camera-message">Starting camera…</p>}

      {camera.status === 'error' && camera.error && (
        <section className="camera-error" role="alert">
          <h1>{camera.error.title}</h1>
          <p>{camera.error.message}</p>
          <div className="camera-error__actions">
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
          <header className="camera-topbar">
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
            <p className="camera-toast" role="alert">
              {captureError}
            </p>
          )}

          <footer className="camera-controls">
            <PhotoUploadButton onPhoto={onPhoto} className="icon-btn icon-btn--labelless" label="Upload" />
            <button
              type="button"
              className="shutter"
              onClick={handleCapture}
              disabled={isCapturing}
              aria-label="Take photo"
            />
            {camera.canSwitchCamera ? (
              <button type="button" className="icon-btn" onClick={camera.switchCamera} aria-label="Switch camera">
                <Icon name="switchCamera" />
              </button>
            ) : (
              <span className="icon-btn-placeholder" />
            )}
          </footer>
        </>
      )}
    </main>
  )
}
