# DocuMind — Sprint Plan

## Agent Workflow (runs every sprint)
```
Backend Agent  ──┐                         ┌──► Backend Issues  ──► Backend Agent (fixes)
                 ├──► Reviewer Agent ───────┤
Frontend Agent ──┘    (security+quality)   └──► Frontend Issues ──► Frontend Agent (fixes)
                              │                                             │
                      (if APPROVED, skip fix step)                         │
                              └─────────────────────────────────────────── ┘
                                               │
                                        Tester Agent ──► Backend Bug list ──► Backend Agent
                                               │         Frontend Bug list ──► Frontend Agent
                                               │                                    │
                                               └────── re-runs until 0 bugs ────────┘
                                                                │
                                                        Next Sprint starts
```
**Rule:** Reviewer Agent runs before Tester. Never start the next sprint until Tester reports 0 failures.

---

## Sprint 0 — Foundation (Day 1)
**Goal:** Repo running, Docker stack healthy, auth working end-to-end.

### Backend
- [ ] `docker-compose up` — MongoDB, Redis, Kafka, MinIO all healthy
- [ ] NestJS app boots, connects to all services
- [ ] `POST /api/auth/register` + `POST /api/auth/login` (JWT)
- [ ] MongoDB schemas: User, Document, Chunk, Conversation, Message
- [ ] `StorageService` — upload buffer to MinIO, signed URL
- [ ] `KafkaService` — producer connects, topics auto-created
- [ ] `RedisService` — embed cache + rate limiter methods

### Frontend
- [ ] Vite + React + TypeScript + Tailwind + shadcn/ui scaffold
- [ ] Axios client with JWT interceptor (attach token, refresh on 401)
- [ ] React Router: `/` (home) and `/chat/:conversationId` routes
- [ ] Login / Register pages (forms + validation)
- [ ] Zustand stores: `authStore`, `documentStore`, `chatStore`

**Exit criteria:** `POST /auth/login` returns token; React app renders at localhost:5173.

---

## Sprint 1 — Document Ingestion Pipeline (Day 2–3)
**Goal:** Upload a PDF, watch it become searchable chunks in MongoDB.

### Backend
- [ ] `POST /api/documents/upload` — multer, S3 upload, MongoDB insert, emit `document.uploaded`
- [ ] `GET /api/documents` — list user's documents with status
- [ ] `DELETE /api/documents/:id` — delete S3 object + MongoDB + chunks
- [ ] `IngestionConsumer` — parse → chunk → emit `document.chunked`
  - PDF parser (pdf-parse, page-aware)
  - DOCX parser (mammoth)
  - Image parser (Claude Vision OCR)
  - Spreadsheet parser (xlsx → CSV)
  - Text/Markdown parser
  - Chunker: sliding window 512 tokens, 64 overlap
- [ ] `EmbeddingConsumer` — batch embed (Voyage AI), Redis cache, emit `document.embedded`
- [ ] `IndexingConsumer` — upsert chunks to MongoDB, update document status → "ready"

### Frontend
- [ ] `DocumentUpload` component — drag-drop zone, multi-file, XHR progress bar
- [ ] `DocumentList` component — cards with status badge (uploading / processing / ready / error)
- [ ] Poll document status every 3s until "ready" (react-query `refetchInterval`)
- [ ] Toast notifications for upload success/error

**Exit criteria:** Upload a PDF → status changes to "ready" within 30s → chunks visible in MongoDB.

---

## Sprint 2 — RAG Chat (Day 4–5)
**Goal:** Ask a question, get a streamed, cited answer from the document.

### Backend
- [ ] `POST /api/conversations` — create conversation, link document IDs
- [ ] `GET /api/conversations` — list user's conversations
- [ ] `GET /api/conversations/:id/messages` — paginated history
- [ ] `POST /api/chat/:conversationId/message` — SSE endpoint
  - Rate limit check (Redis)
  - Embed query (Voyage AI, Redis cache)
  - `$vectorSearch` in MongoDB (top-6, cosine ≥ 0.7)
  - Build prompt with retrieved chunks + conversation history (last 6 turns)
  - Stream Claude response via SSE
  - On finish: persist message + citations to MongoDB
- [ ] LLM response Redis cache (exact-query cache, 1h TTL)

### Frontend
- [ ] `ChatInterface` — SSE `EventSource`, append tokens on `message` events
- [ ] `MessageBubble` — user/assistant styles, streaming cursor animation
- [ ] `MessageInput` — textarea, Shift+Enter newline, Enter sends
- [ ] `CitationCard` — slide-in panel, shows chunk text + page number + score bar
- [ ] Conversation history sidebar (list + new conversation button)
- [ ] Document selector — choose which documents to query against

**Exit criteria:** Ask "What is the main argument in this paper?" → see streamed answer with highlighted source chunks.

---

## Sprint 3 — Polish & Reliability (Day 6–7)
**Goal:** Production-ready UX, error handling, and basic observability.

### Backend
- [ ] Global exception filter — structured error responses
- [ ] Request logging middleware (method, path, duration, userId)
- [ ] `document.failed` Kafka event — update status to "error", log reason
- [ ] Retry logic in embedding consumer (exponential backoff, 3 attempts)
- [ ] `GET /api/health` — checks MongoDB, Redis, Kafka connectivity
- [ ] API rate limiting via `@nestjs/throttler` (20 req/min per user)
- [ ] Swagger docs (`@nestjs/swagger`) at `/api/docs`

### Frontend
- [ ] Loading skeletons for document list and message history
- [ ] Error boundary + user-friendly error states
- [ ] Citation text highlighting — bold matched snippet in source text
- [ ] Mobile-responsive layout (sidebar collapses on small screens)
- [ ] Copy message button, regenerate response button
- [ ] Dark/light mode toggle

**Exit criteria:** App handles network errors gracefully; all API endpoints documented in Swagger.

---

## Sprint 4 — AWS Production Deploy (Week 2)
**Goal:** Swap local Docker services for managed AWS services.

### Infrastructure (Terraform / CDK)
- [ ] S3 bucket for documents
- [ ] MongoDB Atlas cluster (M10+) with Atlas Vector Search index
- [ ] ElastiCache Redis cluster (r7g.large)
- [ ] MSK Kafka cluster (kafka.m5.large, 2 brokers)
- [ ] ECS Fargate service (NestJS API, auto-scaling)
- [ ] CloudFront + S3 for React frontend
- [ ] Secrets Manager for all API keys
- [ ] ALB + HTTPS via ACM

### App changes
- [ ] `.env.production` — swap all endpoints from Docker → AWS
- [ ] ECS task definition + Dockerfile for NestJS
- [ ] GitHub Actions CI/CD: test → build → push ECR → deploy ECS
- [ ] CDN cache headers for static assets

**Exit criteria:** App runs at `https://documind.yourdomain.com` with real AWS backend.

---

## Backlog (Post-launch)
- Multi-user workspaces / teams
- Document collections (group docs into projects)
- Re-rank retrieved chunks (Voyage AI rerank API)
- Citation highlighting directly in PDF viewer (PDF.js)
- Webhook notifications when document processing completes
- Usage analytics dashboard
- Export conversation as PDF/Markdown
