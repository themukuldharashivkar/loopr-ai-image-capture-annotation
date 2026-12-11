import { describe, expect, it } from 'vitest'
import { exportAnnotations } from './exportAnnotations'

describe('exportAnnotations', () => {
  it('converts boxes to pixels of the original image', () => {
    const result = exportAnnotations(
      [{ id: '1', label: 'Dog', color: '#000', x: 0.25, y: 0.5, width: 0.5, height: 0.25 }],
      { width: 4000, height: 3000 },
    )

    expect(result).toEqual({
      image: { width: 4000, height: 3000 },
      annotations: [{ label: 'Dog', x: 1000, y: 1500, width: 2000, height: 750 }],
    })
  })
})
