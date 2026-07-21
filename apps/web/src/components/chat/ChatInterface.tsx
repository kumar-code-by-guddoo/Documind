import { useEffect, useRef, useState } from 'react'
import { MessageSquare, RefreshCw } from 'lucide-react'
import { useChatStore } from '../../stores/chatStore'
import { useChat } from '../../hooks/useChat'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import CitationCard from './CitationCard'
import SkeletonCard from '../common/SkeletonCard'
import type { Citation } from '../../types'

interface ChatInterfaceProps {
  conversationId: string
}

export default function ChatInterface({ conversationId }: ChatInterfaceProps) {
  const { isStreaming } = useChatStore()
  const { messages, sendMessage, stopStreaming, isLoading, isError, refetch } =
    useChat(conversationId)
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages / tokens
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto">
        {[1, 2, 3].map((i) => (
          <SkeletonCard key={i} lines={4} />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Failed to load messages.</p>
          <button
            onClick={() => void refetch()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm text-white hover:bg-primary-700 transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6 scrollbar-thin">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="rounded-full bg-primary-50 p-4 mb-4">
                <MessageSquare className="h-8 w-8 text-primary-400" />
              </div>
              <h3 className="text-base font-semibold text-gray-700">
                Start a conversation
              </h3>
              <p className="mt-1 text-sm text-gray-500 max-w-xs">
                Ask any question about the documents linked to this conversation.
              </p>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onCitationClick={setActiveCitation}
                />
              ))}
            </>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <MessageInput
          onSend={sendMessage}
          onStop={stopStreaming}
          isStreaming={isStreaming}
          disabled={isStreaming}
        />
      </div>

      {/* Citation panel */}
      <CitationCard
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />
    </div>
  )
}
