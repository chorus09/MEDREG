import { create } from 'zustand'

import type {
  ConfirmedImport,
  Workbook,
  Worksheet,
} from '../../domain/models/workbook'

export const workspacePageSizes = [25, 50, 100] as const

export interface WorkspacePagination {
  pageIndex: number
  pageSize: number
}

export interface WorkspaceSession {
  workbook: Workbook
  originalWorkbook: Workbook
  exportedWorkbook: Workbook
  undoStack: readonly Workbook[]
  redoStack: readonly Workbook[]
  dirty: boolean
  activeWorksheetId: string
  pagination: WorkspacePagination
}

type PaginationUpdate =
  WorkspacePagination | ((current: WorkspacePagination) => WorkspacePagination)

interface WorkspaceState {
  session: WorkspaceSession | null
  openWorkspace: (data: ConfirmedImport) => void
  closeWorkspace: () => void
  undo: () => void
  redo: () => void
  markExported: (workbook: Workbook) => void
  selectWorksheet: (id: string) => void
  setPagination: (update: PaginationUpdate) => void
  applyWorksheetEdit: (operation: (sheet: Worksheet) => Worksheet, keepPage?: boolean) => void
}

export function getActiveWorksheet(
  session: WorkspaceSession,
): Worksheet | undefined {
  return session.workbook.worksheets.find(
    (worksheet) => worksheet.id === session.activeWorksheetId,
  )
}

export const useWorkspaceStore = create<WorkspaceState>()((set) => ({
  session: null,
  openWorkspace: ({ workbook, worksheetId }) => {
    if (!workbook.worksheets.some((worksheet) => worksheet.id === worksheetId))
      return

    set({
      session: {
        workbook,
        originalWorkbook: workbook,
        exportedWorkbook: workbook,
        undoStack: [],
        redoStack: [],
        dirty: false,
        activeWorksheetId: worksheetId,
        pagination: { pageIndex: 0, pageSize: workspacePageSizes[0] },
      },
    })
  },
  closeWorkspace: () => set({ session: null }),
  undo: () =>
    set((state) => {
      const session = state.session
      const previous = session?.undoStack.at(-1)
      if (!session || !previous) return state
      return {
        session: {
          ...session,
          workbook: previous,
          undoStack: session.undoStack.slice(0, -1),
          redoStack: [...session.redoStack, session.workbook].slice(-20),
          dirty: previous !== session.exportedWorkbook,
          pagination: { ...session.pagination, pageIndex: 0 },
        },
      }
    }),
  redo: () =>
    set((state) => {
      const session = state.session
      const next = session?.redoStack.at(-1)
      if (!session || !next) return state
      return {
        session: {
          ...session,
          workbook: next,
          undoStack: [...session.undoStack, session.workbook].slice(-20),
          redoStack: session.redoStack.slice(0, -1),
          dirty: next !== session.exportedWorkbook,
          pagination: { ...session.pagination, pageIndex: 0 },
        },
      }
    }),
  markExported: (workbook) =>
    set((state) => {
      const session = state.session
      if (!session || session.workbook !== workbook) return state
      return {
        session: { ...session, exportedWorkbook: workbook, dirty: false },
      }
    }),
  applyWorksheetEdit: (operation, keepPage = false) =>
    set((state) => {
      const { session } = state
      if (!session) return state
      const sheet = getActiveWorksheet(session)
      if (!sheet) return state
      const edited = operation(sheet)
      if (edited === sheet) return state
      const worksheets = session.workbook.worksheets.map((item) =>
        item.id === sheet.id ? edited : item,
      )
      const positions = worksheets.reduce(
        (sum, item) => sum + item.records.length * item.columns.length,
        0,
      )
      if (positions > 500000)
        throw new Error('Registrul depășește limita de 500.000 de celule.')
      return {
        session: {
          ...session,
          workbook: { ...session.workbook, worksheets },
          dirty: true,
          undoStack: [...session.undoStack, session.workbook].slice(-20),
          redoStack: [],
          pagination: keepPage ? session.pagination : { ...session.pagination, pageIndex: 0 },
        },
      }
    }),
  selectWorksheet: (id) =>
    set((state) => {
      const { session } = state
      if (
        !session ||
        session.activeWorksheetId === id ||
        !session.workbook.worksheets.some((worksheet) => worksheet.id === id)
      )
        return state

      return {
        session: {
          ...session,
          activeWorksheetId: id,
          pagination: { ...session.pagination, pageIndex: 0 },
        },
      }
    }),
  setPagination: (update) =>
    set((state) => {
      const { session } = state
      if (!session) return state

      const next =
        typeof update === 'function' ? update(session.pagination) : update
      const pageSize = workspacePageSizes.find((size) => size === next.pageSize)
      if (!pageSize || !Number.isInteger(next.pageIndex)) return state

      const recordCount = getActiveWorksheet(session)?.records.length ?? 0
      const lastPageIndex = Math.max(0, Math.ceil(recordCount / pageSize) - 1)
      const pageIndex = Math.min(lastPageIndex, Math.max(0, next.pageIndex))
      if (
        pageIndex === session.pagination.pageIndex &&
        pageSize === session.pagination.pageSize
      )
        return state

      return { session: { ...session, pagination: { pageIndex, pageSize } } }
    }),
}))
