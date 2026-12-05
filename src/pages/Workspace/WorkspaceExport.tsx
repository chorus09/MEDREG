import { useState } from 'react'

import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import type { TableRecord, Workbook } from '../../domain/models/workbook'
import { useWorkspaceStore } from '../../features/workspace/workspace-store'
import type { WorkspaceSession } from '../../features/workspace/workspace-store'

type ExportProps = {
  session: WorkspaceSession
  records: readonly TableRecord[]
}

export function WorkspaceExport({ session, records }: ExportProps) {
  const [name, setName] = useState(
    session.workbook.source.name.replace(/\.xlsx$/i, '') + '-MEDREG',
  )
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [downloaded, setDownloaded] = useState<Workbook | null>(null)
  const markExported = useWorkspaceStore((state) => state.markExported)

  async function run(filtered: boolean) {
    setError('')
    setMessage('')
    if (!window.confirm(
      'Exportul creează un fișier tabelar nou. Formulele devin valori memorate; graficele, stilurile complexe și regulile Excel nu sunt reproduse. Foile editate pot avea poziții noi. Continuăm?',
    )) return
    try {
      const { buildExport, downloadExport } = await import('../../infrastructure/excel/export-workbook')
      const bytes = buildExport(
        session.workbook,
        session.originalWorkbook,
        filtered ? { worksheetId: session.activeWorksheetId, records } : undefined,
      )
      downloadExport(bytes, filtered ? name.replace(/\.xlsx$/i, '') + '-filtrat' : name)
      if (!filtered) setDownloaded(session.workbook)
      setMessage('Descărcarea a fost inițiată. Verifică fișierul înainte de a închide registrul.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Exportul a eșuat.')
    }
  }

  return (
    <div className="medreg-workspace-editor">
      <Input label="Denumirea fișierului exportat" value={name}
        onChange={(event) => setName(event.currentTarget.value)} />
      <div className="medreg-workspace-actions">
        <Button onClick={() => { void run(false) }}>Exportă registrul Excel</Button>
        <Button variant="outline" disabled={!records.length}
          onClick={() => { void run(true) }}>Exportă rezultatele ({records.length})</Button>
        {session.dirty && downloaded === session.workbook && (
          <Button variant="outline" onClick={() => {
            if (window.confirm('Confirmi că ai verificat și salvat registrul complet în Excel?'))
              markExported(session.workbook)
          }}>Confirmă salvarea registrului complet</Button>
        )}
      </div>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
