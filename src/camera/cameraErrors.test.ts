import { describe, expect, it } from 'vitest'
import { describeCameraError } from './cameraErrors'

function domError(name: string) {
  return new DOMException('test', name)
}

describe('describeCameraError', () => {
  it.each([
    ['NotAllowedError', 'permission-denied'],
    ['SecurityError', 'permission-denied'],
    ['NotFoundError', 'not-found'],
    ['OverconstrainedError', 'not-found'],
    ['NotReadableError', 'in-use'],
  ])('maps %s to %s', (name, kind) => {
    expect(describeCameraError(domError(name)).kind).toBe(kind)
  })

  it('falls back to a generic error for anything else', () => {
    expect(describeCameraError('oops').kind).toBe('unknown')
  })
})
