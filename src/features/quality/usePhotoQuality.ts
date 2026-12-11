import { useEffect, useState } from 'react'
import type { Photo } from '../../types'
import { analyzePhoto } from './analyzePhoto'
import { assessQuality, type QualityReport } from './assessQuality'

/** Analyzes a photo in the background. Returns null while the analysis runs. */
export function usePhotoQuality(photo: Photo | null): QualityReport | null {
  const [result, setResult] = useState<{ photo: Photo; report: QualityReport } | null>(null)

  useEffect(() => {
    if (!photo) return
    let active = true

    analyzePhoto(photo)
      // If pixel analysis fails, still report what we know (resolution and size).
      .catch(() => ({ width: photo.width, height: photo.height, sizeBytes: photo.sizeBytes }))
      .then((metrics) => {
        if (active) setResult({ photo, report: assessQuality(metrics) })
      })

    return () => {
      active = false
    }
  }, [photo])

  // Never return a report that belongs to a previous photo.
  return result?.photo === photo ? result.report : null
}
