import { describe, expect, it } from 'vitest'
import { clampRect, fitWithin, rectFromPoints, toNormalized, toPixels } from './geometry'

describe('fitWithin', () => {
  it('keeps the aspect ratio while fitting the container', () => {
    expect(fitWithin({ width: 4000, height: 3000 }, { width: 800, height: 800 })).toEqual({ width: 800, height: 600 })
    expect(fitWithin({ width: 3000, height: 4000 }, { width: 800, height: 800 })).toEqual({ width: 600, height: 800 })
  })

  it('returns zero size for an empty image', () => {
    expect(fitWithin({ width: 0, height: 0 }, { width: 800, height: 600 })).toEqual({ width: 0, height: 0 })
  })
})

describe('rectFromPoints', () => {
  it('works for any drag direction', () => {
    const expected = { x: 10, y: 20, width: 40, height: 30 }
    expect(rectFromPoints({ x: 10, y: 20 }, { x: 50, y: 50 })).toEqual(expected)
    expect(rectFromPoints({ x: 50, y: 50 }, { x: 10, y: 20 })).toEqual(expected)
  })
})

describe('clampRect', () => {
  it('moves a box back inside the bounds', () => {
    expect(clampRect({ x: 90, y: -5, width: 20, height: 10 }, { width: 100, height: 100 })).toEqual({
      x: 80,
      y: 0,
      width: 20,
      height: 10,
    })
  })

  it('shrinks a box larger than the bounds', () => {
    expect(clampRect({ x: 0, y: 0, width: 150, height: 50 }, { width: 100, height: 100 }).width).toBe(100)
  })
})

describe('normalized coordinates', () => {
  it('round-trips between pixels and fractions', () => {
    const size = { width: 800, height: 600 }
    const rect = { x: 80, y: 60, width: 200, height: 150 }
    const normalized = toNormalized(rect, size)

    expect(normalized).toEqual({ x: 0.1, y: 0.1, width: 0.25, height: 0.25 })
    expect(toPixels(normalized, size)).toEqual(rect)
  })

  it('keeps a box on the same part of the image when the display size changes', () => {
    // Drawn on a large canvas…
    const normalized = toNormalized({ x: 400, y: 300, width: 200, height: 100 }, { width: 1600, height: 1200 })
    // …then shown on a small one with the same aspect ratio.
    expect(toPixels(normalized, { width: 400, height: 300 })).toEqual({ x: 100, y: 75, width: 50, height: 25 })
  })
})
