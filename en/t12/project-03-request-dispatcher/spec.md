# Exercise Specification — Correlated Request Dispatcher

## Unit

Unit 12 — Realtime Communication and Asynchronous Work

## Learning objective

Implement a dispatcher that returns a promise for each sent request and settles it from the matching reply. Handle errors, timeout, cancellation, connection closure, and disposal without leaving pending requests or listeners.

## Why this exercise exists

Once asynchronous replies arrive on a shared channel, scattering `requestId` maps and event listeners through UI code creates leaks and race bugs. A small dispatcher makes ownership and terminal-state semantics independently testable.

## Prerequisites

- Promises, events, `AbortSignal`, timers, WebSocket message shapes, and the idea of matching a later reply to a request ID. Projects 1–2 provide related examples but are not required completed work.

## Starting context

You have received a framework-free ESM client library with:

- supplied transport adapters exposing `send(command)` and message/close subscriptions: a deterministic fake for unit tests and a real WebSocket adapter plus demo server for integration;
- supplied opaque ID source, injected clock/timer functions, safe public error mapper, and example consumer;
- incomplete `src/request-dispatcher.mjs`, exporting `createRequestDispatcher({ transport, nextId, timers, defaultTimeoutMs })`;
- tests for concurrent out-of-order replies, remote failure, unknown/duplicate events, timeout, abort, transport close, send failure, disposal, and instance isolation.

## Your task

Implement a dispatcher that returns a promise for each sent request and settles it from the matching reply. Handle errors, timeout, cancellation, connection closure, and disposal without leaving pending requests or listeners.

Work in the supplied `student/` project. Change only `src/request-dispatcher.mjs`. The detailed requirements specify the cases, data shapes, and restrictions you must preserve. Use the supplied tests and startup instructions to check your work.

## Required behavior

- `dispatch(type, payload, { timeoutMs, signal } = {})` validates a nonblank type, rejects already-aborted signals without sending, creates a unique request ID, installs pending state before synchronous transport callbacks can fire, and sends `{ type, requestId, payload }`.
- A matching `*.completed` message resolves only that promise with `message.result`; matching `*.failed` rejects with a stable mapped public error. Unknown, malformed, or duplicate/late messages are ignored safely.
- Each terminal path—success, remote failure, synchronous/asynchronous send failure, timeout, abort, transport close, or dispatcher disposal—settles once and removes its timer, abort listener, and pending entry.
- Timeout is positive and bounded; it rejects with stable `request_timeout`. Abort rejects with `request_aborted`; transport closure rejects all pending requests with `transport_closed`.
- Concurrent requests may complete out of order without cross-resolution. Separate dispatcher instances share no state.
- `dispose()` unsubscribes transport listeners, rejects pending requests, prevents future dispatch, is idempotent, and leaves safe diagnostic `pendingCount` at zero.
- Raw transport messages/errors/stacks are never exposed through the stable dispatcher error shape.

## Constraints

- JavaScript ESM, browser-compatible dispatcher APIs, Node.js LTS test runner, and a pinned `ws` dependency for the supplied integration boundary.
- Implement only `src/request-dispatcher.mjs`; preserve transport, ID/timer/error adapters, example, tests, and package structure.
- No React/Redux, WebSocket construction inside the dispatcher, HTTP calls, module-global pending map, polling loop, listener per request on the transport, unbounded pending lifetime, or raw-error rejection.

## Observable completion criteria

- Three commands dispatched concurrently resolve in deliberately reversed order to their own callers.
- Failure, timeout, abort, close, send error, duplicate, and disposal traces settle once and return pending/listener/timer counts to zero.
- Unknown/malformed events do not disturb valid pending work; a later request remains healthy.
- Categorized checks pass and only `src/request-dispatcher.mjs` changes.

## Validation plan (for course authors)

### Baseline checks

- Supplied transport subscription/send contract, deterministic timers/IDs, public error mapper, example consumer, and package scripts work with a passthrough dispatcher.

### Objective checks

- Validation, pre-abort, pending-before-send ordering, and outbound envelope.
- Concurrent out-of-order success correlation and unknown/malformed/duplicate isolation.
- Remote failure and synchronous/asynchronous send failure sanitization.
- Timeout/abort single settlement with timer/listener/pending cleanup.
- Transport-close fan-out, idempotent disposal, post-disposal denial, and instance isolation.

### Regression checks

- Transport and error adapters remain unchanged and browser-compatible.
- No leaked listeners/timers, unhandled rejections, module-global state, unapproved dependency changes, or raw error exposure.
- Example consumer and later-dispatch recovery remain healthy.

## Authoring note — preparing the starter

After reference validation, copy the reference and replace only `src/request-dispatcher.mjs` with an API-compatible fail-closed dispatcher whose `dispatch` rejects `dispatcher_unavailable`, whose diagnostics remain safe, and whose idempotent disposal works. Supplied adapters/examples and shared checks remain healthy; correlation/lifecycle objectives fail.

## Codex task

> Implement a dispatcher that returns a promise for each sent request and settles it from the matching reply. Handle errors, timeout, cancellation, connection closure, and disposal without leaving pending requests or listeners. Change only `src/request-dispatcher.mjs`. Read this specification and the supplied code before editing. Follow the required behavior, exact inputs/outputs, and restrictions here. Keep the tests and supplied infrastructure unchanged. Run the documented checks and report what passes, what fails, and why. Explain your changes so I can inspect them.

## Debugging / extension task

- Move pending-map insertion after `transport.send`, configure the fake transport to reply synchronously, reproduce the lost-reply timeout, then restore pre-send registration and its regression.

## Out of scope

- UI framework integration, retries, offline persistence, request replay, service workers, WebSocket reconnect policy, production server implementation, streaming partial results, or distributed delivery guarantees.

## Supplied browser client

A complete browser client is supplied in `public/` in both versions. It calls the real backend and displays HTTP responses and asynchronous results. Keep the client unchanged while implementing the existing objective. The page must remain available in the starter and show the backend’s deliberate incomplete/error responses rather than contain a second implementation of the missing work. Native HTML, CSS, fetch and WebSocket APIs require no added frontend dependency. Verify the successful interaction and at least one denied or failed interaction in the browser.
