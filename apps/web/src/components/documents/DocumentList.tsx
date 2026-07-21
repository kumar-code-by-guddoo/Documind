import { useRef, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'
import { useDocuments } from '../../hooks/useDocuments'
import { useDocumentStore } from '../../stores/documentStore'
import { toast } from '../../hooks/useToast'
import DocumentCard from './DocumentCard'
import SkeletonDocumentCard from '../common/SkeletonDocumentCard'
import type { Document } from '../../types'

interface DocumentListProps {
  selectable?: boolean
}

export default function DocumentList({ selectable = false }: DocumentListProps) {
  const { isLoading, isError, refetch } = useDocuments()
  const { documents, selectedIds, toggleSelect } = useDocumentStore()
  const prevDocumentsRef = useRef<Document[]>([])

  useEffect(() => {
    const prev = prevDocumentsRef.current
    documents.forEach((doc) => {
      const prevDoc = prev.find((d) => d.id === doc.id)
      if (!prevDoc) return
      const prevStatus = prevDoc.status
      const nextStatus = doc.status
      if (prevStatus === nextStatus) return
      if (
        (prevStatus === 'processing' || prevStatus === 'uploading') &&
        nextStatus === 'ready'
      ) {
        toast({
          title: 'Document ready',
          description: `${doc.name} has been indexed and is ready to query`,
          variant: 'success',
        })
      } else if (nextStatus === 'error') {
        toast({
          title: 'Processing failed',
          description: `${doc.name} could not be processed`,
          variant: 'error',
        })
      }
    })
    prevDocumentsRef.current = documents
  }, [documents])

  if (isLoading) {
    return (
      <div className="space-y-3">
        {/* Sprint 3: replaced SkeletonCard with SkeletonDocumentCard */}
        {[1, 2, 3].map((i) => (
          <SkeletonDocumentCard key={i} />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
        <p className="text-sm text-red-700 mb-3">Failed to load documents.</p>
        <button
          onClick={() => void refetch()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-lg border-2 border-dashed border-gray-200 p-8 text-center">
        <p className="text-sm text-gray-500">
          No documents yet. Upload a file above to get started.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {documents.map((doc) => (
        <DocumentCard
          key={doc.id}
          document={doc}
          selectable={selectable}
          selected={selectedIds.includes(doc.id)}
          onToggleSelect={selectable ? toggleSelect : undefined}
        />
      ))}
    </div>
  )
}
