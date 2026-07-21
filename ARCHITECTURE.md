# DocuMind — Architecture

## Overview

AI-powered Document Q&A (RAG) system. Users upload documents, ask questions in natural language, and get cited answers streamed in real time.

---

## System Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLIENT (React)                            │
│  DocumentUpload → DocumentList → ChatInterface → CitationPanel      │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ REST + SSE
┌───────────────────────────▼─────────────────────────────────────────┐
│                        NestJS API (:3001)                           │
│                                                                     │
│  AuthModule    UsersModule    DocumentsModule    ChatModule          │
│                                    │                 │              │
│                              IngestionModule    RAGService           │
│                                    │                 │              │
│                              EmbeddingsModule   VectorModule         │
└──────┬────────────┬──────────────┬──────────────────┬───────────────┘
       │            │              │                  │
   ┌───▼───┐  ┌─────▼────┐  ┌─────▼──────┐  ┌───────▼───────┐
   │ Kafka │  │  Redis   │  │  MongoDB   │  │  S3 / MinIO   │
   │ (MSK) │  │(ElastiC.)│  │  + pgvec  │  │  (raw files)  │
   └───────┘  └──────────┘  └────────────┘  └───────────────┘
                                                     │
                                          ┌──────────▼──────────┐
                                          │   Voyage AI API     │
                                          │  (embeddings)       │
                                          │  Anthropic API      │
                                          │  (Claude Q&A +      │
                                          │   image OCR)        │
                                          └─────────────────────┘
```

---

## Module Breakdown

### Backend (NestJS)

| Module | Responsibility |
|--------|---------------|
| `AuthModule` | JWT login/register, guards |
| `UsersModule` | User CRUD, MongoDB schema |
| `DocumentsModule` | File upload to S3, metadata in MongoDB, emit Kafka event |
| `IngestionModule` | Kafka consumer: parse → chunk → embed → index pipeline |
| `EmbeddingsModule` | Voyage AI embeddings with Redis cache (hash-keyed, 24h TTL) |
| `VectorModule` | MongoDB Atlas `$vectorSearch`, insert/query chunks |
| `ChatModule` | RAG orchestration, SSE streaming, conversation history |

### Shared Services

| Service | Responsibility |
|---------|---------------|
| `StorageService` | S3/MinIO upload, signed URL generation, buffer download |
| `KafkaService` | Producer + topic management; consumers created per module |
| `RedisService` | Embedding cache, LLM cache, rate limiting |

---

## Kafka Pipeline

```
document.uploaded
    └─► IngestionConsumer
            ├─ parse (PDF/DOCX/image/sheet/text)
            ├─ chunk (sliding window, 512 tokens, 64 overlap)
            └─ publish document.chunked

document.chunked
    └─► EmbeddingConsumer
            ├─ batch embed via Voyage AI (128 texts/call)
            ├─ cache each embedding in Redis
            └─ publish document.embedded

document.embedded
    └─► IndexingConsumer
            ├─ upsert chunks + vectors into MongoDB
            ├─ update document status → "ready"
            └─ publish document.indexed
```

---

## RAG Query Flow

```
User question
    │
    ├─1─ Embed question (Voyage AI, Redis cache check first)
    ├─2─ $vectorSearch in MongoDB (top-6, cosine ≥ 0.7)
    ├─3─ Build prompt: system + retrieved chunks + conversation history
    ├─4─ Stream Claude response (claude-sonnet-4-6) via SSE
    └─5─ Persist message + citations to MongoDB
```

---

## MongoDB Collections

```
users          { email, passwordHash, createdAt }
documents      { userId, name, mimeType, s3Key, status, pageCount, chunkCount, createdAt }
chunks         { documentId, userId, text, embedding[1024], chunkIndex, pageNumber, metadata }
conversations  { userId, documentIds[], title, createdAt }
messages       { conversationId, role, content, citations[{ chunkId, text, score }], createdAt }
```

### Atlas Vector Search Index (create via Atlas UI or CLI)

```json
{
  "name": "vector_index",
  "type": "vectorSearch",
  "definition": {
    "fields": [{
      "type": "vector",
      "path": "embedding",
      "numDimensions": 1024,
      "similarity": "cosine"
    }, {
      "type": "filter",
      "path": "userId"
    }, {
      "type": "filter",
      "path": "documentId"
    }]
  }
}
```

---

## Redis Key Namespaces

| Pattern | TTL | Purpose |
|---------|-----|---------|
| `embed:{sha256}` | 24h | Cached Voyage embedding |
| `llm:{sha256}` | 1h | Cached LLM response (exact-match queries) |
| `rate:{userId}` | 60s | Rate limit counter |

---

## Frontend (React + Vite)

```
pages/
  HomePage       — document workspace (upload + list)
  ChatPage       — full-screen chat for a conversation

components/
  DocumentUpload — drag-drop, multi-file, upload progress bar
  DocumentCard   — name, status badge, page/chunk count, delete
  ChatInterface  — message list + input + citation panel
  MessageBubble  — user/assistant styling, streaming cursor
  CitationCard   — source chunk text, page number, relevance score

hooks/
  useUpload      — multipart POST, progress via XHR
  useDocuments   — react-query, poll status until "ready"
  useChat        — SSE EventSource, streaming token append, citation parse

stores/
  documentStore  — selected documents for current chat (Zustand)
  chatStore      — conversations, messages (Zustand + persist)
```

---

## AWS Production Mapping (local → cloud)

| Local | AWS |
|-------|-----|
| MinIO | S3 |
| MongoDB (Docker) | MongoDB Atlas |
| Redis (Docker) | ElastiCache |
| Kafka (Docker) | MSK |
| NestJS (local) | ECS Fargate |
| React (local) | CloudFront + S3 |

---

## Environment Variables

See `.env.example` in project root.
