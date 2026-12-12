import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { captureStill } from './capturePhoto'

const track = {} as MediaStreamTrack
const video = { videoWidth: 1920, videoHeight: 1080 } as HTMLVideoElement
const photoBlob = new Blob(['photo'], { type: 'image/jpeg' })
const frameBlob = new Blob(['frame'], { type: 'image/jpeg' })

/** Photo size the fake camera reports. Larger than the 1920×1080 stream by default. */
let photoCapabilities = { imageWidth: { max: 4000 }, imageHeight: { max: 3000 } }
const takePhoto = vi.fn()
const getImageData = vi.fn()

/** Pixel data for a uniformly grey image of the given brightness (0–255). */
function pixels(brightness: number) {
  return { data: new Uint8ClampedArray(32 * 32 * 4).fill(brightness) }
}

/** The preview and the photo are sampled in that order. */
function brightness({ preview, photo }: { preview: number; photo: number }) {
  getImageData.mockReturnValueOnce(pixels(preview)).mockReturnValueOnce(pixels(photo))
}

beforeEach(() => {
  photoCapabilities = { imageWidth: { max: 4000 }, imageHeight: { max: 3000 } }
  takePhoto.mockReset().mockResolvedValue(photoBlob)
  getImageData.mockReset().mockReturnValue(pixels(128))

  // A stand-in for the ImageCapture API.
  vi.stubGlobal(
    'ImageCapture',
    class {
      takePhoto = takePhoto
      getPhotoCapabilities = () => Promise.resolve(photoCapabilities)
    },
  )
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ close: vi.fn() }))

  // jsdom has no real canvas, so fake drawing, reading and encoding.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: vi.fn(),
    getImageData,
  } as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(frameBlob))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('captureStill', () => {
  it('uses the photo API when it gives more pixels and the photo is exposed like the preview', async () => {
    brightness({ preview: 120, photo: 110 })
    const result = await captureStill(track, video, { torchOn: false })

    expect(takePhoto).toHaveBeenCalledWith({ imageWidth: 4000, imageHeight: 3000 })
    expect(result).toEqual({ blob: photoBlob, method: 'image-capture' })
  })

  it('uses the preview frame when the photo comes out much darker than the preview', async () => {
    brightness({ preview: 120, photo: 20 })
    const result = await captureStill(track, video, { torchOn: false })

    expect(takePhoto).toHaveBeenCalled()
    expect(result).toEqual({ blob: frameBlob, method: 'video-frame' })
  })

  it('uses the preview frame when the photo API would not add pixels (e.g. iPhone)', async () => {
    photoCapabilities = { imageWidth: { max: 1920 }, imageHeight: { max: 1080 } }
    const result = await captureStill(track, video, { torchOn: false })

    expect(takePhoto).not.toHaveBeenCalled()
    expect(result).toEqual({ blob: frameBlob, method: 'video-frame' })
  })

  it('uses the lit preview frame when the torch is on, because takePhoto() can switch the torch off', async () => {
    const result = await captureStill(track, video, { torchOn: true })

    expect(takePhoto).not.toHaveBeenCalled()
    expect(result).toEqual({ blob: frameBlob, method: 'video-frame' })
  })

  it('falls back to the preview frame when takePhoto() fails', async () => {
    takePhoto.mockRejectedValue(new Error('not supported'))
    const result = await captureStill(track, video, { torchOn: false })

    expect(result).toEqual({ blob: frameBlob, method: 'video-frame' })
  })

  it('uses the preview frame when ImageCapture is not available', async () => {
    vi.stubGlobal('ImageCapture', undefined)
    const result = await captureStill(track, video, { torchOn: false })

    expect(result.method).toBe('video-frame')
  })
})
