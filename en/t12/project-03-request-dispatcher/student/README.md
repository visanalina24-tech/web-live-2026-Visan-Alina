# Correlated Request Dispatcher

## Your task

Implement a dispatcher that returns a promise for each sent request and settles it from the matching reply. Handle errors, timeout, cancellation, connection closure, and disposal without leaving pending requests or listeners.

Change only `src/request-dispatcher.mjs`. Read [the specification](../spec.md) for the exact requirements.

## Run and inspect

If a command starts a development server, leave it running and use another terminal for tests. Stop the server with Ctrl+C when finished.

```sh
npm install
npm run browser
npm test
```

The transport is an injected browser-compatible event adapter. Unit tests use a fake transport to force races deterministically; `test:integration` connects your dispatcher through `createWebSocketTransport` to a real `ws` server. Implement only the dispatcher; the supplied adapter owns JSON frames and WebSocket events.

## Checks before and after your changes

The `student/` version is deliberately incomplete. Some checks fail until you implement the task; consult the specification for the expected starting state. In the completed version, the required checks should pass. Run tests in a separate terminal while a development server is running.

Start with `npm run test:baseline` to check the supplied infrastructure. `npm run test:objective` checks the work you implement; its initial failures are expected. After implementation, run `npm test` and the browser/build/integration checks required by the specification.

## Use the supplied browser client

Run `npm run browser` and open `http://127.0.0.1:3000/`. `PORT` selects another port. `npm start` still runs the original terminal demonstration. Serve the page from the backend rather than opening the HTML file directly. Run projects one at a time on the default port or choose different ports.

Connect and send a slow and a fast request together. Compare completion order and the pending count. Make the reply delay longer than the timeout, cancel the latest request, disconnect while work is pending, and dispose the dispatcher. Reconnect to create a fresh dispatcher. Local cancellation settles the caller’s promise; it does not cancel server work. The browser imports the actual `src/request-dispatcher.mjs` through a restricted module route, so the starter still needs your implementation.

The complete client is in `public/` and is supplied unchanged in both versions. Keep it unchanged while doing the middleware/coordinator/lifecycle exercise. The response log shows real statuses and errors, including the starter’s intended failures. It does not substitute a working implementation for missing student code.
