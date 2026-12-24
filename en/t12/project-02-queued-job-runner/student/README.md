# Queued Job Runner

## Your task

Connect accepted export requests to the supplied BullMQ worker. Track each owner's job progress and final result, and prevent late events from changing an already finished job.

Change only `src/job-lifecycle.js`. Read [the specification](../spec.md) for the exact requirements.

## Run and inspect

If a command starts a development server, leave it running and use another terminal for tests. Stop the server with Ctrl+C when finished.

The unit suite uses injected deterministic queue/worker doubles. The separate integration gate requires real Redis and never falls back to those doubles.

```sh
npm install
npm test
podman compose up -d redis
REDIS_URL=redis://127.0.0.1:6387 npm run test:integration
REDIS_URL=redis://127.0.0.1:6387 npm start
podman compose down
```

HTTP examples use `X-Session-Id: alice-session`. This project demonstrates acceptance and lifecycle semantics, not production Redis operations or exactly-once execution.

## Checks before and after your changes

The `student/` version is deliberately incomplete. Some checks fail until you implement the task; consult the specification for the expected starting state. In the completed version, the required checks should pass. Run tests in a separate terminal while a development server is running.

Start with `npm run test:baseline` to check the supplied infrastructure. `npm run test:objective` checks the work you implement; its initial failures are expected. After implementation, run `npm test` and the browser/build/integration checks required by the specification.

## Use the supplied browser client

Start Redis as documented, run `REDIS_URL=redis://127.0.0.1:6387 npm start`, and open `http://127.0.0.1:3000/`. Serve the page from the backend rather than opening the HTML file directly. Run projects one at a time on the default port or choose different ports.

Start the documented Redis service and API, submit a report export, and inspect its job ID and status. The client refreshes status over HTTP every half-second until completion/failure or 30 seconds; stop checking or refresh manually at any time. The supplied worker is fast, so intermediate progress may be missed. Select the other teaching user and refresh the same ID to see owner concealment. Use `fail-report` to observe failure. This client uses the supplied HTTP status API; it does not add a WebSocket progress channel.

The complete client is in `public/` and is supplied unchanged in both versions. Keep it unchanged while doing the middleware/coordinator/lifecycle exercise. The response log shows real statuses and errors, including the starter’s intended failures. It does not substitute a working implementation for missing student code.
