import { useRef, useState, type ChangeEvent } from 'react'
import { createPhoto } from './capturePhoto'
import type { Photo } from '../../types'
import { Icon } from '../../components/Icon'
import styles from './PhotoUploadButton.module.css'

interface PhotoUploadButtonProps {
  onPhoto: (photo: Photo) => void
  className?: string
  label?: string
}

/** Lets the user pick an image file — the fallback when no camera is available. */
export function PhotoUploadButton({ onPhoto, className = 'btn', label = 'Upload photo' }: PhotoUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // allow picking the same file again
    if (!file) return

    try {
      setError(null)
      onPhoto(await createPhoto(file, 'upload'))
    } catch {
      setError("That file couldn't be opened as an image.")
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={() => inputRef.current?.click()}>
        <Icon name="upload" />
        <span>{label}</span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={handleChange} />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </>
  )
}
