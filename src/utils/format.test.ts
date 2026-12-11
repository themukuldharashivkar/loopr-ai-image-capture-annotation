import { describe, expect, it } from 'vitest'
import { formatBytes, formatMegapixels, formatResolution } from './format'

describe('format', () => {
  it('formats byte sizes with sensible units', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(300 * 1024)).toBe('300 KB')
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB')
  })

  it('formats megapixels and resolution', () => {
    expect(formatMegapixels(4000, 3000)).toBe('12.0 MP')
    expect(formatResolution(1920, 1080)).toBe('1920 × 1080')
  })
})
