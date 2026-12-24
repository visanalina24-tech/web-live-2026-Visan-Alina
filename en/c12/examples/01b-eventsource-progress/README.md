# Export progress with EventSource

## Concept demonstrated

One HTTP response delivers multiple named events.

## Why this example is in the lecture

An export needs a downstream progress feed. Commands can use separate HTTP requests.

## Run / inspect

Run `npm ci` and `npm start` here. Open http://127.0.0.1:3012/ with the Network panel recording.

## What to observe

Select the single `/events` request and inspect EventStream. Watch `progress` at 0% and 50%, then `completed` at 100%.

## Explanation

Each connection simulates a fresh export. The server clears the timer when the response closes. The browser closes the EventSource on completion to prevent a fresh subscription.

## Variations

Predict what a refresh will display. This demo has no stored job or replay history.

## Validation

Headless Chrome displayed all three events in order with one stream request over six seconds.

## Shared dashboard

With the same server running, open http://127.0.0.1:3012/board in two tabs. Each tab represents one viewer of a public, in-memory board. There are no accounts.

1. Filter Network by `/board/events`. Count one stream per tab for ten widgets.
2. Click **+1** on widget 7 in B. In A, only row 7 should gain a render.
3. Hide widget 7 in A and increment it again in B. Show it in A. The new row should render once with B’s latest value, without another stream request.

Compare `apply` and `mount` in [board.html](board.html). The cache survives a row’s removal. The page owns the stream. A reconnect gets a fresh snapshot, so intermediate events can be missed. Restarting the server resets the board.

Validated in two Chrome tabs with one stream each, including the hidden-row update and remount.
