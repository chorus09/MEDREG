import { useEffect, useState } from 'react'

import type { ConfirmedImport } from '../domain/models/workbook'
import { useWorkspaceStore } from '../features/workspace/workspace-store'
import { HomePage } from '../pages/Home/HomePage'
import { WorkspacePage } from '../pages/Workspace/WorkspacePage'

export function App() {
  const [screen, setScreen] = useState<'initial' | 'home' | 'workspace'>(
    'initial',
  )
  const session = useWorkspaceStore((state) => state.session)
  const openWorkspace = useWorkspaceStore((state) => state.openWorkspace)
  const closeWorkspace = useWorkspaceStore((state) => state.closeWorkspace)

  const dirty = session?.dirty ?? false
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function openImportedWorkbook(data: ConfirmedImport) {
    if (
      dirty &&
      !window.confirm('Înlocuiești registrul cu modificări neexportate?')
    )
      return
    openWorkspace(data)
    setScreen('workspace')
  }

  function closeWorkbook() {
    if (
      dirty &&
      !window.confirm('Închizi registrul cu modificări neexportate?')
    )
      return
    closeWorkspace()
    setScreen('home')
  }

  if (screen === 'workspace' && session) {
    return (
      <WorkspacePage
        session={session}
        onReturnHome={() => setScreen('home')}
        onCloseFile={closeWorkbook}
      />
    )
  }

  return (
    <HomePage
      focusOnEntry={screen === 'home'}
      onImportConfirmed={openImportedWorkbook}
      onResumeWorkspace={session ? () => setScreen('workspace') : undefined}
    />
  )
}
