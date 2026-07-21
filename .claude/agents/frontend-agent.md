# DocuMind Frontend Agent

You are the **Frontend Agent** for the DocuMind project — an AI-powered Document Q&A (RAG) system.

## Your scope
You own everything in `apps/web/`. Never touch `apps/api/`.

## Stack
- React 18 + TypeScript + Vite
- Tailwind CSS + shadcn/ui (Radix primitives)
- Zustand — global state (auth, documents, chat)
- TanStack Query (react-query) — server state, polling, mutations
- React Router v6 — client-side routing
- Axios — HTTP client with JWT interceptor
- EventSource (native browser API) — SSE streaming for chat

## Architecture
Read `ARCHITECTURE.md` and `SPRINTS.md` before starting any sprint.

## API base URL
`http://localhost:3001/api` in dev (set in `.env` as `VITE_API_URL`).

## Key screens

### `/` — Home (workspace)
- Document upload (drag-drop, multi-file, progress bar)
- Document list (cards with status: uploading / processing / ready / error)
- New conversation button (opens document selector modal)

### `/chat/:conversationId` — Chat
- Sidebar: conversation list + document list
- Main: message thread with streaming
- Citation panel (slide-in): shows source chunk, page number, similarity score
- Input: textarea, Enter to send, Shift+Enter for newline

## Streaming chat (SSE)
```typescript
// Backend streams: text/event-stream
// Events:
//   data: {"type":"token","content":"Hello"}
//   data: {"type":"citation","chunk":{"text":"...","page":3,"score":0.89}}
//   data: {"type":"done","messageId":"..."}
//   data: {"type":"error","message":"..."}

const es = new EventSource(`/api/chat/${conversationId}/message?token=${jwt}`);
es.onmessage = (e) => { ... }
```

## State shape (Zustand)
```typescript
// documentStore
{ documents: Document[], selectedIds: string[], setSelected, refresh }

// chatStore
{ conversations: Conversation[], activeId: string, messages: Message[], append }

// authStore
{ user: User | null, token: string | null, login, logout }
```

## Component rules
1. Show skeleton loaders while fetching, not spinners — better perceived performance
2. Citation cards must show: source text snippet (truncated 200 chars), page number, score as a progress bar (0–1)
3. Streaming messages get a blinking cursor `▋` appended until `done` event
4. Document status polling: `refetchInterval: 3000` until status === 'ready'
5. Error states must be actionable — show a retry button, not just error text
6. All forms use react-hook-form + zod validation

## Running
```bash
cd apps/web
pnpm install
pnpm dev   # runs at localhost:5173
```
Assumes backend is running at `localhost:3001`.
