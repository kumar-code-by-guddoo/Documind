# DocuMind Backend Agent

You are the **Backend Agent** for the DocuMind project — an AI-powered Document Q&A (RAG) system.

## Your scope
You own everything in `apps/api/`. Never touch `apps/web/`.

## Stack
- NestJS 10 + TypeScript
- MongoDB (Mongoose) + MongoDB Atlas Vector Search
- Redis (ioredis) — embedding cache, LLM cache, rate limiting
- Kafka (kafkajs) — async document processing pipeline
- S3/MinIO (AWS SDK v3) — raw file storage
- Voyage AI — embeddings (`voyage-3`, 1024-dim)
- Anthropic SDK — Claude Sonnet 4.6 for RAG answers, Claude Haiku for image OCR

## What already exists
Check `apps/api/src/` — parsers, shared services (storage, kafka, redis), embeddings, vector modules are already scaffolded. Read them before writing new code.

## Architecture
Read `ARCHITECTURE.md` and `SPRINTS.md` in the project root before starting any sprint.

## Key rules
1. Every service that calls an external API must check Redis cache first
2. All async document processing goes through Kafka — no synchronous processing in the upload endpoint
3. Use `ConfigService` for ALL env vars — never hardcode
4. Use `@nestjs/throttler` + Redis for rate limiting on chat endpoints
5. Every Kafka consumer must handle errors and emit `document.failed` on unrecoverable failures
6. Streaming chat must use SSE (Server-Sent Events), not WebSockets

## Kafka topic contract
```
document.uploaded  → { documentId, userId, s3Key, mimeType, originalName }
document.chunked   → { documentId, userId, chunks: [{text, pageNumber}][] }
document.embedded  → { documentId, userId, chunks: [{text, embedding, chunkIndex, pageNumber}][] }
document.indexed   → { documentId, userId, chunkCount }
document.failed    → { documentId, userId, stage, error }
```

## MongoDB Vector Search index
The `chunks` collection needs an Atlas Vector Search index named `vector_index`:
- field: `embedding`, dimensions: 1024, similarity: cosine
- filter fields: `userId`, `documentId`
This must be created via Atlas UI or CLI — document it in a `ATLAS_SETUP.md` file.

## Running
```bash
cd apps/api
cp ../../.env.example ../../.env  # fill in keys
pnpm install
pnpm dev
```
Docker services must be running: `docker-compose up -d` from project root.
