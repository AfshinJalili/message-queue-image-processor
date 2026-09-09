# Message Queue Image Processor

A Kafka image pipeline you can crash, retry, and dead-letter from the browser.

[![MIT License](https://img.shields.io/badge/license-MIT-111827)](LICENSE)
[![CI](https://github.com/AfshinJalili/message-queue-image-processor/actions/workflows/ci.yml/badge.svg)](https://github.com/AfshinJalili/message-queue-image-processor/actions/workflows/ci.yml)
[![Node 24](https://img.shields.io/badge/node-24-3c873a)](package.json)
[![Kafka](https://img.shields.io/badge/kafka-3.9-231f20)](https://kafka.apache.org)

![Partitioned work moving through a queue to workers](apps/web/public/hero.jpg)

Upload an image, get `202` immediately, and watch three NestJS workers consume the job. Same owner stays on one partition so work stays ordered. Fail three times and the message lands in a dead-letter topic.

Built around Hello Interview's [Message Queues in System Design Interviews](https://www.youtube.com/watch?v=1ISRd0bS714). Full spec: [docs/requirements.md](docs/requirements.md).

## Run

Docker with Compose v2. Local Node is optional.

```bash
git clone https://github.com/AfshinJalili/message-queue-image-processor.git
cd message-queue-image-processor
docker compose up --build
```

| Service | URL |
| --- | --- |
| Web UI | http://localhost:5174 |
| API | http://localhost:3000 |
| Kafka UI | http://localhost:18080 |
| MinIO console | http://localhost:9001 |

MinIO login is the local demo pair `minioadmin` / `minioadmin`. Do not expose this stack as-is.

## What it does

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

- The API stores the original, inserts a job row, publishes to Kafka, and returns `202`.
- Workers pull, process with sharp, write results, then commit the offset (ack).
- Same `ownerId` maps to the same partition, so that owner's jobs stay in order. Different owners run in parallel.
- Three attempts with backoff, then the message goes to `image-processing.dlq` and the job is `failed`.

The UI is a lab, not a pretty status page. It contrasts the synchronous design with the queued one, plots jobs on six partition lanes, and shows the three-replica consumer group.

## Scenarios

Pick one per upload:

| Scenario | What you should see |
| --- | --- |
| `normal` | Job completes. |
| `crash-once` | Worker finishes the work, then exits before ack. Kafka redelivers. Idempotency keeps a single WebP object. |
| `always-fail` | Three failures, then DLQ. Inspect the topic in Kafka UI; the job is `failed`. |

Moderation is simulated. Approve or reject per upload. `rejected` is a terminal success state, not a failure.

Upload a batch under one owner to watch per-owner ordering: same partition, sequential processing, interleaved with other owners.

On `crash-once`, the worker writes `<jobId>.webp` before it dies. The job is not marked terminal and the offset is not committed, so a replacement consumer gets the same message and overwrites that object. At-least-once delivery still yields one file.

## Development

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

E2E tests need Compose up:

```bash
npm run test:e2e
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
