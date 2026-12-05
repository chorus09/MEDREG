import { useEffect, useId, useRef } from 'react'

import { BrandMark } from '../../components/shared/BrandMark'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Surface } from '../../components/ui/Surface'
import { useWorkspaceTable } from '../../features/workspace/use-workspace-table'
import {
  getActiveWorksheet,
  useWorkspaceStore,
} from '../../features/workspace/workspace-store'
import type { WorkspaceSession } from '../../features/workspace/workspace-store'
import { WorkspaceTable } from './WorkspaceTable'

import './workspace-page.css'

const countFormat = new Intl.NumberFormat('ro-RO')

type WorkspacePageProps = {
  session: WorkspaceSession
  onReturnHome: () => void
  onCloseFile: () => void
}

export function WorkspacePage({
  session,
  onReturnHome,
  onCloseFile,
}: WorkspacePageProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const worksheetId = useId()
  const tableHeadingId = useId()
  const selectWorksheet = useWorkspaceStore((state) => state.selectWorksheet)
  const worksheet = getActiveWorksheet(session)
  const table = useWorkspaceTable(session)
  const { source, worksheets } = session.workbook

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const stats = [
    { label: 'Înregistrări', value: worksheet?.records.length ?? 0 },
    { label: 'Coloane', value: worksheet?.columns.length ?? 0 },
    { label: 'Foi de calcul', value: worksheets.length },
  ]

  return (
    <div className="medreg-workspace">
      <header className="medreg-workspace-header">
        <BrandMark />
        <div className="medreg-workspace-actions">
          <Button variant="ghost" onClick={onReturnHome}>
            Pagina principală
          </Button>
          <Button variant="outline" onClick={onCloseFile}>
            Închide fișierul
          </Button>
        </div>
      </header>

      <main className="medreg-workspace-main">
        <div className="medreg-workspace-title">
          <div>
            <h1 ref={headingRef} tabIndex={-1}>
              Spațiu de lucru
            </h1>
            <p className="medreg-workspace-filename">{source.name}</p>
          </div>
          <Badge variant="success">Sesiune locală</Badge>
        </div>

        <dl className="medreg-workspace-summary">
          {stats.map(({ label, value }) => (
            <Surface
              key={label}
              variant="glass"
              className="medreg-workspace-stat"
            >
              <dt>{label}</dt>
              <dd>{countFormat.format(value)}</dd>
            </Surface>
          ))}
        </dl>

        <Surface variant="glass" className="medreg-workspace-panel">
          <section aria-labelledby={tableHeadingId}>
            <div className="medreg-workspace-toolbar">
              <h2 id={tableHeadingId}>Înregistrări</h2>
              {worksheet && (
                <div className="medreg-workspace-field">
                  <label htmlFor={worksheetId}>Foaie de calcul</label>
                  <select
                    id={worksheetId}
                    value={worksheet.id}
                    onChange={(event) =>
                      selectWorksheet(event.currentTarget.value)
                    }
                  >
                    {worksheets.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.source.visibility !== 'visible' &&
                          ' (ascunsă în Excel)'}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {worksheet ? (
              <WorkspaceTable
                key={worksheet.id}
                table={table}
                worksheet={worksheet}
              />
            ) : (
              <p className="medreg-workspace-empty">
                Registrul nu conține foi de calcul.
              </p>
            )}
          </section>
        </Surface>
      </main>
    </div>
  )
}
