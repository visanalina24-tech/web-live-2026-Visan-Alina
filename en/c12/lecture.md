# Lecture 12 — Realtime Communication and Asynchronous Work

> Planned duration: 96 minutes  
> Format: three concept blocks, eight worked examples, and three retrieval intermezzos

## Learning outcomes

By the end of this lecture, you should be able to compare polling, SSE, and WebSockets; accept and track queued jobs; deliver results to the correct client; and handle reply matching, timeout, cancellation, and cleanup.

## Session map

| Segment | Time | Focus |
| --- | ---: | --- |
| Opening lifetime question | 0–7 min | Acceptance differs from completion |
| Concept block 1 | 7–30 min | Polling, SSE, WebSockets, identity |
| Intermezzo 1 | 30–34 min | Transport/lifecycle checks |
| Concept block 2 | 34–58 min | 202, queues, workers, projections |
| Intermezzo 2 | 58–62 min | Job-contract checks |
| Concept block 3 | 62–83 min | Correlation and dispatcher cleanup |
| Intermezzo 3 | 83–87 min | Pending-state checks |
| Synthesis | 87–96 min | Acceptance, execution, reply, cleanup |

> When a command starts a persistent server (`npm start`, `npm run dev`, or `node server.mjs`), leave it running and use another terminal for tests/builds. For an example with an API and Vite, run them in separate terminals; stop servers with Ctrl+C when finished.

## Accept an export now and deliver its result later

A report export may take longer than you want an HTTP request to wait. Follow it in separate steps: validate the request, put a job in a queue, return an ID, execute the job, and deliver progress or the result to the correct user.

You will compare polling, server-sent events, and WebSockets for receiving updates. Then you will match replies to requests and remove timers, listeners, and pending entries when work finishes or fails. Accepting a request and completing its work are different events.

## Concept block 1 — choosing transport and owning connections

### 1. A request receives one final HTTP response

Ordinary request/response works well when the result is ready soon. HTTP also supports streaming responses, including SSE; it is not limited to a single short body. For a long-running job, you can return acceptance now and provide progress through later polling requests or a separate update stream.

### 2. Polling asks repeatedly

Polling is simple, reconnect-friendly, and appropriate for infrequent updates. Cost and observation delay depend on interval.

### 3. Worked example — polling versus push timeline

Run [polling versus push timeline](examples/01-polling-vs-push-timeline/):

```bash
cd lectures/12-realtime-async-work/en/examples/01-polling-vs-push-timeline
npm ci
npm start
```

Open http://127.0.0.1:3000/ and watch the counters for ten seconds without clicking. Short polling repeats even when nothing changes. Long polling starts at two requests because the first reads the current state and the second waits. After ten idle seconds the server returns 204 and the browser asks again.

Choose a five-second interval. Click **Change server state** twice before the next poll. Which panel can skip a revision even though the status ends where it started? Compare the version numbers and timestamped log. Repeat at 0.5 seconds and compare the number of requests.

Stop the server with Ctrl+C before starting another example on port 3000.

#### Worked trace — what if the server waits?

With **long polling**, the browser sends a request and the server waits for an update or a timeout before replying. The browser immediately asks again. At second 13, a client polling every ten seconds would still be waiting for its next scheduled check at second 20.

Follow the [BOSH exchange](examples/01-polling-vs-push-timeline/bosh.md). **Bidirectional-streams Over Synchronous HTTP (BOSH)** builds a two-way session over HTTP. The client can carry outgoing messages in POST bodies and receive incoming messages in responses. Here it sends empty requests to listen. Track the same session (`sid`) across three requests (`rid`). Cover the last two rows. Does the empty response at second 12 mean the export finished? It only means the wait expired. Request 8403 picks up completion one second later.

### 4. Receive a one-way update stream with SSE

**Server-Sent Events (SSE)** send events from server to browser over a long-lived HTTP response. Browser code can use `EventSource` to receive them while sending commands through ordinary HTTP requests. This fits progress and notifications when you do not need a two-way message channel.

Run [EventSource progress](examples/01b-eventsource-progress/) with `npm ci` and `npm start` in its directory. Open the printed URL with DevTools recording. How many HTTP responses carry the three updates? Select `/events` in Network and inspect EventStream.

Follow one update from `server.mjs` to `index.html`. The server sets `Content-Type: text/event-stream` and writes the following lines followed by a blank line.

```text
event: progress
data: 50

```

The blank line ends one event. The response stays open. `new EventSource("/events")` opens the stream, and `addEventListener("progress", show)` passes the string `"50"` in `event.data`. A listener for `message` alone would miss these named events. At 100%, the `completed` handler calls `source.close()`. Otherwise the browser can reconnect when the stream ends and start this simulation again.

#### Who owns the connection when ten widgets mount?

Open the [shared dashboard](examples/01b-eventsource-progress/README.md#shared-dashboard) in two tabs, A and B. Give this part of the demo three minutes. Each tab represents a separate viewer. Predict how many streams appear in Network. The page opens **one EventSource per tab**. All ten widgets consume updates from it. The same ownership model works with a WebSocket.

Click **+1** on widget 7 in B. Why should anything happen in A when A has no pending request?

1. B sends a POST. The server increments the shared counter and sends both tabs a `changed` event such as `{"id":7,"value":1}`. Both use the server value, so B counts the click once.
2. In [board.html](examples/01b-eventsource-progress/board.html), `apply` updates `latest` by ID and calls only the matching renderer in `views`. Check the render counts in A. Nine stay unchanged. The ID selects an entity. A request ID would select a waiting caller.
3. Hide 7 in A and click again in B. Removing a widget unregisters its renderer. The page still receives updates. Restore 7 and it reads the current value immediately. Leaving the page closes the stream. A new subscription starts with a snapshot to recover current values after a gap.

#### Worked example 01c — give the stream an owner in React

Run `npm ci` and `npm start` in [01c-react-redux-stream](examples/01c-react-redux-stream/). Open the printed address in two browser tabs. Use the same three-minute experiment as 01b. For the live session, show the dashboard once in React and use the two maps in 01b for comparison.

React Redux’s `Provider` already uses context to give descendants access to the store. Widgets need a value and a way to send a command. They never call `source.close()`, so there is no need to expose the connection through a second context. Mount one `BoardStream` inside the provider, above any routes that share the feed. Its effect opens the stream and closes it on unmount. Mounting that effect in each widget would open ten streams even with a shared store.

Follow a click in B through A’s code.

```jsx
// BoardStream
source.addEventListener("changed", event => dispatch(changed(JSON.parse(event.data))));

// Widget
const value = useSelector(state => state.widgets.byId[id]);
```

The reducer writes the server value at key 7. Nine selectors still return the same numbers. Check the render counts. Now contrast **Hide / show 7** with **Pause stream**. Hiding removes one subscription while Redux keeps receiving changes. Pausing unmounts the stream owner and freezes incoming updates for the entire tab. Resume to replace cached values with a fresh snapshot.

### 5. Use WebSockets for messages in both directions

A **WebSocket** connection lets either endpoint send messages after the connection is established, commonly through an HTTP upgrade. You must authenticate that connection and validate its messages. A heartbeat checks whether the peer is still reachable; backpressure handles messages arriving faster than they can be sent or processed. You also need reconnection and cleanup rules.

### 6. Choose from required behavior

Do not choose WebSockets for novelty. Compare update frequency, direction, latency, reconnect/replay, infrastructure, and client support.

### 7. A socket is transient

Connection existence is not durable user identity. Authenticate through trusted session/token policy and validate every message.

### 8. Index connections by user and connection ID

A **connection registry** is a map from an identity to a socket. Use a compound key such as `(principalId, connectionId)` so two users can both name a tab `browser` without sharing a registry entry. A connection ID identifies a connection within the user scope; it does not prove who the user is.

### 9. Do not let an old close event remove the new socket

Suppose socket A is replaced by B under the same registry key. A may emit its close event after B has been stored. In A's cleanup, compare the stored socket with A and remove the entry only if they are still the same. Otherwise the cleanup would disconnect the replacement logically.

### 10. Worked example — connection registry trace

Run [connection registry trace](examples/02-connection-registry-trace/):

```bash
cd lectures/12-realtime-async-work/en/examples/02-connection-registry-trace
npm ci
npm start
```

Open http://127.0.0.1:3000/ in one tab. Send a message from `bob:desktop` to `alice:desktop`. Which of the three inboxes changes? Alice’s mobile shares her user ID and Bob’s desktop shares the connection name. Only one socket matches both.

Click **Reconnect** on Alice’s desktop. Watch its socket number change and the old socket close with code 4001. Send again. Compare the socket numbers on the two messages. Now disconnect Alice’s desktop, send to it and inspect the offline entry. Switch the destination to `alice:mobile` and try again.

The local demo simulates identity. Opening a second tab registers the same three keys and replaces the first tab’s sockets.

### 11. Delivery must be targeted

Never broadcast private results because correlation is difficult. Verify connection ownership from trusted HTTP/WebSocket identity.

The dashboards in 01b and 01c are public. For private dashboards, the server must restrict delivery to authorized viewers. On account changes, close the old stream and clear cached values before subscribing again. Filtering by widget ID in the browser only controls rendering.

### 12. Decide how several server processes find a connection

A map in process A is invisible to process B. If an HTTP request arrives at B while the user's socket is held by A, B needs a way to route the result to A. A shared messaging service or a deliberate connection-routing design can solve this; the single-process example does not implement distributed delivery.

## Intermezzo 1 — transport and connection lifecycle

Answer the `u12-i1-` questions in [intermezzo.gift](intermezzo.gift). Take four minutes. Compare polling with SSE, identify who owns the dashboard stream and explain safe socket replacement.

## Concept block 2 — accepted jobs, queues, workers, and projections

### 13. `202 Accepted` is not success completion

It means responsibility for later processing was accepted. Return an opaque job/request ID and usually a status location/channel.

### 14. Enqueue before accepting

Validate, authorize, create minimal job data, await `queue.add`, then return `202`. Queue failure must not produce false acceptance.

### 15. Worked example — accepted job contract

Run [accepted job contract](examples/03-accepted-job-contract/):

```bash
cd lectures/12-realtime-async-work/en/examples/03-accepted-job-contract
npm ci
npm start
```

Open http://127.0.0.1:3015/ and submit an export. The server returns `202 Accepted` as soon as the queue accepts the job. Follow the `Location` link. The job stays `queued` here. In Example 04, a worker executes the job and the browser receives progress and completion events through SSE.

Enable **Simulate queue failure** and submit again. Compare the timeline and response headers. A 503 carries no job ID or Location.

### 16. Follow a job through queue and worker

A **job** is a stored description of work. The **producer** adds it to a **queue**, and a **worker** takes it for execution. BullMQ is the queue library here; Redis is the separate data service it uses to store queue state.

1. The HTTP route validates and authorizes the export request.
2. It awaits `queue.add` and returns `202` with the job ID after acceptance.
3. The worker executes the export and reports progress.
4. Completion or failure updates the status exposed to the owner.
5. A later status request or event lets the client observe that outcome.

The worker processes job data; it does not keep the original HTTP response open.

### 17. Job payloads should be minimal

Include identifiers and required inputs—not cookies, bearer tokens, secrets, or full user profiles.

### 18. Workers own processing, not HTTP

A worker accepts job data and returns a result. It should not import route handlers or attempt to write an HTTP response.

### 19. Make repeated execution safe where required

A retry runs work again after failure or uncertainty. If a worker sent an email and crashed before recording completion, a retry might send it twice. **Idempotency** means repeated execution has the same intended effect as one execution; use a suitable key or transactional rule where the business action requires it. A queue does not by itself guarantee exactly-once business effects.

### 20. Expose a small public job status

A **projection** is the view of internal events that you choose to expose: for example, job ID, owner, `queued`/`active`/`completed`/`failed`, progress, and a safe result or error. Clients do not need Redis records or BullMQ's internal fields. Filter status and events by the authenticated owner.

### 21. Keep progress from moving backward

**Monotonic progress** never decreases: ignore a late 30% event after 80%. A **terminal state** ends the job's current lifecycle, such as completed or failed. Do not let a late active/progress event reopen that terminal state. These rules make delayed or duplicate events safe for the UI.

### 22. Worked example — BullMQ job lifecycle

Run [BullMQ job lifecycle](examples/04-job-lifecycle-trace/):

```bash
cd lectures/12-realtime-async-work/en/examples/04-job-lifecycle-trace
podman compose up -d
npm ci
npm test
```

The first test runs a Redis-backed job. Two more tests inject worker events out of order. Predict what happens after 80% followed by 30%, or completion followed by failure. The same guard protects the HTTP view and the SSE stream.

**Optional browser demonstration.** Leave Redis running. Run `npm start`, open http://127.0.0.1:3014/ and start an export. Match the ID in the 202 response to the stream’s ID. At 50%, the job can still fail. Wait for a terminal state. A late subscription receives the current snapshot. Stop the application with Ctrl+C.

After the tests and any browser demonstration, run `podman compose down`.

### 23. Owner scope protects results

Examples 03 and 04 expose public demonstration jobs. A job ID identifies a record. In a private application, verify the authenticated owner on both the status and stream routes before returning any data.

Unknown or other-owner job IDs should be concealed according to policy. Public failures must not reveal Redis errors, stacks, or internal paths.

### 24. Close queues, workers, and Redis clients

Hanging tests often expose real lifecycle leaks. Cleanup is part of correctness.

## Intermezzo 2 — queue and job contracts

Answer the `u12-i2-` questions in [intermezzo.gift](intermezzo.gift). Take four minutes. Separate job acceptance, progress, completion, and late events.

## Concept block 3 — request/result correlation

**Which state should a message change?** Suppose the same browser tab shows ten counters, an export and two outstanding calculations. Decide where each incoming message belongs before touching the UI.

| Message | Lookup | What survives delivery? |
| --- | --- | --- |
| Another viewer changes widget 7 in 01c | Entity ID → Redux value | The subscription stays active for future changes. |
| Job 7 reaches 50% in 04 | Job ID → progress view | The job remains active. |
| Calculation r2 completes in 05a | Request ID and expected type → caller | r2 leaves the pending map. r1 still waits. |

A shared connection can carry several message types. A widget update may arrive with no local request. Treating every message as a reply would lose that update. An ID alone also cannot tell you whether a viewer is authorized.

### 25. Match each reply to its original request

A **dispatcher** offers a request method that returns a promise and matches later replies to it. Assign a request ID such as r1 or r2 and include it in the reply protocol. If r2 arrives before r1, use the ID to choose its caller's promise; never assume arrival order equals request order.

### 26. Register the pending request before sending

Create the pending entry, timer, and necessary message subscription before calling `send`. An injected/local test transport can call back synchronously; a real WebSocket delivers message events asynchronously. Preparing state first handles both and avoids losing a reply in the test or a later adapter with different timing.

### 27. Remove the resources for every finished request

A **pending map** stores requests still waiting for a result. Each entry contains its resolve/reject functions, timeout, and abort cleanup. **Settling** a promise means resolving or rejecting it. On success, failure, timeout, or cancellation: remove the entry, clear its timer/listener, and settle once. A duplicate reply then has no pending entry to change.

### 28. Correlation selects the promise

Concurrent replies may arrive in reverse order; request ID, not position, determines settlement.

### 29. Worked example 05a — why does 70 arrive first?

Run the [WebSocket dispatcher](examples/05a-correlated-dispatcher/) and spend three minutes comparing the tables.

```bash
cd lectures/12-realtime-async-work/en/examples/05a-correlated-dispatcher
npm ci
npm start
```

Open http://127.0.0.1:3016/ and click **Send three concurrent requests**. The server takes 5, 1 and 3 seconds respectively. Watch the pending count fall from three to zero. On the first run, r2 returns 70, r3 returns 110 and r1 returns 30. Which row changes first?

The WebSocket log records arrival order. The results table keeps each caller in its original row. The dispatcher checks the ID and expected reply type before resolving a promise. Once all three finish, `Promise.all` returns `[30, 70, 110]` in input order.

What happens if r1 never arrives and the socket stays open?

### 30. Failure has many terminal paths

Remote failure, send failure, timeout, abort, transport close, and disposal all reject through stable public errors and clean pending state.

#### Worked example 05b — is the caller still waiting?

Run `npm ci` and `npm start` in [the request lifecycle demo](examples/05b-request-lifecycle/). Spend three minutes comparing timeout and cancellation.

Open http://127.0.0.1:3017/ and send a request. The client times out after three seconds. Watch the pending count, timer and abort listener drop to zero. At five seconds the real WebSocket reply appears in the timeline. Why does the outcome stay `timeout`?

Send again and cancel immediately. The client releases the same resources and the server still replies. Local cancellation ends the wait. Stopping remote work would require a separate command.

An empty pending map alone cannot prove cleanup. Inspect the timer cancellation and the signal’s listener count separately. The test drives six outcomes through one request. A connection close affects every pending request. Disposing the dispatcher additionally removes its shared transport subscriptions and prevents future dispatch.

### 31. Timeout is not remote cancellation

The caller stops waiting unless the protocol has an explicit cancellation command. Late results must be safe to ignore.

### 32. Transport close rejects all pending work

No promise should remain unresolved after the shared channel becomes unusable.

### 33. Dispose the dispatcher safely, even if called twice

**Disposal** shuts down this dispatcher: reject pending requests, clear their timers and abort listeners, remove shared transport subscriptions, and prevent new requests. Calling disposal a second time should have no additional effect. This is different from cancelling one request, which should leave other pending requests usable.

### 34. Instrument lifecycle counts

Verify pending entries, listeners, timers, sockets, queue clients, and workers return to zero/closed after success and every failure.

## Intermezzo 3 — dispatcher cleanup

Answer the `u12-i3-` questions in [intermezzo.gift](intermezzo.gift). Take four minutes. Explain why the test adapter can reply during send, how the dispatcher checks the ID and type, and what a local timeout does.

## Synthesis

```text
HTTP command → validate/authorize → enqueue → 202 + correlation ID
→ worker progress/result → owner-scoped event channel
→ dispatcher selects pending promise → settle once → cleanup
```

## Common failure modes

- Holding HTTP open indefinitely.
- Claiming completion at enqueue.
- Returning 202 before enqueue succeeds.
- Treating socket as identity.
- Registry keyed only by caller-controlled ID.
- Old close deleting replacement.
- Broadcasting private results.
- Correlation installed after send.
- Arrival-order promise resolution.
- Missing timeout/abort/close/disposal cleanup.
- Regressing terminal job state.
- Secrets in job payloads.
- Claiming exactly-once without evidence.
- Tests that fake Redis while claiming BullMQ integration.

## Relation to the tutorial

The synthesis combines mechanisms you will study in separate projects. Start the [95-minute tutorial](../../../tutorials/12-realtime-async-work/en/README.md) with **Project 3**. The client creates the request ID before sending. Use the supplied transport and keep the dispatcher independent of React. A synchronous test reply can arrive inside send. Trace why registration must already exist.

Then inspect **Project 1**. Here the server issues the ID in the HTTP acceptance response. Trace the authenticated principal and registered connection that may receive the WebSocket result. **Project 2** is optional. Its HTTP status endpoint and owner-specific event sink stop before the browser streaming step shown in 04.

## AI-assisted development considerations

Require acceptance/completion timelines, trusted identity, envelopes, terminal paths, and cleanup invariants before editing. Reject broadcasts, global current sockets, raw errors, premature 202, secret-bearing jobs, missing transaction/idempotency reasoning, and reliability claims without Redis/integration evidence.

## References

- Course migration map, Unit 12.
- MDN WebSocket and server-sent events documentation.
- HTTP semantics for `202 Accepted`.
- BullMQ Queue/Worker and Redis lifecycle documentation.
