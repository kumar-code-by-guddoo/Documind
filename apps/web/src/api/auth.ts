import apiClient from './client'
import type { User } from '../types'

export interface AuthResponse {
  token: string
  user: User
}

// Shape returned by the backend (uses accessToken)
interface BackendAuthResponse {
  accessToken: string
  user: User
}

export async function register(email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<BackendAuthResponse>('/auth/register', { email, password })
  return { token: data.accessToken, user: data.user }
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<BackendAuthResponse>('/auth/login', { email, password })
  return { token: data.accessToken, user: data.user }
}
