import { describe, expect, it } from 'vitest'
import { assessQuality, sharpnessScore } from './assessQuality'

const goodPhoto = { width: 4000, height: 3000, sizeBytes: 3 * 1024 * 1024, brightness: 128, sharpness: 300 }

function level(report: ReturnType<typeof assessQuality>, id: string) {
  return report.checks.find((check) => check.id === id)?.level
}

describe('assessQuality', () => {
  it('rates a large, sharp, well-lit photo as good', () => {
    const report = assessQuality(goodPhoto)
    expect(report.level).toBe('good')
    expect(report.checks).toHaveLength(4)
  })

  it('rates resolution by megapixels', () => {
    expect(level(assessQuality({ ...goodPhoto, width: 1920, height: 1080 }), 'resolution')).toBe('fair')
    expect(level(assessQuality({ ...goodPhoto, width: 640, height: 480 }), 'resolution')).toBe('poor')
  })

  it('flags blurry photos', () => {
    expect(level(assessQuality({ ...goodPhoto, sharpness: 80 }), 'sharpness')).toBe('fair')
    expect(level(assessQuality({ ...goodPhoto, sharpness: 10 }), 'sharpness')).toBe('poor')
  })

  it('flags photos that are too dark or too bright', () => {
    expect(level(assessQuality({ ...goodPhoto, brightness: 20 }), 'brightness')).toBe('poor')
    expect(level(assessQuality({ ...goodPhoto, brightness: 60 }), 'brightness')).toBe('fair')
    expect(level(assessQuality({ ...goodPhoto, brightness: 240 }), 'brightness')).toBe('poor')
  })

  it('uses the worst check as the overall level', () => {
    expect(assessQuality({ ...goodPhoto, sizeBytes: 100 * 1024 }).level).toBe('poor')
  })

  it('skips pixel checks when the analysis was not available', () => {
    const report = assessQuality({ width: 4000, height: 3000, sizeBytes: 3 * 1024 * 1024 })
    expect(report.checks.map((check) => check.id)).toEqual(['resolution', 'fileSize'])
  })

  it('shows sharpness as a 0–100 score', () => {
    const sharpness = (report: ReturnType<typeof assessQuality>) =>
      report.checks.find((check) => check.id === 'sharpness')?.value

    expect(sharpness(assessQuality({ ...goodPhoto, sharpness: 60 }))).toBe('30/100')
    expect(sharpness(assessQuality({ ...goodPhoto, sharpness: 8318 }))).toBe('100/100')
  })
})

describe('sharpnessScore', () => {
  it('scales the variance and caps it at 100', () => {
    expect(sharpnessScore(0)).toBe(0)
    expect(sharpnessScore(120)).toBe(60)
    expect(sharpnessScore(5000)).toBe(100)
  })
})
