import { useState } from 'react'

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

  function openImportedWorkbook(data: ConfirmedImport) {
    openWorkspace(data)
    setScreen('workspace')
  }

  function closeWorkbook() {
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
