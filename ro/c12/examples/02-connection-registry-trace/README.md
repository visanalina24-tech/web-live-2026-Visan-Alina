# Exemplu de curs — Trasa registrului de conexiuni

## Concept demonstrat

Livrarea în timp real necesită identitate compusă a clientului, înlocuire și curățare care elimină numai socket-ul curent.

## De ce este inclus acest exemplu în curs

O pagină deschide trei conexiuni WebSocket reale pentru a compara livrarea înainte și după reconectare.

## Ce trebuie observat

- Același nume de conexiune poate coexista pentru doi utilizatori.
- Reconectarea înlocuiește vechiul socket al unui utilizator.
- Un eveniment de închidere întârziat al vechiului socket nu îi poate șterge înlocuitorul.

## Rulare / inspectare

```bash
npm ci
npm start
```

Deschide http://127.0.0.1:3000/ într-o singură filă. Trimite un mesaj de la `bob:desktop` la `alice:desktop`. Unde apare mesajul? Telefonul lui Alice are același ID de utilizator, iar calculatorul lui Bob are același nume de conexiune. Un singur socket corespunde ambelor valori.

Apasă **Reconectează** pentru calculatorul lui Alice. Observă noul număr al socketului și închiderea celui vechi cu codul 4001. Trimite din nou și compară numerele de pe cele două mesaje. Deconectează calculatorul lui Alice, trimite-i un mesaj și verifică în jurnal că destinația este deconectată. Alege apoi `alice:mobile` ca destinație și încearcă din nou.

Oprește cu Ctrl+C și rulează `npm test`. Identitățile sunt simulate. Fiecare filă nouă înlocuiește aceleași trei conexiuni. Serverul semnalează trimiterea, iar clientul înregistrează separat primirea mesajului. Mesajele către destinații deconectate se pierd.

## Explicație

Un server real trebuie să autentifice upgrade-urile, să limiteze ID-urile, să trateze erorile și să considere procese multiple. Exemplul demonstrează numai proprietatea și curățarea locală.

## Variații

- Folosiți drept cheie numai `connectionId` și observați cum un utilizator îl înlocuiește pe altul.

## Validare

Validat cu clienți WebSocket reali, evenimente de închidere după înlocuire și livrare direcționată.

Verificările în Chrome au confirmat livrarea într-o singură căsuță, înlocuirea conexiunii, semnalarea deconectării și livrarea către telefonul rămas conectat.
