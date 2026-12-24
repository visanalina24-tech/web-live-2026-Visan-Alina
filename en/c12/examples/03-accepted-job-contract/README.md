# Lecture Example — Accepted job contract

## Concept demonstrated

`202 Accepted` follows successful enqueue, identifies later status, and does not claim that work completed.

## Why this example is in the lecture

An Express endpoint awaits an injected queue adapter before emitting the actual HTTP response.

## What to observe

- Enqueue is awaited before the response exists.
- `Location` identifies status by opaque job ID.
- The public state is `queued`, not `completed`.
- Enqueue failure produces no false acceptance.

## Run / inspect

```bash
npm ci
npm start
```

Open http://127.0.0.1:3015/ and submit an export. The server returns `202 Accepted` as soon as the queue accepts the job. Follow the `Location` link. The job stays `queued` here. In Example 04, a worker executes the job and the browser receives progress and completion events through SSE.

Enable **Simulate queue failure** and submit again. Compare the timeline and response headers. A 503 carries no job ID or Location.

Stop with Ctrl+C. Accepted jobs live in memory until restart.

## Validation

Run `npm test` to check acceptance, status lookup and failure.
