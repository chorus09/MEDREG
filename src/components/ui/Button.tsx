import type { ComponentPropsWithRef, ReactNode } from 'react'

import './controls.css'

type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'
  size?: 'sm' | 'default' | 'lg'
  loading?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'default',
  loading = false,
  type = 'button',
  disabled,
  leadingIcon,
  trailingIcon,
  className,
  children,
  'aria-busy': ariaBusy,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || ariaBusy}
      className={['medreg-button', className].filter(Boolean).join(' ')}
      data-variant={variant}
      data-size={size}
    >
      {loading ? (
        <span className="medreg-button-spinner" aria-hidden="true" />
      ) : (
        leadingIcon && (
          <span className="medreg-button-icon" aria-hidden="true">
            {leadingIcon}
          </span>
        )
      )}
      <span>{children}</span>
      {trailingIcon && (
        <span className="medreg-button-icon" aria-hidden="true">
          {trailingIcon}
        </span>
      )}
    </button>
  )
}
