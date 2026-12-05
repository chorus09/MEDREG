import { useEffect, useRef, useState } from 'react'

import { configureWorksheet } from '../../domain/models/workbook'
import type {
  ColumnType,
  ConfirmedImport,
  Workbook,
} from '../../domain/models/workbook'
import { readExcelFile } from '../../infrastructure/excel/read-excel-file'

type WorksheetConfiguration = {
  headerRow?: number | null
  columnTypes?: Readonly<Record<string, ColumnType>>
}

type ImportState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'preview'
      workbook: Workbook
      worksheetId: string
      issue: string
    }
  | { status: 'confirmed'; data: ConfirmedImport }

const readError = 'Registrul nu a putut fi citit. Alege un alt fișier Excel.'

export function useExcelImport() {
  const [state, setState] = useState<ImportState>({ status: 'idle' })
  const operation = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => operation.current?.abort()
  }, [])

  function selectFile(file: File | null) {
    operation.current?.abort()
    operation.current = null

    if (file === null) {
      setState({ status: 'idle' })
      return
    }

    const controller = new AbortController()
    operation.current = controller
    setState({ status: 'loading' })

    void (async () => {
      try {
        const result = await readExcelFile(file, controller.signal)
        if (controller.signal.aborted || operation.current !== controller)
          return

        if (!result.ok) {
          setState({ status: 'error', message: result.error.message })
          return
        }

        const worksheets = result.workbook.worksheets
        const worksheet =
          worksheets.find(
            (candidate) =>
              candidate.source.visibility === 'visible' &&
              candidate.columns.length > 0,
          ) ??
          worksheets.find((candidate) => candidate.columns.length > 0) ??
          worksheets[0]

        if (worksheet) {
          setState({
            status: 'preview',
            workbook: result.workbook,
            worksheetId: worksheet.id,
            issue: '',
          })
        } else {
          setState({ status: 'error', message: 'Registrul nu conține foi.' })
        }
      } catch {
        if (!controller.signal.aborted && operation.current === controller) {
          setState({ status: 'error', message: readError })
        }
      } finally {
        if (operation.current === controller) operation.current = null
      }
    })()
  }

  function selectWorksheet(worksheetId: string) {
    setState((current) => {
      if (
        current.status !== 'preview' ||
        !current.workbook.worksheets.some((item) => item.id === worksheetId)
      ) {
        return current
      }
      return { ...current, worksheetId, issue: '' }
    })
  }

  function configure(configuration: WorksheetConfiguration) {
    setState((current) => {
      if (current.status !== 'preview') return current

      const result = configureWorksheet(
        current.workbook,
        current.worksheetId,
        configuration,
      )

      return result.ok
        ? { ...current, workbook: result.workbook, issue: '' }
        : { ...current, issue: result.error.message }
    })
  }

  function confirm() {
    setState((current) => {
      if (current.status !== 'preview' || current.issue) return current

      const worksheet = current.workbook.worksheets.find(
        (candidate) => candidate.id === current.worksheetId,
      )
      if (!worksheet?.columns.length) return current

      return {
        status: 'confirmed',
        data: { workbook: current.workbook, worksheetId: current.worksheetId },
      }
    })
  }

  return { state, selectFile, selectWorksheet, configure, confirm }
}
