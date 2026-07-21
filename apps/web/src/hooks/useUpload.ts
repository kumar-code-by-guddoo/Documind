import { useState, useCallback, useRef } from 'react'
import type { UploadProgress } from '../types'
import { uploadDocument } from '../api/documents'
import { useDocumentStore } from '../stores/documentStore'
import { toast } from './useToast'

export function useUpload() {
  const [uploads, setUploads] = useState<UploadProgress[]>([])
  const uploadsRef = useRef<UploadProgress[]>([])
  const addDocument = useDocumentStore((s) => s.addDocument)

  const updateUpload = useCallback((index: number, patch: Partial<UploadProgress>) => {
    setUploads((prev) => {
      const next = prev.map((u, i) => (i === index ? { ...u, ...patch } : u))
      uploadsRef.current = next
      return next
    })
  }, [])

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const startIndex = uploadsRef.current.length

      const newUploads: UploadProgress[] = files.map((file) => ({
        file,
        progress: 0,
        status: 'pending',
      }))

      setUploads((prev) => {
        const next = [...prev, ...newUploads]
        uploadsRef.current = next
        return next
      })

      await Promise.allSettled(
        files.map(async (file, i) => {
          const idx = startIndex + i
          updateUpload(idx, { status: 'uploading' })
          try {
            const doc = await uploadDocument(file, (progress) => {
              updateUpload(idx, { progress })
            })
            updateUpload(idx, { status: 'done', progress: 100 })
            addDocument(doc)
            toast({
              title: 'Upload started',
              description: `${file.name} is being processed`,
              variant: 'success',
            })
          } catch (err) {
            const message =
              err instanceof Error ? err.message : 'Upload failed'
            updateUpload(idx, { status: 'error', error: message })
            toast({
              title: 'Upload failed',
              description: message,
              variant: 'error',
            })
          }
        }),
      )
    },
    [updateUpload, addDocument],
  )

  const clearCompleted = useCallback(() => {
    setUploads((prev) => {
      const next = prev.filter(
        (u) => u.status === 'uploading' || u.status === 'pending',
      )
      uploadsRef.current = next
      return next
    })
  }, [])

  return { uploads, uploadFiles, clearCompleted }
}
