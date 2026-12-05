import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { utils, write } from 'xlsx'

import { App } from '../../src/app/App'
import { useWorkspaceStore } from '../../src/features/workspace/workspace-store'
import { importWorkbook } from '../../src/infrastructure/excel/import-workbook'
import { readExcelFile } from '../../src/infrastructure/excel/read-excel-file'

vi.mock('../../src/infrastructure/excel/read-excel-file')

beforeEach(() => {
  useWorkspaceStore.getState().closeWorkspace()
})

async function openWorkbook(recordCount: number) {
  const workbook = utils.book_new()
  const rows = Array.from({ length: recordCount }, (_, index) => [
    String(index + 1).padStart(5, '0'),
    index === 0 ? undefined : `Articol ${index + 1}`,
    0.0000001,
    false,
    '2026-11-03',
  ])

  utils.book_append_sheet(
    workbook,
    utils.aoa_to_sheet([
      ['Inventar demonstrativ'],
      [],
      ['Cod', 'Articol', 'Cantitate', 'Disponibil', 'Dată'],
      ...rows,
    ]),
    'Inventar',
  )
  utils.book_append_sheet(
    workbook,
    utils.aoa_to_sheet([['Zonă'], ['Depozit sintetic']]),
    'Locații',
  )
  utils.book_append_sheet(workbook, utils.aoa_to_sheet([]), 'Foaie goală')

  const bytes = new Uint8Array(
    write(workbook, { bookType: 'xlsx', type: 'array' }),
  ).buffer
  const source = { name: 'Inventar sintetic.xlsx', size: bytes.byteLength }
  const result = await importWorkbook(bytes, source)
  if (!result.ok) throw new Error(result.error.message)

  vi.mocked(readExcelFile).mockResolvedValueOnce(result)
  render(<App />)
  fireEvent.change(screen.getByLabelText('Fișier Excel'), {
    target: { files: [new File([bytes], source.name)] },
  })
  fireEvent.click(
    await screen.findByRole('button', { name: 'Confirmă importul' }),
  )
  expect(screen.getByRole('heading', { name: 'Spațiu de lucru' })).toBeVisible()
  return result.workbook
}

it('keeps source records intact while browsing pages and sheets', async () => {
  const workbook = await openWorkbook(63)
  const original = JSON.stringify(workbook)
  const firstSheet = workbook.worksheets[0]
  expect(firstSheet?.records[0]?.sourceRow).toBe(4)
  expect(useWorkspaceStore.getState().session?.workbook).toBe(workbook)

  const table = () => within(screen.getByRole('table'))
  const firstRow = () => {
    const row = table().getAllByRole('row')[1]
    if (!row) throw new Error('Expected the first data row')
    return within(row)
  }
  expect(table().getAllByRole('columnheader')).toHaveLength(6)
  expect(table().getAllByRole('row')).toHaveLength(26)
  expect(firstRow().getByRole('rowheader')).toHaveTextContent(/^1$/)
  expect(firstRow().getByText('00001')).toBeVisible()
  expect(firstRow().getByRole('cell', { name: 'Celulă goală' })).toBeVisible()
  expect(firstRow().getByText('0,0000001')).toBeVisible()
  expect(firstRow().getByText('Nu')).toBeVisible()
  expect(firstRow().getByText('03.11.2026')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Anterioară' })).toBeDisabled()

  fireEvent.click(screen.getByRole('button', { name: 'Următoare' }))
  expect(firstRow().getByRole('rowheader')).toHaveTextContent(/^26$/)
  expect(firstRow().getByText('00026')).toBeVisible()
  const pageSize = screen.getByLabelText('Rânduri pe pagină')
  fireEvent.change(pageSize, { target: { value: '50' } })
  expect(table().getAllByRole('row')).toHaveLength(51)
  fireEvent.change(pageSize, { target: { value: '100' } })
  expect(table().getAllByRole('row')).toHaveLength(64)
  expect(screen.getByRole('button', { name: 'Următoare' })).toBeDisabled()

  const selector = screen.getByLabelText('Foaie de calcul')
  fireEvent.change(selector, {
    target: {
      value: screen
        .getByRole('option', { name: 'Locații' })
        .getAttribute('value'),
    },
  })
  expect(table().getAllByRole('columnheader')).toHaveLength(2)
  expect(firstRow().getByRole('rowheader')).toHaveTextContent(/^1$/)
  expect(firstRow().getByText('Depozit sintetic')).toBeVisible()
  fireEvent.change(selector, {
    target: {
      value: screen
        .getByRole('option', { name: 'Foaie goală' })
        .getAttribute('value'),
    },
  })
  expect(screen.getByText('Această foaie este goală.')).toBeVisible()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(JSON.stringify(workbook)).toBe(original)
})

it('paginates a large registry and clears the session only on close', async () => {
  const workbook = await openWorkbook(2_100)
  expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(26)
  fireEvent.click(screen.getByRole('button', { name: 'Următoare' }))
  expect(screen.getByText('Pagina 2 din 84')).toBeVisible()

  fireEvent.click(screen.getByRole('button', { name: 'Pagina principală' }))
  expect(
    screen.getByRole('heading', { name: 'Deschide registrul Excel' }),
  ).toBeVisible()
  expect(useWorkspaceStore.getState().session?.workbook).toBe(workbook)
  fireEvent.click(
    screen.getByRole('button', { name: 'Revino la registrul deschis' }),
  )
  expect(screen.getByText('Pagina 2 din 84')).toBeVisible()

  fireEvent.click(screen.getByRole('button', { name: 'Închide fișierul' }))
  expect(useWorkspaceStore.getState().session).toBeNull()
  expect(
    screen.getByRole('heading', { name: 'Deschide registrul Excel' }),
  ).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Revino la registrul deschis' }),
  ).not.toBeInTheDocument()
  expect(screen.queryByText(workbook.source.name)).not.toBeInTheDocument()
})

it('fills the permanent editor on row selection and commits a field on blur', async () => {
  const original = await openWorkbook(3)
  const table = within(screen.getByRole('table'))
  fireEvent.click(table.getByText('00002'))
  expect(screen.getByLabelText('Cod')).toHaveValue('00002')
  expect(screen.getByLabelText('Articol')).toHaveValue('Articol 2')
  const field = screen.getByLabelText('Articol')
  fireEvent.change(field, { target: { value: 'Exemplu modificat' } })
  fireEvent.blur(field)
  expect(table.getByText('Exemplu modificat')).toBeVisible()
  expect(original.worksheets[0]?.records[1]?.values['s1:c2']).toBe('Articol 2')
  fireEvent.click(screen.getByRole('button', { name: 'Anulează modificarea' }))
  expect(table.getByText('Articol 2')).toBeVisible()
  expect(screen.getByLabelText('Articol')).toHaveValue('Articol 2')
})
