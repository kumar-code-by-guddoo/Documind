import type { MouseEvent } from 'react'
import {
  FileText,
  FileImage,
  FileSpreadsheet,
  File,
  Trash2,
  Loader2,
  CheckCircle,
  AlertCircle,
  Clock,
  MessageSquare,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Document } from '../../types'
import { deleteDocument } from '../../api/documents'
import { useDocumentStore } from '../../stores/documentStore'
import { toast } from '../../hooks/useToast'
import { useState } from 'react'

function getFileIcon(mimeType: string) {
  if (mimeType === 'application/pdf' || mimeType.includes('word')) {
    return <FileText className="h-5 w-5" />
  }
  if (mimeType.startsWith('image/')) {
    return <FileImage className="h-5 w-5" />
  }
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
    return <FileSpreadsheet className="h-5 w-5" />
  }
  return <File className="h-5 w-5" />
}

function getIconColor(mimeType: string) {
  if (mimeType === 'application/pdf') return 'text-red-500 bg-red-50'
  if (mimeType.includes('word')) return 'text-blue-500 bg-blue-50'
  if (mimeType.startsWith('image/')) return 'text-purple-500 bg-purple-50'
  if (mimeType.includes('spreadsheet')) return 'text-green-500 bg-green-50'
  return 'text-gray-500 bg-gray-100'
}

const statusConfig = {
  uploading: {
    label: 'Uploading',
    icon: <Loader2 className="h-3 w-3 animate-spin" />,
    className: 'bg-blue-100 text-blue-700',
  },
  processing: {
    label: 'Processing',
    icon: <Clock className="h-3 w-3" />,
    className: 'bg-yellow-100 text-yellow-700',
  },
  ready: {
    label: 'Ready',
    icon: <CheckCircle className="h-3 w-3" />,
    className: 'bg-green-100 text-green-700',
  },
  error: {
    label: 'Error',
    icon: <AlertCircle className="h-3 w-3" />,
    className: 'bg-red-100 text-red-700',
  },
}

interface DocumentCardProps {
  document: Document
  selectable?: boolean
  selected?: boolean
  onToggleSelect?: (id: string) => void
}

export default function DocumentCard({
  document: doc,
  selectable = false,
  selected = false,
  onToggleSelect,
}: DocumentCardProps) {
  const removeDocument = useDocumentStore((s) => s.removeDocument)
  const [deleting, setDeleting] = useState(false)

  const status = statusConfig[doc.status]

  const handleDelete = async (e: MouseEvent) => {
    e.stopPropagation()
    if (deleting) return
    setDeleting(true)
    try {
      await deleteDocument(doc.id)
      removeDocument(doc.id)
    } catch {
      setDeleting(false)
      toast({ title: 'Delete failed', description: 'Could not delete document.', variant: 'error' })
    }
  }

  const handleClick = () => {
    if (selectable && onToggleSelect) {
      onToggleSelect(doc.id)
    }
  }

  return (
    <div
      onClick={handleClick}
      className={`relative rounded-lg border bg-white p-4 shadow-sm transition-all ${
        selectable
          ? 'cursor-pointer hover:shadow-md'
          : ''
      } ${
        selected
          ? 'border-primary-500 ring-2 ring-primary-500/20'
          : 'border-gray-200'
      }`}
    >
      {selectable && (
        <div
          className={`absolute top-3 right-3 h-4 w-4 rounded border-2 transition-colors ${
            selected ? 'border-primary-500 bg-primary-500' : 'border-gray-300'
          }`}
        >
          {selected && (
            <svg viewBox="0 0 12 12" className="h-3 w-3 text-white">
              <path
                d="M2 6l3 3 5-5"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      )}

      <div className="flex items-start gap-3">
        <div className={`rounded-lg p-2 ${getIconColor(doc.mimeType)}`}>
          {getFileIcon(doc.mimeType)}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate pr-6">
            {doc.name}
          </p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}
            >
              {status.icon}
              {status.label}
            </span>
            {doc.pageCount != null && (
              <span className="text-xs text-gray-400">
                {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
              </span>
            )}
            {doc.chunkCount != null && (
              <span className="text-xs text-gray-400">
                {doc.chunkCount} chunks
              </span>
            )}
          </div>
        </div>
      </div>

      {!selectable && doc.status === 'ready' && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <Link
            to={`/chat/new?documentId=${doc.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Start Chat
          </Link>
        </div>
      )}

      {!selectable && (
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="absolute top-3 right-3 rounded-md p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50"
          aria-label="Delete document"
        >
          {deleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  )
}
