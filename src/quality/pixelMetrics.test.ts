import { describe, expect, it } from 'vitest'
import { laplacianVariance, meanBrightness, toGrayscale } from './pixelMetrics'

/** Builds a square grayscale image from a function of (x, y). */
function makeImage(size: number, valueAt: (x: number, y: number) => number) {
  const gray = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) gray[y * size + x] = valueAt(x, y)
  return gray
}

describe('pixel metrics', () => {
  it('converts RGBA pixels to luminance', () => {
    const white = new Uint8ClampedArray([255, 255, 255, 255])
    const black = new Uint8ClampedArray([0, 0, 0, 255])
    expect(toGrayscale(white)[0]).toBeCloseTo(255)
    expect(toGrayscale(black)[0]).toBe(0)
  })

  it('computes mean brightness', () => {
    expect(meanBrightness(new Float32Array([0, 100, 200]))).toBe(100)
    expect(meanBrightness(new Float32Array())).toBe(0)
  })

  it('gives a flat image zero sharpness', () => {
    expect(laplacianVariance(makeImage(10, () => 128), 10, 10)).toBe(0)
  })

  it('scores a detailed image sharper than a smooth gradient', () => {
    const checkerboard = makeImage(10, (x, y) => ((x + y) % 2 ? 255 : 0))
    const gradient = makeImage(10, (x) => x * 25)

    expect(laplacianVariance(checkerboard, 10, 10)).toBeGreaterThan(laplacianVariance(gradient, 10, 10))
  })
})
