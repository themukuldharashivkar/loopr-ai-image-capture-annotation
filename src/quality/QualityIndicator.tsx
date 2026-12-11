import type { QualityLevel, QualityReport } from './assessQuality'

const SUMMARY: Record<QualityLevel, string> = {
  good: 'Great shot',
  fair: 'Usable, but could be better',
  poor: 'Consider retaking',
}

interface QualityIndicatorProps {
  report: QualityReport | null
  /** "compact" shows a single pill, for toolbars. */
  variant?: 'full' | 'compact'
}

export function QualityIndicator({ report, variant = 'full' }: QualityIndicatorProps) {
  if (!report) {
    return (
      <div className={`quality quality--${variant}`} aria-live="polite">
        Checking quality…
      </div>
    )
  }

  if (variant === 'compact') {
    const resolution = report.checks.find((check) => check.id === 'resolution')
    const fileSize = report.checks.find((check) => check.id === 'fileSize')
    return (
      <div className={`quality quality--compact quality--${report.level}`} title={SUMMARY[report.level]}>
        <span className="quality__dot" />
        {resolution?.value} · {fileSize?.value}
      </div>
    )
  }

  return (
    <section className={`quality quality--full quality--${report.level}`} aria-live="polite">
      <header className="quality__header">
        <span className="quality__dot" />
        <h2>{SUMMARY[report.level]}</h2>
      </header>
      <ul className="quality__checks">
        {report.checks.map((check) => (
          <li key={check.id} className={`quality-check quality-check--${check.level}`}>
            <span className="quality-check__label">{check.label}</span>
            <span className="quality-check__value">{check.value}</span>
            <span className="quality-check__level">{check.level}</span>
            <p className="quality-check__message">{check.message}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
