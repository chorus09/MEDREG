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
  activeWorksheetId: string
  pagination: WorkspacePagination
}

type PaginationUpdate =
  WorkspacePagination | ((current: WorkspacePagination) => WorkspacePagination)

interface WorkspaceState {
  session: WorkspaceSession | null
  openWorkspace: (data: ConfirmedImport) => void
  closeWorkspace: () => void
  selectWorksheet: (id: string) => void
  setPagination: (update: PaginationUpdate) => void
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
        activeWorksheetId: worksheetId,
        pagination: { pageIndex: 0, pageSize: workspacePageSizes[0] },
      },
    })
  },
  closeWorkspace: () => set({ session: null }),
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
