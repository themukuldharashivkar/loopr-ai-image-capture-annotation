import type { QualityLevel, QualityReport } from './assessQuality'
import styles from './QualityIndicator.module.css'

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
      <div className={`${styles[variant]} ${styles.pending}`} aria-live="polite">
        Checking quality…
      </div>
    )
  }

  if (variant === 'compact') {
    const resolution = report.checks.find((check) => check.id === 'resolution')
    const fileSize = report.checks.find((check) => check.id === 'fileSize')
    return (
      <div className={styles.compact} data-level={report.level} title={SUMMARY[report.level]}>
        <span className={styles.dot} />
        {resolution?.value} · {fileSize?.value}
      </div>
    )
  }

  return (
    <section className={styles.full} data-level={report.level} aria-live="polite">
      <header className={styles.header}>
        <span className={styles.dot} />
        <h2>{SUMMARY[report.level]}</h2>
      </header>
      <ul className={styles.checks}>
        {report.checks.map((check) => (
          <li key={check.id} className={styles.check} data-level={check.level}>
            <span className={styles.checkLabel}>{check.label}</span>
            <span className={styles.checkValue}>{check.value}</span>
            <span className={styles.checkLevel}>{check.level}</span>
            <p className={styles.checkMessage}>{check.message}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
