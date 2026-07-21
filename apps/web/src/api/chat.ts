import apiClient from './client'
import type { Conversation, Message } from '../types'

export async function createConversation(
  title: string,
  documentIds: string[],
): Promise<Conversation> {
  const { data } = await apiClient.post<Conversation>('/conversations', {
    title,
    documentIds,
  })
  return data
}

export async function getConversations(): Promise<Conversation[]> {
  const { data } = await apiClient.get<Conversation[]>('/conversations')
  return data
}

export async function getMessages(
  conversationId: string,
  page = 1,
  limit = 50,
): Promise<Message[]> {
  const { data } = await apiClient.get<Message[]>(
    `/conversations/${conversationId}/messages`,
    { params: { page, limit } },
  )
  return data
}
