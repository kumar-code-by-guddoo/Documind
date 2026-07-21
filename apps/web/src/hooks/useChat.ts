import { useCallback, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import { useChatStore } from '../stores/chatStore'
import { getMessages } from '../api/chat'
import type { Citation, Message } from '../types'

interface SSETokenEvent {
  type: 'token'
  content: string
}

interface SSECitationEvent {
  type: 'citation'
  chunk: {
    chunkId?: string
    text: string
    page?: number
    score: number
    documentId: string
    documentName?: string
  }
}

interface SSEDoneEvent {
  type: 'done'
  messageId: string
}

interface SSEErrorEvent {
  type: 'error'
  message: string
}

type SSEEvent = SSETokenEvent | SSECitationEvent | SSEDoneEvent | SSEErrorEvent

export function useChat(conversationId: string) {
  const token = useAuthStore((s) => s.token)
  const abortControllerRef = useRef<AbortController | null>(null)
  const {
    appendToken,
    appendUserMessage,
    startAssistantMessage,
    finishStreaming,
    addCitation,
    setStreamingError,
    setMessages,
    isStreaming,
    messages,
    citations,
  } = useChatStore()

  // Fetch message history on mount
  const { isLoading, isError, refetch, data: fetchedMessages } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => getMessages(conversationId),
    enabled: !!conversationId,
  })

  // Sync fetched messages into the store
  useEffect(() => {
    if (fetchedMessages) {
      setMessages(conversationId, fetchedMessages)
    }
  }, [fetchedMessages, conversationId, setMessages])

  // Abort any in-flight SSE request when conversationId changes or component unmounts
  useEffect(() => {
    return () => { abortControllerRef.current?.abort() }
  }, [conversationId])

  const sendMessage = useCallback(
    async (content: string) => {
      if (!token || isStreaming) return

      // Optimistic user message
      const userMessageId = `user-${Date.now()}`
      appendUserMessage({
        id: userMessageId,
        conversationId,
        role: 'user',
        content,
        citations: [],
        createdAt: new Date().toISOString(),
      })

      // Start streaming assistant message placeholder
      const assistantMessageId = `assistant-${Date.now()}`
      startAssistantMessage(assistantMessageId, conversationId)

      try {
        abortControllerRef.current?.abort()
        const controller = new AbortController()
        abortControllerRef.current = controller

        // Use VITE_API_URL if set (absolute), otherwise fall back to relative path (uses Vite proxy in dev)
        const apiBase = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api'
        const response = await fetch(`${apiBase}/chat/${conversationId}/message`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({ content }),
          signal: controller.signal,
        })

        if (!response.ok) {
          const statusText = response.status === 429
            ? 'Rate limit exceeded. Please wait before sending another message.'
            : response.status >= 500
              ? 'Server error. Please try again later.'
              : 'Request failed. Please try again.'
          setStreamingError(statusText)
          return
        }

        if (!response.body) {
          setStreamingError('No response body received')
          return
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          // Keep last (possibly incomplete) line in buffer
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const raw = line.slice(6).trim()
            if (!raw || raw === '[DONE]') continue

            try {
              const event: SSEEvent = JSON.parse(raw)

              if (event.type === 'token') {
                appendToken(event.content)
              } else if (event.type === 'citation') {
                const citation: Citation = {
                  chunkId: event.chunk.chunkId,
                  text: event.chunk.text,
                  pageNumber: event.chunk.page,
                  score: event.chunk.score,
                  documentId: event.chunk.documentId,
                  documentName: event.chunk.documentName,
                }
                addCitation(citation)
              } else if (event.type === 'done') {
                finishStreaming(event.messageId, conversationId)
                return
              } else if (event.type === 'error') {
                setStreamingError(event.message)
                return
              }
            } catch {
              // ignore JSON parse errors for individual SSE lines
            }
          }
        }

        // Stream ended without explicit done event — finalize
        finishStreaming(assistantMessageId, conversationId)
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return
        const msg = err instanceof Error ? err.message : 'Connection error'
        setStreamingError(msg)
      }
    },
    [
      token,
      isStreaming,
      conversationId,
      appendUserMessage,
      startAssistantMessage,
      appendToken,
      addCitation,
      finishStreaming,
      setStreamingError,
    ],
  )

  const stopStreaming = useCallback(() => {
    useChatStore.getState().resetStreaming()
  }, [])

  // Current conversation's messages
  const currentMessages: Message[] = messages[conversationId] ?? []

  return {
    messages: currentMessages,
    isStreaming,
    sendMessage,
    stopStreaming,
    citations,
    isLoading,
    isError,
    refetch,
  }
}
