import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, MessageSquare, Clock, FileText } from 'lucide-react'
import Header from '../components/layout/Header'
import DocumentUpload from '../components/documents/DocumentUpload'
import DocumentList from '../components/documents/DocumentList'
import { useChatStore } from '../stores/chatStore'
import { useQuery } from '@tanstack/react-query'
import { getConversations } from '../api/chat'
import NewConversationModal from '../components/chat/NewConversationModal'
import SkeletonCard from '../components/common/SkeletonCard'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export default function HomePage() {
  const { conversations, setConversations } = useChatStore()
  const [showNewModal, setShowNewModal] = useState(false)

  const { isLoading: convsLoading, data: convsData } = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
  })

  useEffect(() => {
    if (convsData) {
      setConversations(convsData)
    }
  }, [convsData, setConversations])

  return (
    <>
      <div className="flex flex-col h-screen bg-gray-50">
        <Header />

        <main className="flex-1 overflow-hidden">
          <div className="h-full max-w-7xl mx-auto px-6 py-6 flex gap-6 overflow-auto">
            {/* Left Column — Documents */}
            <div className="flex-1 min-w-0 flex flex-col gap-6">
              <div>
                <h2 className="text-base font-semibold text-gray-900 mb-1">
                  Upload Documents
                </h2>
                <p className="text-sm text-gray-500 mb-4">
                  Upload PDFs, DOCX, images, spreadsheets, and more.
                </p>
                <DocumentUpload />
              </div>

              <div>
                <h2 className="text-base font-semibold text-gray-900 mb-4">
                  Your Documents
                </h2>
                <DocumentList />
              </div>
            </div>

            {/* Right Column — Conversations */}
            <div className="w-80 shrink-0 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-900">
                  Recent Conversations
                </h2>
                <button
                  onClick={() => setShowNewModal(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  New
                </button>
              </div>

              {convsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <SkeletonCard key={i} lines={2} />
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
                  <MessageSquare className="mx-auto h-8 w-8 text-gray-300 mb-3" />
                  <p className="text-sm font-medium text-gray-600">
                    No conversations yet
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Upload a document and start chatting.
                  </p>
                  <button
                    onClick={() => setShowNewModal(true)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm text-white hover:bg-primary-700 transition-colors"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Start a conversation
                  </button>
                </div>
              ) : (
                <ul className="space-y-2">
                  {conversations.slice(0, 5).map((conv) => (
                    <li key={conv.id}>
                      <Link
                        to={`/chat/${conv.id}`}
                        className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-primary-300 transition-all"
                      >
                        <div className="rounded-lg bg-primary-50 p-2 shrink-0">
                          <MessageSquare className="h-4 w-4 text-primary-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {conv.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Clock className="h-3 w-3 text-gray-400" />
                            <span className="text-xs text-gray-400">
                              {timeAgo(conv.createdAt)}
                            </span>
                            {conv.documentIds.length > 0 && (
                              <>
                                <FileText className="h-3 w-3 text-gray-400" />
                                <span className="text-xs text-gray-400">
                                  {conv.documentIds.length}{' '}
                                  {conv.documentIds.length === 1
                                    ? 'doc'
                                    : 'docs'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </main>
      </div>

      {showNewModal && (
        <NewConversationModal onClose={() => setShowNewModal(false)} />
      )}
    </>
  )
}
