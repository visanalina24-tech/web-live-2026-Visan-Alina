# One stream, ten React widgets

## Concept demonstrated

One effect owns the browser tab’s EventSource. Redux holds the latest values. Each widget subscribes to one value.

## Why this example is in the lecture

Compare the two maps in 01b with the Redux slice and React Redux subscriptions here. The stream can outlive any widget.

## Run / inspect

Run `npm ci`, then `npm start` here. Vite builds the client and Express serves it at http://127.0.0.1:3013/. Open two browser tabs, A and B. Stop with Ctrl+C. This public board has its own in-memory counters and resets on restart.

## What to observe

1. Filter Network by `/board/events`. Each tab has one active request. Increment 7 in B. In A, only 7 gains a render. Counts track committed renders since mount.
2. Hide 7 in A. Increment it in B, then show it in A. Its first render already has the latest value. The original request stays open.
3. Pause the stream in A. Increment 7 in B. A keeps the cached value. Resume A and inspect the new request’s snapshot. The value catches up without replaying intermediate clicks. Pausing affects incoming updates only. POSTs still work.

## Explanation

Follow `BoardStream` in [main.jsx](main.jsx) into [store.js](store.js). The server sends absolute values to both tabs. Only the stream updates Redux, so the sender also counts each click once. The selector returns a number. React Redux can check all ten selectors while scheduling a render only for the changed value. `memo` also protects unchanged rows when the parent toggles visibility.

## Variations

Predict which counts would change if every widget selected the entire `byId` object. Check the prediction with one remote click.

## Validation

Verified a clean install, build and start, then checked selective updates, hide/show, pause/resume and request counts in two Chrome tabs.
