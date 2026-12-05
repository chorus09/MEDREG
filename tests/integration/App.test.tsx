import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import { App } from '../../src/app/App'

test('renders the Romanian Home page and keeps file drops within the page', () => {
  render(<App />)

  const header = screen.getByRole('banner')
  const main = within(screen.getByRole('main'))

  expect(within(header).getByText('MEDREG')).toBeVisible()
  expect(
    main.getByRole('heading', { name: 'Deschide registrul Excel' }),
  ).toBeVisible()
  expect(main.getByText('Fișierele rămân pe dispozitivul tău.')).toBeVisible()
  expect(
    main.getByRole('button', { name: 'Alege fișierul Excel' }),
  ).toBeEnabled()

  const file = new File(['exemplu'], 'registru.xlsx')
  expect(
    fireEvent.drop(header, {
      dataTransfer: { types: ['Files'], files: [file] },
    }),
  ).toBe(false)
  expect(main.queryByText(file.name)).not.toBeInTheDocument()
})
