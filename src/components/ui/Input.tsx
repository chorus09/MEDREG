import { useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import './controls.css'

type InputProps = ComponentPropsWithRef<'input'> & {
  label: ReactNode
  description?: ReactNode
  error?: ReactNode
}

export function Input({
  label,
  description,
  error,
  id,
  type = 'text',
  className,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const descriptionId = description ? inputId + '-description' : undefined
  const errorId = error ? inputId + '-error' : undefined
  const descriptions = [describedBy, descriptionId, errorId]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="medreg-field">
      <label htmlFor={inputId} className="medreg-input-label">
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        type={type}
        aria-describedby={descriptions || undefined}
        aria-invalid={errorId ? true : ariaInvalid}
        className={['medreg-input', className].filter(Boolean).join(' ')}
      />
      {descriptionId && (
        <p id={descriptionId} className="medreg-input-description">
          {description}
        </p>
      )}
      {errorId && (
        <p id={errorId} className="medreg-input-error">
          {error}
        </p>
      )}
    </div>
  )
}
