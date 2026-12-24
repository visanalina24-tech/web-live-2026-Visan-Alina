# Actualizări prin BOSH în timpul unui export

Urmărește aceeași sesiune pe parcursul mai multor răspunsuri HTTP. Managerul de conexiuni poate ține o cerere POST în așteptare până sosesc date sau expiră timpul negociat. Compară identificatorul stabil al sesiunii cu identificatorii crescători ai cererilor.

Presupune că sesiunea este deja deschisă, cu `hold=1`, `wait=10` secunde și ultima cerere cu identificatorul 8400. Fiecare linie de mai jos reprezintă corpul XML al unei cereri sau al unui răspuns separat. Datele despre export sunt ilustrative.

| t (s) | HTTP | XML |
| --- | --- | --- |
| 0 | POST | `<body xmlns="http://jabber.org/protocol/httpbind" sid="s7" rid="8401"/>` |
| 2 | 200 | `<body xmlns="http://jabber.org/protocol/httpbind"><progress xmlns="urn:example:export" percent="50"/></body>` |
| 2 | POST | `<body xmlns="http://jabber.org/protocol/httpbind" sid="s7" rid="8402"/>` |
| 12 | 200 | `<body xmlns="http://jabber.org/protocol/httpbind"/>` |
| 12 | POST | `<body xmlns="http://jabber.org/protocol/httpbind" sid="s7" rid="8403"/>` |
| 13 | 200 | `<body xmlns="http://jabber.org/protocol/httpbind"><completed xmlns="urn:example:export"/></body>` |

De ce trimiți cererea 8403? Răspunsul gol încheie o perioadă de așteptare. Doar mesajul aplicației din secunda 13 confirmă finalizarea. Sesiunea poate continua să transporte alte mesaje.

[XEP-0124](https://xmpp.org/extensions/xep-0124.html)
