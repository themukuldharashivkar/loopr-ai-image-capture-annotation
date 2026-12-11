import { useEffect, useState } from 'react'

/** Loads an image element for drawing on a canvas. Returns null until it's ready. */
export function useLoadedImage(url: string): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{ url: string; image: HTMLImageElement } | null>(null)

  useEffect(() => {
    const image = new window.Image()
    let active = true
    image.onload = () => {
      if (active) setLoaded({ url, image })
    }
    image.src = url
    return () => {
      active = false
    }
  }, [url])

  return loaded?.url === url ? loaded.image : null
}
