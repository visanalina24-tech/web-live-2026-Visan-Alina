# 05b — Ce eveniment încheie cererea?

## Concept demonstrat

O cerere deține un temporizator și un ascultător pentru anulare. Primul eveniment terminal eliberează ambele resurse.

## De ce este inclus acest exemplu în curs

În 05a identifici cererea căreia îi aparține răspunsul. Aici verifici dacă acea cerere mai poate primi un rezultat. O singură cerere poate fi în așteptare la un moment dat.

## Rulare și inspecție

Rulează `npm ci` și `npm start`. Oprește serverul cu Ctrl+C. Pentru exemplul inițial din consolă rulează `npm run trace`.

## Ce să urmărești

Deschide http://127.0.0.1:3017/ și trimite o cerere. După trei secunde expiră timpul de așteptare al clientului. Urmărește cum ajung la zero contoarele pentru cereri, temporizatoare și ascultători de anulare. După cinci secunde, răspunsul real prin WebSocket apare în jurnal. De ce rămâne rezultatul `timeout`?

Trimite din nou și anulează imediat. Clientul eliberează aceleași resurse, iar serverul trimite în continuare răspunsul. Anularea locală încheie așteptarea. Oprirea lucrului pe server ar necesita o comandă separată.

## Variante

| Durată pe server | Timeout | Acțiune după trimitere | Rezultat |
| --- | --- | --- | --- |
| 1 s | 3 s | Așteaptă succesul | completed |
| 1 s | 3 s | Așteaptă cu opțiunea Eșec selectată | failed |
| 5 s | 3 s | Așteaptă | timeout |
| 5 s | 3 s | Anulează imediat | aborted |
| 5 s | 3 s | Deconectează imediat | closed |
| 5 s | 3 s | Oprește imediat dispatcher-ul | disposed |

Resetează după deconectare sau după oprirea dispatcher-ului. Trimite o a doua cerere imediat după expirarea primei cereri. Ce ID are răspunsul întârziat?

## Explicație

[Codul comun](request-lifecycle.mjs) acceptă primul eveniment terminal. Browserul afișează starea temporizatorului și a abonamentului la anulare urmărite de cerere. La oprirea dispatcher-ului, [clientul](client.mjs) elimină abonamentele acestuia și blochează cererile noi. Un observator separat continuă să înregistreze mesajele primite pe conexiunea deschisă. Deconectarea închide conexiunea însăși.

## Validare

Rulează `npm test`. Node verifică oprirea temporizatorului, numără ascultătorii reali ai semnalului și verifică dacă primul rezultat rămâne definitiv. În Chrome am verificat toate cele șase rezultate, resetarea și sosirea unui răspuns întârziat în timpul unei cereri noi.
