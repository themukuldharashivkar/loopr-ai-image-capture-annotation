import { describe, expect, it, vi } from 'vitest'
import { setTorch, supportsTorch, upgradeToMaxResolution } from './trackControls'

/** A stand-in for a camera track that records the constraints applied to it. */
function fakeTrack({ capabilities = {}, settings = {} }: { capabilities?: object; settings?: object } = {}) {
  return {
    getCapabilities: () => capabilities,
    getSettings: () => settings,
    applyConstraints: vi.fn().mockResolvedValue(undefined),
  } as unknown as MediaStreamTrack & { applyConstraints: ReturnType<typeof vi.fn> }
}

describe('torch', () => {
  it('detects torch support from the track capabilities', () => {
    expect(supportsTorch(fakeTrack({ capabilities: { torch: true } }))).toBe(true)
    expect(supportsTorch(fakeTrack())).toBe(false)
  })

  it('reports the state the camera actually ends up in', async () => {
    // The camera ignored the request and the torch stayed off.
    const track = fakeTrack({ settings: { torch: false } })
    expect(await setTorch(track, true)).toBe(false)
    expect(track.applyConstraints).toHaveBeenCalledWith({ advanced: [{ torch: true }] })
  })

  it('falls back to the requested state when the browser does not report it', async () => {
    expect(await setTorch(fakeTrack(), true)).toBe(true)
  })
})

describe('upgradeToMaxResolution', () => {
  it('requests the largest size the camera supports', async () => {
    const track = fakeTrack({ capabilities: { width: { max: 4032 }, height: { max: 3024 } } })
    await upgradeToMaxResolution(track)
    expect(track.applyConstraints).toHaveBeenCalledWith({ width: { ideal: 4032 }, height: { ideal: 3024 } })
  })

  it('does nothing when capabilities are unknown', async () => {
    const track = fakeTrack()
    await upgradeToMaxResolution(track)
    expect(track.applyConstraints).not.toHaveBeenCalled()
  })
})
