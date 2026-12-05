import type { ComponentPropsWithRef } from 'react'

type SurfaceProps = ComponentPropsWithRef<'div'> & {
  variant?: 'glass' | 'solid' | 'elevated'
}

export function Surface({
  variant = 'solid',
  className,
  ...props
}: SurfaceProps) {
  return (
    <div
      {...props}
      className={['surface-' + variant, className].filter(Boolean).join(' ')}
    />
  )
}
