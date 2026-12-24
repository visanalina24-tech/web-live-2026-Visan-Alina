# HTTP to WebSocket Reply

## Your task

Accept a command through HTTP and deliver its later result to the correct WebSocket client. Match results by request ID and handle disconnects, replaced sockets, duplicate results, and failures.

Change only `src/reply-coordinator.js`. Read [the specification](../spec.md) for the exact requirements.

## Run and inspect

If a command starts a development server, leave it running and use another terminal for tests. Stop the server with Ctrl+C when finished.

```sh
npm install
npm start
npm test
```

HTTP commands use `X-Session-Id: alice-session`. WebSocket clients connect to `/replies?session=alice-session`, then register a bounded `connectionId`. This is a single-process teaching registry, not a distributed delivery system.

## Checks before and after your changes

The `student/` version is deliberately incomplete. Some checks fail until you implement the task; consult the specification for the expected starting state. In the completed version, the required checks should pass. Run tests in a separate terminal while a development server is running.

Start with `npm run test:baseline` to check the supplied infrastructure. `npm run test:objective` checks the work you implement; its initial failures are expected. After implementation, run `npm test` and the browser/build/integration checks required by the specification.

## Use the supplied browser client

Run `npm start` and open `http://127.0.0.1:3000/`. Serve the page from the backend rather than opening the HTML file directly. Run projects one at a time on the default port or choose different ports.

Choose a teaching user, connect and wait for registration, then submit comma-separated numbers. The log separates HTTP 202 acceptance from later WebSocket messages and displays the matching request ID. Open another tab with the other user to compare independent results. Disconnect or replace the same user/connection ID to inspect connection handling. These identity values are the existing teaching fixtures, not the database-token API from Tutorial 11.

The complete client is in `public/` and is supplied unchanged in both versions. Keep it unchanged while doing the middleware/coordinator/lifecycle exercise. The response log shows real statuses and errors, including the starter’s intended failures. It does not substitute a working implementation for missing student code.
