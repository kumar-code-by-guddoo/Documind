export interface User {
  id: string
  email: string
  createdAt: string
}

export type DocumentStatus = 'uploading' | 'processing' | 'ready' | 'error'

export interface Document {
  id: string
  userId: string
  name: string
  mimeType: string
  status: DocumentStatus
  pageCount: number | null
  chunkCount: number | null
  createdAt: string
}

export interface Conversation {
  id: string
  userId: string
  title: string
  documentIds: string[]
  createdAt: string
}

export interface Citation {
  chunkId?: string
  text: string
  pageNumber?: number
  score: number
  documentId: string
  documentName?: string
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  citations: Citation[]
  createdAt: string
  streaming?: boolean
}

export interface UploadProgress {
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'done' | 'error'
  error?: string
}
