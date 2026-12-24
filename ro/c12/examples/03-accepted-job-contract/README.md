# Exemplu de curs — Contractul unui job acceptat

## Concept demonstrat

`202 Accepted` urmează unei adăugări reușite în coadă, identifică starea ulterioară și nu pretinde că lucrul s-a încheiat.

## De ce este inclus acest exemplu în curs

Un endpoint Express așteaptă adaptorul cozii înainte să emită răspunsul HTTP real.

## Ce trebuie observat

- Adăugarea în coadă este așteptată înainte ca răspunsul să existe.
- `Location` identifică starea printr-un ID opac al jobului.
- Starea publică este `queued`, nu `completed`.
- Eșecul adăugării în coadă nu produce o acceptare falsă.

## Rulare / inspectare

```bash
npm ci
npm start
```

Deschide http://127.0.0.1:3015/ și trimite o cerere de export. Serverul răspunde cu `202 Accepted` imediat ce coada acceptă jobul. Deschide adresa din `Location`. Aici jobul rămâne în starea `queued`. În exemplul 04, un worker execută jobul, iar browserul primește prin SSE evenimente de progres și de finalizare.

Bifează **Simulează o eroare a cozii** și trimite din nou cererea. Compară cronologia și antetele răspunsurilor. Răspunsul 503 nu conține un ID de job sau antetul Location.

Oprește cu Ctrl+C. Joburile acceptate rămân în memorie până la repornire.

## Validare

Rulează `npm test` pentru a verifica acceptarea, consultarea stării și eșecul.
