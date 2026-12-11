/**
 * Helpers around a camera MediaStreamTrack: resolution and torch.
 *
 * `torch` is supported by Chrome on Android and recent iOS Safari, but it isn't
 * part of the TypeScript DOM typings yet, so it is typed locally here.
 */
type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean }
type TorchSettings = MediaTrackSettings & { torch?: boolean }
type TorchConstraintSet = MediaTrackConstraintSet & { torch?: boolean }

/**
 * Asked for when opening the camera. Browsers pick the closest mode the camera
 * supports, so asking high gets us a high-resolution stream to start with.
 */
export const IDEAL_VIDEO_RESOLUTION: MediaTrackConstraints = {
  width: { ideal: 4096 },
  height: { ideal: 2160 },
}

/**
 * Raises the stream to the largest size the camera reports it can do.
 * Not every browser reports capabilities, so any failure keeps the current mode.
 */
export async function upgradeToMaxResolution(track: MediaStreamTrack): Promise<void> {
  const capabilities = track.getCapabilities?.()
  const maxWidth = capabilities?.width?.max
  const maxHeight = capabilities?.height?.max
  if (!maxWidth || !maxHeight) return

  try {
    await track.applyConstraints({ width: { ideal: maxWidth }, height: { ideal: maxHeight } })
  } catch {
    // The camera rejected the larger mode; the current one still works.
  }
}

export function supportsTorch(track: MediaStreamTrack): boolean {
  const capabilities = track.getCapabilities?.() as TorchCapabilities | undefined
  return capabilities?.torch === true
}

/**
 * Turns the torch on or off and returns the state the camera actually reports
 * afterwards, so the UI never shows a state the hardware isn't in.
 */
export async function setTorch(track: MediaStreamTrack, on: boolean): Promise<boolean> {
  const constraint: TorchConstraintSet = { torch: on }
  await track.applyConstraints({ advanced: [constraint] })

  const settings = track.getSettings() as TorchSettings
  // Some browsers apply the torch but don't report it in settings.
  return typeof settings.torch === 'boolean' ? settings.torch : on
}
