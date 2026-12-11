import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { captureStill } from './capturePhoto'

const track = {} as MediaStreamTrack
const video = { videoWidth: 1920, videoHeight: 1080 } as HTMLVideoElement
const photoBlob = new Blob(['photo'], { type: 'image/jpeg' })
const frameBlob = new Blob(['frame'], { type: 'image/jpeg' })

const takePhoto = vi.fn()

beforeEach(() => {
  takePhoto.mockReset().mockResolvedValue(photoBlob)

  // A stand-in for the ImageCapture API.
  vi.stubGlobal(
    'ImageCapture',
    class {
      takePhoto = takePhoto
      getPhotoCapabilities = () => Promise.resolve({})
    },
  )

  // jsdom has no real canvas, so fake drawing and encoding the video frame.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(frameBlob))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('captureStill', () => {
  it('uses the full-resolution photo API when the torch is off', async () => {
    const result = await captureStill(track, video, { torchOn: false })

    expect(takePhoto).toHaveBeenCalled()
    expect(result).toEqual({ blob: photoBlob, method: 'image-capture' })
  })

  it('uses the lit video frame when the torch is on, because takePhoto() can switch the torch off', async () => {
    const result = await captureStill(track, video, { torchOn: true })

    expect(takePhoto).not.toHaveBeenCalled()
    expect(result).toEqual({ blob: frameBlob, method: 'video-frame' })
  })

  it('falls back to the video frame when takePhoto() fails', async () => {
    takePhoto.mockRejectedValue(new Error('not supported'))
    const result = await captureStill(track, video, { torchOn: false })

    expect(result).toEqual({ blob: frameBlob, method: 'video-frame' })
  })

  it('uses the video frame when ImageCapture is not available', async () => {
    vi.stubGlobal('ImageCapture', undefined)
    const result = await captureStill(track, video, { torchOn: false })

    expect(result.method).toBe('video-frame')
  })
})
