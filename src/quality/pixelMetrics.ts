/** Pure pixel math used by the quality check. Kept free of DOM APIs so it's easy to test. */

/** Converts RGBA pixels to luminance values (0–255) using Rec. 601 weights. */
export function toGrayscale(rgba: Uint8ClampedArray): Float32Array {
  const gray = new Float32Array(rgba.length / 4)
  for (let i = 0; i < gray.length; i++) {
    const p = i * 4
    gray[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]
  }
  return gray
}

/** Average luminance, 0 (black) to 255 (white). */
export function meanBrightness(gray: Float32Array): number {
  if (gray.length === 0) return 0
  let sum = 0
  for (const value of gray) sum += value
  return sum / gray.length
}

/**
 * Variance of the Laplacian — a standard sharpness measure. A sharp image has
 * strong edges, so the Laplacian varies a lot; a blurry image gives a low value.
 */
export function laplacianVariance(gray: Float32Array, width: number, height: number): number {
  if (width < 3 || height < 3) return 0

  let sum = 0
  let sumOfSquares = 0
  let count = 0

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const laplacian = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width]
      sum += laplacian
      sumOfSquares += laplacian * laplacian
      count++
    }
  }

  const mean = sum / count
  return sumOfSquares / count - mean * mean
}
