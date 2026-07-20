# Requirements — Message Queue Image Processor

Educational demo of message-queue concepts applied to an async image upload/processing service.
Concepts sourced from Hello Interview's ["Message Queues in System Design Interviews"](https://www.youtube.com/watch?v=1ISRd0bS714) ([Excalidraw](https://link.excalidraw.com/l/56zGeHiLyKZ/47SJUcqLNbg)).

## Source concepts

### Motivating problem
Naive design: `client → server → database`, server synchronously runs resize (~2s), filter (~2s), content moderation (~2s) → response 6s later.
Failure modes: slow responses; server crash mid-pipeline loses work; concurrent upload spikes overload the server.
Fix: `client → lightweight API → message queue → workers → database`; API responds immediately, workers pull jobs.

### What a message queue is
- Producer "send & forget" → queue → consumers "pull & process".
- Ack lifecycle: consume → do the work → ack; queue removes message only on ack.
- Crash before ack → message redelivered to another consumer (duplicate work possible).
- Delivery guarantees: at-least-once (may deliver twice), at-most-once (may never arrive), exactly-once (not practically achievable end-to-end).

### When to use a queue
Async work, bursty traffic, decoupling, reliability. Anti-pattern: synchronous workloads with strict latency requirements.

### Deep dives (six concepts)
1. **Throughput / scaling** — partition the topic; consumer group members share partitions; one consumer may own several partitions.
2. **Ordering** — key messages (e.g. `accountId`); same key → same partition → processed in order by one consumer.
3. **Failed messages** — retry N times, then dead-letter queue.
4. **Redelivery / at-least-once** — crash before ack redelivers; consumers must be idempotent.
5. **Backpressure** — queue signals producers to stop when overwhelmed.
6. **Durability** — replication of the queue.

## Phase 1 (this implementation)

Covers concepts 1–4 plus the core async flow. Explicitly demonstrates:
async processing, at-least-once delivery with redelivery, ack (offset commit) semantics, keyed partition ordering, consumer-group scaling, bounded retries with DLQ.

### Architecture
- Monorepo (npm workspaces): `apps/api` (NestJS), `apps/worker` (NestJS standalone), `apps/web` (React + Vite, plain CSS), `packages/contracts` (shared types).
- Kafka single-node KRaft, topic `image-jobs` with 6 partitions, DLQ topic `image-processing.dlq`.
- KafkaJS used directly in Nest providers; manual offset commits.
- PostgreSQL (TypeORM + migrations) for job state; MinIO (private buckets) for binaries.
- 3 worker replicas in one consumer group; each processes complete jobs (resize → filter → moderation).
- Kafka UI included for inspecting topics, partitions, consumer groups, lag, DLQ.
- Everything runs with a single `docker compose up --build`. No cloud deployment.

### Functional requirements
- `POST /images`: multipart upload (JPEG/PNG/WebP, ≤10 MB, pixel-count limit, signature-validated). Stores original in MinIO, inserts job row, publishes Kafka event keyed by `ownerId`, returns `202` + job id only after all three succeed (compensation on publish failure; transactional outbox is a documented limitation, not implemented).
- `GET /images/:id`: job status, attempts, partition/offset, worker id, timeline, presigned original/processed URLs.
- Processing pipeline (sharp): auto-orient → resize within 1280×1280 without upscaling → grayscale → WebP output. Moderation is simulated (deterministic, selectable approve/reject) and clearly labeled as such.
- Job states: `queued → processing → completed | failed | rejected`. Moderation rejection is a terminal success state (`rejected`), not a failure; no processed URL is exposed.
- Identity: no auth. Web UI generates an `ownerId` UUID persisted in `localStorage`; API uses it as the Kafka message key.
- Retry policy: max 3 attempts, backoff 1s then 2s, in-worker (order-preserving). After the 3rd failure: publish event + error metadata to DLQ, mark job `failed`, commit offset.
- Idempotency: deterministic object keys + persisted attempt counts; redelivered jobs do not duplicate output.
- Failure-scenario selector per upload: `normal`, `crash-once` (worker exits after work, before ack → redelivery), `always-fail` (exhausts retries → DLQ).
- Web UI: single page — multi-file upload (sequential, same `ownerId`, demonstrates ordering), scenario + moderation selectors, per-job card with status polled every 1s (no WebSockets), partition/offset/worker/attempts/timeline, previews, failure/DLQ state.
- Observability: structured logs with job id, owner id, topic, partition, offset, worker id, attempt, outcome. No metrics/tracing.

### Verification
- Unit tests: partition keying, image pipeline, retry/DLQ logic, idempotency.
- Compose-backed E2E: normal upload completes; crash-before-ack redelivers and completes exactly one output; always-fail lands in DLQ with job `failed`.
- Quality gates: lint, typecheck, tests, production builds. GitHub Actions on PRs. No deployment workflow.

## Phase 2 (deferred — all six concepts covered eventually)
- **Backpressure** — bounded queue pressure, producer pause/slowdown signaling.
- **Replication / durability** — multi-broker Kafka, replication factor > 1, broker-failure demo.
- Transactional outbox for producer-side atomicity.
- At-most-once / exactly-once discussion stays documentation-only.
