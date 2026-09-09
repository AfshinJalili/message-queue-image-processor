# Contributing

Issues and pull requests are welcome. Keep changes focused on one behavior.

## Setup

The Compose stack is the source of truth for local ports and credentials. Defaults live in `.env.example`.

```bash
docker compose up --build
```

For lint, unit tests, and typecheck without Docker:

```bash
npm ci
```

Node 24+.

## Checks

Run what you touched. Before a PR, run the cheap gates:

```bash
npm run lint
npm run typecheck
npm test
```

If you change Kafka consumption, retries, DLQ, idempotency, or the upload path, also run e2e with Compose up:

```bash
npm run test:e2e
```

CI on `main` and pull requests runs lint, typecheck, unit tests, a production build, and Compose e2e.

## Pull requests

- Prefer a short why in the description over a file list.
- Do not commit `.env`, `node_modules`, or Compose volumes.
- Match the existing TypeScript and Nest style. No drive-by refactors.
