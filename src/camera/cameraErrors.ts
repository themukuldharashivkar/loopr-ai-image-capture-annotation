export type CameraErrorKind =
  | 'insecure-context'
  | 'unsupported'
  | 'permission-denied'
  | 'not-found'
  | 'in-use'
  | 'disconnected'
  | 'unknown'

export interface CameraError {
  kind: CameraErrorKind
  title: string
  message: string
}

const ERRORS: Record<CameraErrorKind, Omit<CameraError, 'kind'>> = {
  'insecure-context': {
    title: 'Camera needs a secure connection',
    message: 'Browsers only allow camera access over HTTPS or on localhost. Open the app from a secure URL.',
  },
  unsupported: {
    title: 'Camera not supported',
    message: "This browser can't access a camera. You can still upload a photo instead.",
  },
  'permission-denied': {
    title: 'Camera permission denied',
    message: 'Allow camera access in your browser settings, then try again.',
  },
  'not-found': {
    title: 'No camera found',
    message: 'No camera is connected to this device. You can upload a photo instead.',
  },
  'in-use': {
    title: 'Camera is busy',
    message: 'Another app or browser tab may be using the camera. Close it and try again.',
  },
  disconnected: {
    title: 'Camera disconnected',
    message: 'The camera stopped sending video. Reconnect it and try again.',
  },
  unknown: {
    title: 'Could not start the camera',
    message: 'Something went wrong while starting the camera. Please try again.',
  },
}

export function cameraError(kind: CameraErrorKind): CameraError {
  return { kind, ...ERRORS[kind] }
}

/** Maps an error thrown by getUserMedia to a message the user can act on. */
export function describeCameraError(error: unknown): CameraError {
  // DOMException isn't an Error subclass in every environment, so read `name` directly.
  const name = typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : ''

  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return cameraError('permission-denied')
    case 'NotFoundError':
    case 'OverconstrainedError':
      return cameraError('not-found')
    case 'NotReadableError':
    case 'AbortError':
      return cameraError('in-use')
    default:
      return cameraError('unknown')
  }
}

/** Returns an error if this environment can't use the camera at all, otherwise null. */
export function checkCameraSupport(): CameraError | null {
  if (!window.isSecureContext) return cameraError('insecure-context')
  if (!navigator.mediaDevices?.getUserMedia) return cameraError('unsupported')
  return null
}
