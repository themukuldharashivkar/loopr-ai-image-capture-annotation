import { useCallback, useEffect, useRef, useState } from 'react'
import type { Photo, Size } from '../../types'
import { captureStill, createPhoto } from './capturePhoto'
import { cameraError, checkCameraSupport, describeCameraError, type CameraError } from './cameraErrors'
import { IDEAL_VIDEO_RESOLUTION, setTorch, supportsTorch, upgradeToMaxResolution } from './trackControls'

export type CameraStatus = 'starting' | 'live' | 'error'
export type FacingMode = 'environment' | 'user'

/**
 * Owns the camera stream: starting and stopping it, switching cameras,
 * the torch, and taking photos. Attach `videoRef` to a <video> element.
 */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)

  const [facingMode, setFacingMode] = useState<FacingMode>('environment')
  const [status, setStatus] = useState<CameraStatus>('starting')
  const [error, setError] = useState<CameraError | null>(null)
  const [resolution, setResolution] = useState<Size | null>(null)
  const [canSwitchCamera, setCanSwitchCamera] = useState(false)
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  // Changing this restarts the camera (used by "Try again").
  const [restartCount, setRestartCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    let stream: MediaStream | null = null
    const video = videoRef.current

    const fail = (cameraFailure: CameraError) => {
      if (cancelled) return
      setError(cameraFailure)
      setStatus('error')
    }

    const updateResolution = () => {
      if (video?.videoWidth) setResolution({ width: video.videoWidth, height: video.videoHeight })
    }

    async function start() {
      setStatus('starting')
      setError(null)
      setTorchOn(false)

      const supportError = checkCameraSupport()
      if (supportError) return fail(supportError)

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facingMode }, ...IDEAL_VIDEO_RESOLUTION },
        })
        if (cancelled) return stopStream(stream)

        const [track] = stream.getVideoTracks()
        await upgradeToMaxResolution(track)
        if (cancelled) return

        trackRef.current = track
        track.addEventListener('ended', () => fail(cameraError('disconnected')))

        if (video) {
          video.srcObject = stream
          await video.play().catch(() => {
            // Autoplay can be blocked; the stream still shows once the user interacts.
          })
        }
        if (cancelled) return

        updateResolution()
        setTorchSupported(supportsTorch(track))
        setCanSwitchCamera(await hasMultipleCameras())
        setStatus('live')
      } catch (err) {
        fail(describeCameraError(err))
      }
    }

    // The stream size changes when a phone rotates; keep the displayed resolution current.
    video?.addEventListener('resize', updateResolution)
    start()

    return () => {
      cancelled = true
      video?.removeEventListener('resize', updateResolution)
      if (stream) stopStream(stream)
      trackRef.current = null
    }
  }, [facingMode, restartCount])

  const toggleTorch = useCallback(async () => {
    const track = trackRef.current
    if (!track || !torchSupported) return

    try {
      setTorchOn(await setTorch(track, !torchOn))
    } catch {
      // The camera refused; it's still in its previous state, so the UI is too.
    }
  }, [torchOn, torchSupported])

  const switchCamera = useCallback(() => {
    setFacingMode((current) => (current === 'environment' ? 'user' : 'environment'))
  }, [])

  const restart = useCallback(() => setRestartCount((count) => count + 1), [])

  const capture = useCallback(async (): Promise<Photo> => {
    const track = trackRef.current
    const video = videoRef.current
    if (!track || !video) throw new Error('The camera is not ready yet.')

    const { blob, method } = await captureStill(track, video, { torchOn })
    return createPhoto(blob, method)
  }, [torchOn])

  return {
    videoRef,
    status,
    error,
    facingMode,
    resolution,
    canSwitchCamera,
    torch: { supported: torchSupported, on: torchOn, toggle: toggleTorch },
    switchCamera,
    restart,
    capture,
  }
}

function stopStream(stream: MediaStream) {
  stream.getTracks().forEach((track) => track.stop())
}

async function hasMultipleCameras(): Promise<boolean> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    return devices.filter((device) => device.kind === 'videoinput').length > 1
  } catch {
    return false
  }
}
