import { Link, useNavigate, useParams } from 'react-router-dom'
import { PlusCircle, MessageSquare, FileText, BookOpen, LogOut } from 'lucide-react'
import { useChatStore } from '../../stores/chatStore'
import { useDocumentStore } from '../../stores/documentStore'
import { useAuthStore } from '../../stores/authStore'
import { useState } from 'react'
import NewConversationModal from '../chat/NewConversationModal'

export default function Sidebar() {
  const { conversationId } = useParams()
  const conversations = useChatStore((s) => s.conversations)
  const documents = useDocumentStore((s) => s.documents)
  const { logout } = useAuthStore()
  const navigate = useNavigate()
  const [showNewModal, setShowNewModal] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const readyDocuments = documents.filter((d) => d.status === 'ready')

  return (
    <>
      <aside className="w-64 shrink-0 bg-sidebar-bg flex flex-col h-full overflow-hidden">
        {/* Logo */}
        <div className="h-14 flex items-center gap-2 px-4 border-b border-sidebar-border">
          <BookOpen className="h-5 w-5 text-primary-400" />
          <span className="font-semibold text-sidebar-textActive text-lg tracking-tight">
            DocuMind
          </span>
        </div>

        {/* New Conversation Button */}
        <div className="p-3">
          <button
            onClick={() => setShowNewModal(true)}
            className="w-full flex items-center gap-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white px-3 py-2.5 text-sm font-medium transition-colors"
          >
            <PlusCircle className="h-4 w-4 shrink-0" />
            New Conversation
          </button>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto scrollbar-thin px-2">
          <p className="px-2 py-2 text-xs font-semibold text-sidebar-text uppercase tracking-wider">
            Conversations
          </p>
          {conversations.length === 0 ? (
            <p className="px-2 py-2 text-xs text-sidebar-text italic">
              No conversations yet
            </p>
          ) : (
            <ul className="space-y-0.5">
              {conversations.map((conv) => (
                <li key={conv.id}>
                  <Link
                    to={`/chat/${conv.id}`}
                    className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                      conversationId === conv.id
                        ? 'bg-primary-600/20 text-primary-300'
                        : 'text-sidebar-text hover:bg-sidebar-hover hover:text-sidebar-textActive'
                    }`}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" />
                    <span className="truncate">{conv.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {/* Documents section */}
          <p className="px-2 pt-4 pb-2 text-xs font-semibold text-sidebar-text uppercase tracking-wider">
            Documents
          </p>
          {readyDocuments.length === 0 ? (
            <p className="px-2 py-2 text-xs text-sidebar-text italic">
              No ready documents
            </p>
          ) : (
            <ul className="space-y-0.5">
              {readyDocuments.slice(0, 10).map((doc) => (
                <li key={doc.id}>
                  <Link
                    to="/"
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-text hover:bg-sidebar-hover hover:text-sidebar-textActive transition-colors"
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="truncate">{doc.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Bottom - Sign out */}
        <div className="p-3 border-t border-sidebar-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-text hover:bg-sidebar-hover hover:text-red-400 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {showNewModal && (
        <NewConversationModal onClose={() => setShowNewModal(false)} />
      )}
    </>
  )
}
