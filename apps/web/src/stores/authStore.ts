import { create } from 'zustand'
import type { User } from '../types'

interface AuthState {
  user: User | null
  token: string | null
  login: (token: string, user: User) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  token: null,
  login: (token, user) => {
    set({ token, user })
  },
  logout: () => {
    set({ token: null, user: null })
  },
}))
