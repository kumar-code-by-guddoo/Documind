import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createConversation } from '../../api/chat'
import { useChatStore } from '../../stores/chatStore'
import { useDocumentStore } from '../../stores/documentStore'
import DocumentCard from '../documents/DocumentCard'
import { useNavigate } from 'react-router-dom'

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
})

type FormData = z.infer<typeof schema>

interface NewConversationModalProps {
  onClose: () => void
}

export default function NewConversationModal({ onClose }: NewConversationModalProps) {
  const navigate = useNavigate()
  const addConversation = useChatStore((s) => s.addConversation)
  const { documents, selectedIds, toggleSelect, clearSelection } = useDocumentStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { title: '' },
  })

  const readyDocuments = documents.filter((d) => d.status === 'ready')

  const onSubmit = async (data: FormData) => {
    if (selectedIds.length === 0) {
      setError('Select at least one document.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const conv = await createConversation(data.title, selectedIds)
      addConversation(conv)
      clearSelection()
      onClose()
      navigate(`/chat/${conv.id}`)
    } catch {
      setError('Failed to create conversation. Please try again.')
      setLoading(false)
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 animate-in fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white shadow-2xl animate-in fade-in-0 zoom-in-95 p-0 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <Dialog.Title className="text-base font-semibold text-gray-900">
              New Conversation
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                onClick={onClose}
                className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">
                Conversation title
              </label>
              <input
                {...register('title')}
                type="text"
                placeholder="e.g. Research paper analysis"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
              {errors.title && (
                <p className="text-xs text-red-500">{errors.title.message}</p>
              )}
            </div>

            {/* Document selector */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Select documents{' '}
                <span className="text-gray-400 font-normal">
                  ({selectedIds.length} selected)
                </span>
              </label>
              {readyDocuments.length === 0 ? (
                <p className="rounded-lg border border-gray-200 p-4 text-sm text-center text-gray-500">
                  No ready documents. Upload and process documents first.
                </p>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                  {readyDocuments.map((doc) => (
                    <DocumentCard
                      key={doc.id}
                      document={doc}
                      selectable
                      selected={selectedIds.includes(doc.id)}
                      onToggleSelect={toggleSelect}
                    />
                  ))}
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Plus className="h-4 w-4" />
                {loading ? 'Creating…' : 'Create'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
