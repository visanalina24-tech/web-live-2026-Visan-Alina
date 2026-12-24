# Polling versus push

## Concept demonstrated

Four clients observe one versioned job. Compare the delay before each detects a change and the traffic each generates while idle.

## Why this example is in the lecture

The same page compares periodic GETs, held GETs, an EventSource stream and WebSocket messages. The server waits for you to change the job.

## Run and inspect

Run `npm ci` and `npm start` here. Stop with Ctrl+C. Run `npm test` separately.

## What to observe

Open http://127.0.0.1:3000/ and watch the counters for ten seconds without clicking. Short polling repeats even when nothing changes. Long polling starts at two requests because the first reads the current state and the second waits. After ten idle seconds the server returns 204 and the browser asks again.

Choose a five-second interval. Click **Change server state** twice before the next poll. Which panel can skip a revision even though the status ends where it started? Compare the version numbers and timestamped log. Repeat at 0.5 seconds and compare the number of requests.

## Explanation

[The server](server.mjs) timestamps each revision. [The page](public/compare.js) measures the time until a panel receives that revision. Run both on the same machine. The initial snapshot has no delay measurement. HTTP panels count requests sent, including pending ones. Push panels count incoming application messages including the snapshot. These counts do not measure bytes. Reset reloads this tab and leaves the server state intact.

## Variations

Compare the held GET with the [BOSH exchange](bosh.md). BOSH adds session and request identifiers and uses POST bodies for two-way communication.

## Validation

The automated test checks repeated GETs and WebSocket delivery. Chrome checks covered all four panels, interval changes, reset and idle request renewal.
