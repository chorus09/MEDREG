import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import { App } from '../../src/app/App'

test('renders the MEDREG identity and Romanian foundation message', () => {
  render(<App />)

  const main = within(screen.getByRole('main'))

  expect(main.getByRole('heading', { level: 1, name: 'MEDREG' })).toBeVisible()
  expect(main.getByText('Medical Registry Workspace')).toBeVisible()
  expect(
    main.getByText(
      'Spațiu de lucru pentru personalul medical care gestionează registre în Excel.',
    ),
  ).toBeVisible()
  expect(
    main.getByText('Fundația tehnică a aplicației a fost inițializată.'),
  ).toBeVisible()
})
