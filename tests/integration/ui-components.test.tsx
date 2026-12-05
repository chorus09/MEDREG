import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BrandMark } from '../../src/components/shared/BrandMark'
import { Badge } from '../../src/components/ui/Badge'
import { Button } from '../../src/components/ui/Button'
import { Input } from '../../src/components/ui/Input'
import { Surface } from '../../src/components/ui/Surface'

describe('Button', () => {
  it('renders a named native button that does not submit by default', () => {
    const onSubmit = vi.fn((event: React.SubmitEvent<HTMLFormElement>) => {
      event.preventDefault()
    })
    const onClick = vi.fn()
    render(
      <form onSubmit={onSubmit}>
        <Button leadingIcon={<span>Decor</span>} onClick={onClick}>
          Aplică
        </Button>
        <Button type="submit">Trimite</Button>
      </form>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Aplică' }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(onSubmit).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Trimite' }))
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it.each(['primary', 'secondary', 'outline', 'ghost', 'destructive'] as const)(
    'renders an enabled %s variant without changing its accessible name',
    (variant) => {
      render(<Button variant={variant}>Exemplu</Button>)

      const button = screen.getByRole('button', { name: 'Exemplu' })
      expect(button).toBeEnabled()
      expect(button).toHaveAttribute('data-variant', variant)
    },
  )

  it('blocks clicks when disabled', () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Indisponibil
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Indisponibil' })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('blocks duplicate activation while loading and keeps its accessible name', () => {
    const onClick = vi.fn()
    const { rerender } = render(<Button onClick={onClick}>Aplică</Button>)
    fireEvent.click(screen.getByRole('button', { name: 'Aplică' }))
    rerender(
      <Button loading onClick={onClick}>
        Aplică
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Aplică' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})

describe('Input', () => {
  it('associates a generated ID with its visible label and description', () => {
    render(<Input label="Denumire" description="Scrie o denumire scurtă." />)

    const input = screen.getByRole('textbox', { name: 'Denumire' })
    expect(screen.getByLabelText('Denumire')).toBe(input)
    expect(input).toHaveAccessibleDescription('Scrie o denumire scurtă.')
  })

  it('exposes the error alongside its description and caller-supplied hint', () => {
    render(
      <>
        <p id="field-hint">Exemplu de test.</p>
        <Input
          id="registry-name"
          label="Denumire"
          aria-describedby="field-hint"
          description="Completează câmpul."
          error="Denumirea este obligatorie."
        />
      </>,
    )

    const input = screen.getByRole('textbox', { name: 'Denumire' })
    expect(input).toBeInvalid()
    expect(input).toHaveAccessibleDescription(
      'Exemplu de test. Completează câmpul. Denumirea este obligatorie.',
    )
  })
})

it('renders surface content without inserting a tab stop', () => {
  render(
    <Surface variant="elevated" role="region" aria-label="Exemplu">
      <p>Conținut</p>
    </Surface>,
  )

  const surface = screen.getByRole('region', { name: 'Exemplu' })
  expect(surface).toHaveTextContent('Conținut')
  expect(surface).not.toHaveAttribute('tabindex')
})

it('renders a visible status label for the badge', () => {
  render(<Badge variant="warning">Atenție</Badge>)

  expect(screen.getByText('Atenție')).toBeVisible()
})

it('renders MEDREG with a decorative symbol', () => {
  render(
    <h1>
      <BrandMark />
    </h1>,
  )

  expect(
    screen.getByRole('heading', { name: 'MEDREG', level: 1 }),
  ).toBeVisible()
})
