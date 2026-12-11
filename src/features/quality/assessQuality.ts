import { formatBytes, formatMegapixels } from '../../utils/format'
import type { PhotoMetrics } from './analyzePhoto'

export type QualityLevel = 'good' | 'fair' | 'poor'

export interface QualityCheck {
  id: 'resolution' | 'fileSize' | 'sharpness' | 'brightness'
  label: string
  value: string
  level: QualityLevel
  message: string
}

export interface QualityReport {
  /** The worst level among all checks. */
  level: QualityLevel
  checks: QualityCheck[]
}

/**
 * Thresholds for each check. "good" and "fair" are minimums; anything below
 * "fair" is poor. Brightness is a range because both too dark and too bright are bad.
 */
export const QUALITY_THRESHOLDS = {
  megapixels: { good: 8, fair: 2 },
  fileSizeKB: { good: 800, fair: 250 },
  /** Laplacian variance measured at ANALYSIS_SIZE. */
  sharpness: { good: 120, fair: 50 },
  /** Laplacian variance that counts as a perfect 100/100 sharpness score in the UI. */
  sharpnessForFullScore: 200,
  /** Mean luminance 0–255. */
  brightness: { tooDark: 40, dim: 70, bright: 200, tooBright: 225 },
} as const

const LEVEL_RANK: Record<QualityLevel, number> = { good: 0, fair: 1, poor: 2 }

export function assessQuality(metrics: PhotoMetrics): QualityReport {
  const checks: QualityCheck[] = [checkResolution(metrics), checkFileSize(metrics)]
  if (metrics.sharpness !== undefined) checks.push(checkSharpness(metrics.sharpness))
  if (metrics.brightness !== undefined) checks.push(checkBrightness(metrics.brightness))

  const level = checks.reduce<QualityLevel>(
    (worst, check) => (LEVEL_RANK[check.level] > LEVEL_RANK[worst] ? check.level : worst),
    'good',
  )
  return { level, checks }
}

/** Level for a measurement where higher is better. */
function levelFromMinimums(value: number, minimums: { good: number; fair: number }): QualityLevel {
  if (value >= minimums.good) return 'good'
  if (value >= minimums.fair) return 'fair'
  return 'poor'
}

function checkResolution({ width, height }: PhotoMetrics): QualityCheck {
  const level = levelFromMinimums((width * height) / 1_000_000, QUALITY_THRESHOLDS.megapixels)
  const messages: Record<QualityLevel, string> = {
    good: 'High resolution — fine details will be visible.',
    fair: 'Usable, but small details may be hard to see.',
    poor: 'Low resolution. Move closer or use a better camera.',
  }
  return { id: 'resolution', label: 'Resolution', value: formatMegapixels(width, height), level, message: messages[level] }
}

function checkFileSize({ sizeBytes }: PhotoMetrics): QualityCheck {
  const level = levelFromMinimums(sizeBytes / 1024, QUALITY_THRESHOLDS.fileSizeKB)
  const messages: Record<QualityLevel, string> = {
    good: 'Plenty of image detail was kept.',
    fair: 'Moderate detail — the image may be compressed.',
    poor: 'Very small file; the image is likely heavily compressed or lacks detail.',
  }
  return { id: 'fileSize', label: 'File size', value: formatBytes(sizeBytes), level, message: messages[level] }
}

/**
 * The raw Laplacian variance has no upper limit (photos of text can reach
 * thousands), so the UI shows it as a 0–100 score that's easier to read.
 */
export function sharpnessScore(variance: number): number {
  return Math.min(100, Math.round((variance / QUALITY_THRESHOLDS.sharpnessForFullScore) * 100))
}

function checkSharpness(sharpness: number): QualityCheck {
  const level = levelFromMinimums(sharpness, QUALITY_THRESHOLDS.sharpness)
  const messages: Record<QualityLevel, string> = {
    good: 'In focus.',
    fair: 'Slightly soft. Hold the device steady while capturing.',
    poor: 'Blurry. Hold the device still, make sure the subject is in focus, and retake.',
  }
  return { id: 'sharpness', label: 'Sharpness', value: `${sharpnessScore(sharpness)}/100`, level, message: messages[level] }
}

function checkBrightness(brightness: number): QualityCheck {
  const { tooDark, dim, bright, tooBright } = QUALITY_THRESHOLDS.brightness
  const value = `${Math.round((brightness / 255) * 100)}%`

  if (brightness < tooDark) {
    return { id: 'brightness', label: 'Lighting', value, level: 'poor', message: 'Too dark. Add light or turn on the torch.' }
  }
  if (brightness > tooBright) {
    return { id: 'brightness', label: 'Lighting', value, level: 'poor', message: 'Overexposed. Reduce glare or direct light.' }
  }
  if (brightness < dim) {
    return { id: 'brightness', label: 'Lighting', value, level: 'fair', message: 'A little dark. More light would help.' }
  }
  if (brightness > bright) {
    return { id: 'brightness', label: 'Lighting', value, level: 'fair', message: 'A little bright. Some highlights may be lost.' }
  }
  return { id: 'brightness', label: 'Lighting', value, level: 'good', message: 'Well lit.' }
}
