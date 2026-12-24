# Lecture Example — Connection Registry Trace

## Concept demonstrated

Realtime delivery needs compound client identity, replacement, and cleanup that removes only the current socket.

## Why this example is in the lecture

One page opens three real WebSockets so you can compare targeted delivery before and after a reconnect.

## What to observe

- The same connection name can coexist for two users.
- Reconnect replaces one user’s old socket.
- A late close event from the old socket cannot delete its replacement.

## Run / inspect

```bash
npm ci
npm start
```

Open http://127.0.0.1:3000/ in one tab. Send a message from `bob:desktop` to `alice:desktop`. Which of the three inboxes changes? Alice’s mobile shares her user ID and Bob’s desktop shares the connection name. Only one socket matches both.

Click **Reconnect** on Alice’s desktop. Watch its socket number change and the old socket close with code 4001. Send again. Compare the socket numbers on the two messages. Now disconnect Alice’s desktop, send to it and inspect the offline entry. Switch the destination to `alice:mobile` and try again.

Stop with Ctrl+C and run `npm test`. The demo trusts simulated identities. Each new tab replaces the same three connections. The server reports when it sends a frame. The receiving client logs arrival separately. Offline messages are discarded.

## Explanation

A real server must also authenticate upgrades, bound IDs, handle errors, and consider multiple processes. This example demonstrates only local ownership and cleanup.

## Variations

- Key only by `connectionId` and observe one user replace another.

## Validation

Validated with real WebSocket clients, replacement close events, and targeted delivery.

Chrome checks confirmed isolated inboxes, replacement, offline feedback and delivery to the remaining mobile socket.
