import './brand-mark.css'

type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      className={['medreg-brand-mark', className].filter(Boolean).join(' ')}
    >
      <span className="medreg-brand-symbol" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" focusable="false">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </span>
      MEDREG
    </span>
  )
}
