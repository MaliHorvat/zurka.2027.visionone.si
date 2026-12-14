# 🎆 New Year Party 2027 – Mega super bombastično – Kultivator team

Zabaven portal za prijave na silvestrovo: vrteča se CD-plošča z obrazi gostov, prijava s PIN-om,
zid želja, sramotilna tabla, statistika in spominska knjiga s prenosom vseh slik v ZIP.

**Stack:** Next.js (Vercel) + MySQL (Neoserv).

## Namestitev

1. **Neoserv cPanel → Remote MySQL**: dodaj host `%` (Vercel nima fiksnega IP-ja).
   Priporočilo: za portal ustvari ločenega MySQL uporabnika z dolgim geslom, ki ima pravice samo na to bazo.
2. **Vercel → Settings → Environment Variables** (glej `.env.example`):
   `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `ADMIN_PASSWORD` → nato **Redeploy**.
3. Odpri **`/admin`**, prijavi se z `ADMIN_PASSWORD`, vpiši vstopno kodo in naslov → **Ustvari tabele**.
4. V adminu dodaj goste (ime, priimek, slika obraza). Gostom pošlji povezavo in skrivno kodo.

Portal ustvari samo tabele z imeni `zurka_*` (nastavitve, gostje, spomini, top lista, stave, ocene).
Nove tabele za top listo, stave in ocene se ustvarijo same ob prvi uporabi.

**TV način:** `/tv` odpri na računalniku, priklopljenem na TV, in klikni »Cel zaslon«.
Ostalih tabel v bazi se ne dotika.

## Zasebnost
Repozitorij je javen, zato naslov žurke, vstopna koda in gesla **niso v kodi**.
Naslov in koda sta v bazi (urejaš ju v adminu), gesla pa v Vercelu.

## Lokalni test brez baze
```
npm install
ZURKA_DEMO=1 ADMIN_PASSWORD=test npm run dev
```
