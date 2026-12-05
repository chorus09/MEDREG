import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import { ExcelFilePicker } from '../../src/components/shared/ExcelFilePicker'

function choose(...files: File[]) {
  fireEvent.change(screen.getByLabelText('Fișier Excel'), { target: { files } })
}

test('accepts a local workbook and reports its exact File object and readable size', () => {
  const onFileChange = vi.fn()
  const file = new File([new Uint8Array(1_500)], 'Registru.XLSX')
  render(<ExcelFilePicker onFileChange={onFileChange} />)

  const input = screen.getByLabelText('Fișier Excel')
  expect(input).toHaveAttribute('accept', '.xlsx')
  const openChooser = vi.spyOn(input, 'click')
  fireEvent.click(screen.getByRole('button', { name: 'Alege fișierul Excel' }))
  expect(openChooser).toHaveBeenCalledOnce()

  choose(file)
  const selection = within(screen.getByRole('status'))
  expect(selection.getByText(file.name)).toBeVisible()
  expect(selection.getByText('1,5 KB')).toBeVisible()
  expect(onFileChange).toHaveBeenCalledExactlyOnceWith(file)
  expect(onFileChange.mock.calls[0]?.[0]).toBe(file)
})

test.each([
  ['registru.xls', 'sintetic', 'Alege un fișier cu extensia .xlsx.'],
  ['registru.xlsx', '', 'Fișierul este gol. Alege un alt fișier.'],
])(
  'rejects invalid selection %s with a Romanian error',
  (name, data, error) => {
    const onFileChange = vi.fn()
    render(<ExcelFilePicker onFileChange={onFileChange} />)

    choose(new File([data], name))

    expect(screen.getByRole('alert')).toHaveTextContent(error)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(onFileChange).not.toHaveBeenCalled()
  },
)

test('accepts the configured size boundary and rejects a larger replacement', () => {
  const onFileChange = vi.fn()
  const accepted = new File(['1234'], 'la-limita.xlsx')
  render(<ExcelFilePicker maxBytes={4} onFileChange={onFileChange} />)

  choose(accepted)
  choose(new File(['12345'], 'prea-mare.xlsx'))

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Fișierul depășește limita de 4 B.',
  )
  expect(screen.getByRole('status')).toHaveTextContent(accepted.name)
  expect(onFileChange).toHaveBeenCalledExactlyOnceWith(accepted)
})

test('replaces and removes the selected file, returning focus to the chooser', () => {
  const onFileChange = vi.fn()
  const first = new File(['primul'], 'primul.xlsx')
  const second = new File(['al-doilea'], 'al-doilea.xlsx')
  render(<ExcelFilePicker onFileChange={onFileChange} />)

  choose(first)
  expect(
    screen.getByRole('button', { name: 'Înlocuiește fișierul' }),
  ).toBeEnabled()
  choose(second)
  expect(screen.getByRole('status')).toHaveTextContent(second.name)
  expect(screen.queryByText(first.name)).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Elimină fișierul' }))

  expect(screen.getByRole('status')).toBeEmptyDOMElement()
  expect(
    screen.getByRole('button', { name: 'Alege fișierul Excel' }),
  ).toHaveFocus()
  expect(onFileChange.mock.calls).toEqual([[first], [second], [null]])
})

test('applies the same acceptance policy to drops and rejects multiple files', () => {
  const onFileChange = vi.fn()
  const first = new File(['primul'], 'primul.xlsx')
  const second = new File(['al-doilea'], 'al-doilea.xlsx')
  render(<ExcelFilePicker onFileChange={onFileChange} />)
  const zone = screen.getByText('Trage aici fișierul Excel.')

  fireEvent.drop(zone, { dataTransfer: { files: [first] } })
  fireEvent.drop(zone, { dataTransfer: { files: [first, second] } })

  expect(screen.getByRole('status')).toHaveTextContent(first.name)
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Alege un singur fișier Excel.',
  )
  expect(onFileChange).toHaveBeenCalledExactlyOnceWith(first)
})
