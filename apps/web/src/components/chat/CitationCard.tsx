import { X, FileText, BookOpen } from 'lucide-react'
import * as Progress from '@radix-ui/react-progress'
import { useDocumentStore } from '../../stores/documentStore'
import type { Citation } from '../../types'

interface CitationCardProps {
  citation: Citation | null
  onClose: () => void
}

export default function CitationCard({ citation, onClose }: CitationCardProps) {
  const documents = useDocumentStore((s) => s.documents)

  if (!citation) return null

  const scorePercent = Math.round(citation.score * 100)

  // Resolve document name: prefer explicit documentName, then look up from store
  const docName =
    citation.documentName ??
    documents.find((d) => d.id === citation.documentId)?.name ??
    citation.documentId

  return (
    <div className="fixed right-0 top-0 h-full w-80 bg-white border-l border-gray-200 shadow-2xl z-40 flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary-500" />
          <span className="text-sm font-semibold text-gray-800">Source</span>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          aria-label="Close citation panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Document name */}
        <div className="flex items-start gap-2">
          <div className="rounded-lg bg-primary-50 p-2 shrink-0">
            <FileText className="h-4 w-4 text-primary-500" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
              Document
            </p>
            <p className="text-sm font-medium text-gray-800 mt-0.5">{docName}</p>
          </div>
        </div>

        {/* Page number */}
        {citation.pageNumber != null && (
          <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
            <span className="text-xs text-gray-500">Page</span>
            <span className="text-sm font-semibold text-gray-800">
              {citation.pageNumber}
            </span>
          </div>
        )}

        {/* Relevance score */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Relevance</span>
            <span
              className={`text-xs font-semibold ${
                scorePercent >= 80
                  ? 'text-green-600'
                  : scorePercent >= 60
                  ? 'text-yellow-600'
                  : 'text-gray-600'
              }`}
            >
              {scorePercent}%
            </span>
          </div>
          <Progress.Root
            className="relative h-2 w-full overflow-hidden rounded-full bg-gray-200"
            value={scorePercent}
          >
            <Progress.Indicator
              className={`h-full rounded-full transition-all duration-500 ${
                scorePercent >= 80
                  ? 'bg-green-500'
                  : scorePercent >= 60
                  ? 'bg-yellow-500'
                  : 'bg-gray-400'
              }`}
              style={{ width: `${scorePercent}%` }}
            />
          </Progress.Root>
        </div>

        {/* Full text (scrollable, monospace) */}
        <div className="space-y-1.5">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
            Excerpt
          </p>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 max-h-64 overflow-y-auto">
            <p className="text-sm text-gray-700 leading-relaxed font-mono whitespace-pre-wrap">
              {citation.text}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
