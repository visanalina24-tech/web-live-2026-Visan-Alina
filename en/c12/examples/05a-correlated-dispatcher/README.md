# 05a — Concurrent requests on one WebSocket

## Concept demonstrated

A request ID selects a caller. The reply type confirms that this message can finish the request.

## Why this example is in the lecture

The [browser](client.mjs) and console share a dispatcher. The [calculation server](server.mjs) delays each reply independently so you can follow one caller at a time.

## Run and inspect

Run `npm ci`, then `npm start`. Stop with Ctrl+C.

## What to observe

Open http://127.0.0.1:3016/ and click **Send three concurrent requests**. The server takes 5, 1 and 3 seconds respectively. Watch the pending count fall from three to zero. On the first run, r2 returns 70, r3 returns 110 and r1 returns 30. Which row changes first?

The WebSocket log records arrival order. The results table keeps each caller in its original row. The dispatcher checks the ID and expected reply type before resolving a promise. Once all three finish, `Promise.all` returns `[30, 70, 110]` in input order.

Use the form to send individual sums with durations from 0 to 10 seconds. Send a slow request followed by a fast one. The Promise.all display belongs to the three-request preset.

## Console trace

Run `npm run trace` for two echo requests and `npm test` to check the trace. Read each arrival as [ID, pending count after delivery]. Expect `[r2, 1]` then `[r1, 0]`. The results remain `[10, 20]` because Promise.all preserves input order.

## Explanation

Trace [request and reply](ws-dispatcher.mjs) beside the [two-message server](console-demo.mjs). An unknown ID or unexpected type cannot select a caller. This controlled peer sends valid JSON and successful replies. A missing reply on an open socket would wait indefinitely. Continue with [05b](../05b-request-lifecycle/) for deadlines and cancellation.

## Variations

Predict the trace if the server sends r2 twice before r1.

## Validation

Verified reversed arrivals, remaining map size and result order over a real local WebSocket.

Chrome checks covered the pending counts, reply order, ordered results, a custom sum and a second batch on the same connection.

A matching ID with the wrong reply type leaves the sum pending until the expected reply arrives.
