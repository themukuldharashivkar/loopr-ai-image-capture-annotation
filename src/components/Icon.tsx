/** Small stroke icons drawn inline, so the app needs no icon library. */
const PATHS = {
  torch: 'M8 2h8l-1 6h-6zM9 8h6v3l-1.5 2v9h-3v-9L9 11z',
  torchOff: 'M8 2h8l-1 6h-6zM9 8h6v3l-1.5 2v9h-3v-9L9 11zM3 3l18 18',
  switchCamera: 'M4 7h3l2-3h6l2 3h3v12H4zM9 13a3 3 0 0 1 5.2-2M15 13a3 3 0 0 1-5.2 2M14 9v2h-2M10 17v-2h2',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  back: 'M15 18l-6-6 6-6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  retake: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4',
  check: 'M5 12l5 5 9-10',
} as const

export type IconName = keyof typeof PATHS

interface IconProps {
  name: IconName
  size?: number
}

export function Icon({ name, size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
