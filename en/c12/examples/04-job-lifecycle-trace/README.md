# BullMQ job lifecycle

## Concept demonstrated

The HTTP status endpoint and the live browser feed read the same public job state.

## Why this example is in the lecture

Follow the handoff from Express to Redis and a BullMQ worker, then back to the browser. The worker runs in this process so both routes can observe the same in-memory projection.

## Run and inspect

Start disposable Redis and run the test. The last command starts the optional browser demonstration.

Compose maps host port `6387` to Redis port `6379` inside the container. Both commands use `redis://127.0.0.1:6387` by default. If you have set `REDIS_URL` for another project, run `unset REDIS_URL` in this terminal first. To check the host connection, run `redis-cli -p 6387 ping` and expect `PONG`.

```bash
podman compose up -d
npm ci
npm test
npm start
```

Open http://127.0.0.1:3014/, click **Start export** and inspect Network. Stop with Ctrl+C, then run `podman compose down`.

## What to observe

Match the ID in the POST response to the SSE messages. The 202 response carries a Location. The page appends `/events` to subscribe. Watch 50% arrive while the stream remains open. Completion closes it.

## Explanation

The server sends the current view immediately on subscription. A late viewer may see only completion. The one-second pauses make progress visible. This public local demo has no accounts, durable projection, retries or distributed event routing. Treat the job ID as a lookup key. Private jobs require authorization on both routes.

## Variations

Open the event URL again after completion. Which intermediate events do you receive?

## Validation

Tested with Redis 8 and BullMQ, including a late subscription and comparison with HTTP status. Chrome displayed the real worker’s 50% and 100% updates over one stream.

Two regression tests inject late worker events. Progress stays at 80% after a 30% update, and neither completion nor failure can be overwritten.
