import { useEffect, useRef, useState } from 'react'
import type { DragEvent } from 'react'

import { BrandMark } from '../../components/shared/BrandMark'
import { ExcelFilePicker } from '../../components/shared/ExcelFilePicker'
import { Button } from '../../components/ui/Button'
import { Surface } from '../../components/ui/Surface'
import { ImportPreview } from '../../features/excel-import/ImportPreview'
import { useExcelImport } from '../../features/excel-import/use-excel-import'

import './home-page.css'

function preventFileNavigation(event: DragEvent<HTMLDivElement>) {
  const { files, types } = event.dataTransfer
  if (types?.includes('Files') || files?.length) {
    event.preventDefault()
  }
}

export function HomePage() {
  const { state, selectFile, selectWorksheet, configure, confirm } =
    useExcelImport()
  const [pickerSession, setPickerSession] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (
      state.status === 'preview' ||
      state.status === 'confirmed' ||
      restoreFocus.current
    ) {
      heading.current?.focus()
      restoreFocus.current = false
    }
  }, [state.status, pickerSession])

  function resetImport() {
    restoreFocus.current = true
    selectFile(null)
    setPickerSession((current) => current + 1)
  }

  const worksheet =
    state.status === 'preview'
      ? state.workbook.worksheets.find((item) => item.id === state.worksheetId)
      : undefined

  return (
    <div
      className="medreg-home"
      onDragOver={preventFileNavigation}
      onDrop={preventFileNavigation}
    >
      <header className="medreg-home-header">
        <BrandMark />
      </header>

      <main className="medreg-home-main">
        {state.status === 'preview' && worksheet ? (
          <ImportPreview
            workbook={state.workbook}
            worksheet={worksheet}
            issue={state.issue}
            headingRef={heading}
            onWorksheetChange={selectWorksheet}
            onHeaderChange={(headerRow) => configure({ headerRow })}
            onTypeChange={(columnId, type) =>
              configure({ columnTypes: { [columnId]: type } })
            }
            onCancel={resetImport}
            onConfirm={confirm}
          />
        ) : state.status === 'confirmed' ? (
          <Surface variant="glass" className="medreg-home-panel">
            <h1 ref={heading} tabIndex={-1}>
              Import confirmat
            </h1>
            <p className="medreg-home-confirmation">
              Registrul <strong>{state.data.workbook.source.name}</strong> este
              disponibil în memoria acestei pagini.
            </p>
            <div className="medreg-home-import-actions">
              <Button variant="outline" onClick={resetImport}>
                Deschide alt fișier
              </Button>
            </div>
          </Surface>
        ) : (
          <Surface variant="glass" className="medreg-home-panel">
            <h1 ref={heading} tabIndex={-1}>
              Deschide registrul Excel
            </h1>
            <ExcelFilePicker key={pickerSession} onFileChange={selectFile} />

            {state.status === 'loading' && (
              <div className="medreg-home-import-state">
                <p role="status">Se citește registrul Excel…</p>
                <Button variant="outline" onClick={resetImport}>
                  Anulează importul
                </Button>
              </div>
            )}
            {state.status === 'error' && (
              <p className="medreg-home-import-error" role="alert">
                {state.message}
              </p>
            )}

            <p className="medreg-home-privacy">
              <svg
                aria-hidden="true"
                focusable="false"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="5" y="10" width="14" height="10" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>
              <span>Fișierele rămân pe dispozitivul tău.</span>
            </p>
          </Surface>
        )}
      </main>
    </div>
  )
}
