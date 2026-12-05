import type { ComponentPropsWithRef } from 'react'

import './controls.css'

type BadgeProps = ComponentPropsWithRef<'span'> & {
  variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'information'
  children: string
}

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      {...props}
      className={['medreg-badge', className].filter(Boolean).join(' ')}
      data-variant={variant}
    />
  )
}
