# BOSH updates during an export

Follow one session across several HTTP responses. The connection manager can hold a POST until data arrives or the negotiated wait expires. Compare the stable session ID with the increasing request IDs.

Assume an established session with `hold=1`, `wait=10` seconds and the last request ID 8400. Each line below shows the XML body of a separate request or response. The export payload is illustrative.

| t (s) | HTTP | XML |
| --- | --- | --- |
| 0 | POST | `<body xmlns="http://jabber.org/protocol/httpbind" sid="s7" rid="8401"/>` |
| 2 | 200 | `<body xmlns="http://jabber.org/protocol/httpbind"><progress xmlns="urn:example:export" percent="50"/></body>` |
| 2 | POST | `<body xmlns="http://jabber.org/protocol/httpbind" sid="s7" rid="8402"/>` |
| 12 | 200 | `<body xmlns="http://jabber.org/protocol/httpbind"/>` |
| 12 | POST | `<body xmlns="http://jabber.org/protocol/httpbind" sid="s7" rid="8403"/>` |
| 13 | 200 | `<body xmlns="http://jabber.org/protocol/httpbind"><completed xmlns="urn:example:export"/></body>` |

Why send 8403? The empty response ends one wait. Only the application message at second 13 confirms completion. The session can continue carrying other messages.

[XEP-0124](https://xmpp.org/extensions/xep-0124.html)
