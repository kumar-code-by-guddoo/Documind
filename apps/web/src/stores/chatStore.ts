import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Conversation, Message, Citation } from '../types'

interface ChatState {
  conversations: Conversation[]
  activeConversationId: string | null
  messages: Record<string, Message[]>
  isStreaming: boolean
  streamingContent: string
  citations: Citation[]

  setConversations: (conversations: Conversation[]) => void
  addConversation: (conversation: Conversation) => void
  setActiveConversation: (id: string | null) => void
  setMessages: (conversationId: string, messages: Message[]) => void
  appendUserMessage: (message: Message) => void
  startAssistantMessage: (id: string, conversationId: string) => void
  startStreaming: () => void
  appendToken: (token: string) => void
  addCitation: (citation: Citation) => void
  finishStreaming: (messageId: string, conversationId: string) => void
  resetStreaming: () => void
  setStreamingError: (error: string) => void
  clearMessages: (conversationId: string) => void

  // Legacy compat
  setActive: (id: string | null) => void
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      conversations: [],
      activeConversationId: null,
      messages: {},
      isStreaming: false,
      streamingContent: '',
      citations: [],

      setConversations: (conversations) => set({ conversations }),

      addConversation: (conversation) =>
        set((state) => ({
          conversations: [conversation, ...state.conversations],
        })),

      setActiveConversation: (id) => set({ activeConversationId: id }),
      // alias for backward compat with ChatPage
      setActive: (id) => set({ activeConversationId: id }),

      setMessages: (conversationId, msgs) =>
        set((state) => ({
          messages: { ...state.messages, [conversationId]: msgs },
        })),

      appendUserMessage: (message) =>
        set((state) => {
          const convId = message.conversationId
          const existing = state.messages[convId] ?? []
          return {
            messages: { ...state.messages, [convId]: [...existing, message] },
          }
        }),

      startAssistantMessage: (id, conversationId) =>
        set((state) => {
          const existing = state.messages[conversationId] ?? []
          const newMsg: Message = {
            id,
            conversationId,
            role: 'assistant',
            content: '',
            citations: [],
            createdAt: new Date().toISOString(),
            streaming: true,
          }
          return {
            isStreaming: true,
            streamingContent: '',
            citations: [],
            messages: {
              ...state.messages,
              [conversationId]: [...existing, newMsg],
            },
          }
        }),

      startStreaming: () => set({ isStreaming: true, streamingContent: '', citations: [] }),

      appendToken: (token) =>
        set((state) => {
          const convId = state.activeConversationId
          if (!convId) return { streamingContent: state.streamingContent + token }
          const msgs = state.messages[convId] ?? []
          const updated = msgs.map((m, i) =>
            i === msgs.length - 1 && m.streaming
              ? { ...m, content: m.content + token }
              : m,
          )
          return {
            streamingContent: state.streamingContent + token,
            messages: { ...state.messages, [convId]: updated },
          }
        }),

      addCitation: (citation) =>
        set((state) => ({ citations: [...state.citations, citation] })),

      finishStreaming: (messageId, conversationId) =>
        set((state) => {
          const msgs = state.messages[conversationId] ?? []
          const citations = state.citations
          const updated = msgs.map((m) =>
            m.streaming ? { ...m, id: messageId, citations, streaming: false } : m,
          )
          return {
            isStreaming: false,
            streamingContent: '',
            messages: { ...state.messages, [conversationId]: updated },
          }
        }),

      resetStreaming: () =>
        set({ isStreaming: false, streamingContent: '', citations: [] }),

      setStreamingError: (error) =>
        set((state) => {
          const convId = state.activeConversationId
          if (!convId) return { isStreaming: false }
          const msgs = state.messages[convId] ?? []
          const updated = msgs.map((m) =>
            m.streaming
              ? { ...m, content: m.content || error, streaming: false }
              : m,
          )
          return {
            isStreaming: false,
            streamingContent: '',
            messages: { ...state.messages, [convId]: updated },
          }
        }),

      clearMessages: (conversationId) =>
        set((state) => {
          const updated = { ...state.messages }
          delete updated[conversationId]
          return { messages: updated }
        }),
    }),
    {
      name: 'chat-storage',
      partialize: (state) => ({
        conversations: state.conversations,
        activeConversationId: state.activeConversationId,
      }),
    },
  ),
)
