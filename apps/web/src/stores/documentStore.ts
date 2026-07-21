import { create } from 'zustand'
import type { Document } from '../types'

interface DocumentState {
  documents: Document[]
  selectedIds: string[]
  setDocuments: (documents: Document[]) => void
  toggleSelect: (id: string) => void
  clearSelection: () => void
  addDocument: (doc: Document) => void
  removeDocument: (id: string) => void
  updateDocument: (id: string, updates: Partial<Document>) => void
}

export const useDocumentStore = create<DocumentState>((set) => ({
  documents: [],
  selectedIds: [],
  setDocuments: (documents) => set({ documents }),
  toggleSelect: (id) =>
    set((state) => ({
      selectedIds: state.selectedIds.includes(id)
        ? state.selectedIds.filter((x) => x !== id)
        : [...state.selectedIds, id],
    })),
  clearSelection: () => set({ selectedIds: [] }),
  addDocument: (doc) =>
    set((state) => ({ documents: [doc, ...state.documents] })),
  removeDocument: (id) =>
    set((state) => ({
      documents: state.documents.filter((d) => d.id !== id),
      selectedIds: state.selectedIds.filter((x) => x !== id),
    })),
  updateDocument: (id, updates) =>
    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === id ? { ...d, ...updates } : d,
      ),
    })),
}))
