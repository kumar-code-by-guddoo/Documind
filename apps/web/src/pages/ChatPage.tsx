import { useEffect, useRef } from 'react'
import { useParams, useSearchParams, Navigate, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Sidebar from '../components/layout/Sidebar'
import ChatInterface from '../components/chat/ChatInterface'
import { useChatStore } from '../stores/chatStore'
import { useDocumentStore } from '../stores/documentStore'
import { getConversations, createConversation } from '../api/chat'
import { getDocuments } from '../api/documents'
import LoadingSpinner from '../components/common/LoadingSpinner'

export default function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const {
    setConversations,
    addConversation,
    setActive,
    clearMessages,
  } = useChatStore()
  const setDocuments = useDocumentStore((s) => s.setDocuments)
  const isNew = conversationId === 'new'
  const documentId = searchParams.get('documentId')
  const hasCreated = useRef(false)

  const { isLoading: convsLoading, data: convsData } = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
  })

  const { isLoading: docsLoading, data: docsData } = useQuery({
    queryKey: ['documents'],
    queryFn: getDocuments,
  })

  useEffect(() => {
    if (convsData) setConversations(convsData)
  }, [convsData, setConversations])

  useEffect(() => {
    if (docsData) setDocuments(docsData)
  }, [docsData, setDocuments])

  // When navigating to /chat/new?documentId=... create the conversation immediately
  useEffect(() => {
    if (!isNew || hasCreated.current) return
    hasCreated.current = true
    const docIds = documentId ? [documentId] : []
    const title = documentId
      ? (docsData?.find((d) => d.id === documentId)?.name ?? 'New conversation')
      : 'New conversation'
    createConversation(title, docIds)
      .then((conv) => { addConversation(conv); navigate(`/chat/${conv.id}`, { replace: true }) })
      .catch(() => navigate('/', { replace: true }))
  }, [isNew, documentId, docsData, addConversation, navigate, createConversation])

  useEffect(() => {
    if (conversationId && !isNew) {
      setActive(conversationId)
      clearMessages(conversationId)
    }
    return () => {
      setActive(null)
    }
  }, [conversationId, isNew, setActive, clearMessages])

  if (!conversationId) {
    return <Navigate to="/" replace />
  }

  if (convsLoading || docsLoading || isNew) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <ChatInterface conversationId={conversationId} />
      </div>
    </div>
  )
}
