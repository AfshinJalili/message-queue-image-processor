# Message Queue Image Processor

Async image upload/processing pipeline demonstrating core message-queue concepts with Kafka: keyed partition ordering, consumer groups, ack semantics, at-least-once redelivery, bounded retries, and a dead-letter queue.

Concepts based on Hello Interview's ["Message Queues in System Design Interviews"](https://www.youtube.com/watch?v=1ISRd0bS714). Full spec: [docs/requirements.md](docs/requirements.md).

## Architecture

```
web (React) ──► api (NestJS) ──► MinIO (originals)
                    │                 ▲
                    ├──► Postgres ◄───┤
                    ▼                 │
        Kafka: image-jobs (6 partitions, keyed by ownerId)
                    │
        consumer group: 3 × worker (NestJS)
        resize → grayscale → simulated moderation
                    │
     failure ×3 ──► image-processing.dlq
```

- API stores the original in MinIO, inserts a job row, publishes to Kafka, returns `202` immediately.
- Workers pull jobs, process with sharp, write results back to MinIO/Postgres, then commit the offset (ack).
- Same `ownerId` → same partition → per-owner ordering; different owners process in parallel.
- 3 attempts with backoff, then the message goes to the DLQ and the job is marked `failed`.

The web app is a teaching surface rather than a status dashboard: it contrasts the synchronous and
queued designs, walks through the ack lifecycle, plots observed jobs in six partition lanes, names
the three-replica consumer group, and compares upload order with completion order.

## Run

```bash
docker compose up --build
```

| Service   | URL                    |
|-----------|------------------------|
| Web UI    | http://localhost:5174  |
| API       | http://localhost:3000  |
| Kafka UI  | http://localhost:18080 |
| MinIO console | http://localhost:9001 (minioadmin/minioadmin) |

## Demo scenarios

Pick a failure scenario per upload in the web UI:

- **normal** — happy path, job completes.
- **crash-once** — worker exits after doing the work but before ack; Kafka redelivers to another worker; idempotency prevents duplicate output.
- **always-fail** — every attempt fails; after 3 attempts the message lands in `image-processing.dlq` (inspect in Kafka UI) and the job is `failed`.

Moderation is simulated: choose approve/reject per upload. Rejection is a terminal `rejected` state, not a failure.

Upload several images in one batch to watch per-owner ordering: same partition, sequential processing, interleaved with other owners.

For `crash-once`, processing and simulated moderation finish and the deterministic WebP object is
written before the process exits. The job is not marked terminal and the Kafka offset is not
committed, so the replacement consumer receives it again. Replaying overwrites `<jobId>.webp`,
which is why at-least-once delivery still produces exactly one object.

## Development

```bash
npm install
npm run lint
npm run typecheck
npm run test
npm run build
```

E2E tests (compose must be up): `npm run test:e2e -w apps/api`
