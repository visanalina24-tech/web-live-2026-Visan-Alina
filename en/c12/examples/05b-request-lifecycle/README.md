# 05b — Which event finishes the request?

## Concept demonstrated

One request owns one timer and one abort listener. The first terminal event releases both.

## Why this example is in the lecture

05a asks which request a reply belongs to. Here you decide whether that request can still accept a result. Only one request can be pending at a time.

## Run and inspect

Run `npm ci` and `npm start`. Stop with Ctrl+C. The original console trace remains available through `npm run trace`.

## What to observe

Open http://127.0.0.1:3017/ and send a request. The client times out after three seconds. Watch the pending count, timer and abort listener drop to zero. At five seconds the real WebSocket reply appears in the timeline. Why does the outcome stay `timeout`?

Send again and cancel immediately. The client releases the same resources and the server still replies. Local cancellation ends the wait. Stopping remote work would require a separate command.

## Variations

| Server delay | Timeout | Action after sending | Outcome |
| --- | --- | --- | --- |
| 1 s | 3 s | Wait for success | completed |
| 1 s | 3 s | Wait with Failure selected | failed |
| 5 s | 3 s | Wait | timeout |
| 5 s | 3 s | Cancel immediately | aborted |
| 5 s | 3 s | Disconnect immediately | closed |
| 5 s | 3 s | Dispose immediately | disposed |

Reset after disconnect or disposal. Try sending a second request just after the first times out. Check which ID the late reply carries.

## Explanation

[The shared lifecycle](request-lifecycle.mjs) accepts the first terminal event. The browser reports the timer handle and abort subscription tracked by that request. [The browser client](client.mjs) removes the dispatcher’s subscriptions on disposal and blocks new sends. A separate observer still logs incoming frames on the open socket. Disconnect closes the transport itself.

## Validation

Run `npm test`. Node checks timer cancellation, counts actual signal listeners and verifies that a second outcome cannot win. Chrome checks covered all six outcomes, reset and a late reply during a newer request.
