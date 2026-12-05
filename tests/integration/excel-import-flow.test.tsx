import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { utils, write } from 'xlsx'

import { App } from '../../src/app/App'
import type { ImportResult } from '../../src/domain/models/workbook'
import { importWorkbook } from '../../src/infrastructure/excel/import-workbook'
import { readExcelFile } from '../../src/infrastructure/excel/read-excel-file'

vi.mock('../../src/infrastructure/excel/read-excel-file')

it('cancels a pending import and ignores a stale workbook from that file', async () => {
  const book = utils.book_new()
  utils.book_append_sheet(book, utils.aoa_to_sheet([['Cod'], ['001']]), 'Test')
  const bytes = new Uint8Array(write(book, { bookType: 'xlsx', type: 'array' }))
    .buffer
  const source = { name: 'Sintetic.xlsx', size: bytes.byteLength }
  const result = await importWorkbook(bytes, source)
  expect(result.ok).toBe(true)
  let complete: (value: ImportResult) => void = () => {
    throw new Error('Read promise was not initialized')
  }
  const pending = new Promise<ImportResult>((resolve) => {
    complete = resolve
  })
  const read = vi.mocked(readExcelFile).mockReturnValueOnce(pending)

  render(<App />)
  const file = new File([bytes], source.name)
  fireEvent.change(screen.getByLabelText('Fișier Excel'), {
    target: { files: [file] },
  })
  expect(screen.getByText('Se citește registrul Excel…')).toBeVisible()
  const signal = read.mock.calls[0]?.[1]
  expect(signal?.aborted).toBe(false)

  fireEvent.click(screen.getByRole('button', { name: 'Anulează importul' }))
  expect(signal?.aborted).toBe(true)
  expect(
    screen.getByRole('heading', { name: 'Deschide registrul Excel' }),
  ).toBeVisible()
  expect(screen.queryByText(source.name)).not.toBeInTheDocument()

  await act(async () => complete(result))
  expect(
    screen.queryByRole('heading', { name: 'Previzualizare import' }),
  ).not.toBeInTheDocument()
})
