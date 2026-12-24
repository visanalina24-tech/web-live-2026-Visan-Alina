# Ciclul de viață al unui job BullMQ

## Concept demonstrat

Ruta HTTP de stare și fluxul din browser citesc aceeași stare publică a jobului.

## De ce este inclus acest exemplu în curs

Urmărește traseul de la Express la Redis și la un worker BullMQ, apoi înapoi în browser. Workerul rulează în același proces pentru ca ambele rute să poată observa aceeași proiecție din memorie.

## Rulare și inspecție

Pornește serviciul Redis temporar și rulează testul. Ultima comandă pornește demonstrația opțională în browser.

Compose conectează portul `6387` de pe gazdă la portul Redis `6379` din container. Testele și serverul folosesc implicit `redis://127.0.0.1:6387`. Dacă ai configurat `REDIS_URL` pentru alt proiect, rulează mai întâi `unset REDIS_URL` în acest terminal. Verifică legătura de pe gazdă cu `redis-cli -p 6387 ping`. Ar trebui să primești `PONG`.

```bash
podman compose up -d
npm ci
npm test
npm start
```

Deschide http://127.0.0.1:3014/, apasă **Pornește exportul** și inspectează Network. Oprește serverul cu Ctrl+C, apoi rulează `podman compose down`.

## Ce să urmărești

Compară ID-ul din răspunsul la POST cu cel din mesajele SSE. Răspunsul 202 conține antetul Location. Pagina adaugă `/events` pentru abonare. Urmărește actualizarea de 50% cât timp fluxul rămâne deschis. Finalizarea îl închide.

## Explicație

La abonare, serverul trimite imediat starea curentă. Cine se abonează târziu poate vedea doar finalizarea. Pauzele de o secundă fac progresul vizibil. Exemplul local este public, fără conturi, proiecție persistentă, reîncercări sau rutare distribuită. ID-ul identifică jobul. Pentru joburi private, verifică dreptul de acces pe ambele rute.

## Variante

Deschide din nou adresa fluxului după finalizare. Ce evenimente intermediare primești?

## Validare

Verificat cu Redis 8 și BullMQ, inclusiv abonarea târzie și comparația cu starea HTTP. Chrome a afișat actualizările de 50% și 100% ale workerului real printr-un singur flux.

Două teste de regresie injectează evenimente întârziate. Progresul rămâne la 80% după o actualizare de 30%, iar stările finale de succes și de eșec rămân definitive.
