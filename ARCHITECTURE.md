# Arhitektura aplikacije LifeOS

## 1. Pregled projekta
**LifeOS** je mobilna aplikacija za organizacijo vsakdanjega življenja, spremljanje navad, beleženje prehrane in spanja ter spremljanje osebnega napredka (sistem *My Career* z OVR in atributi). Ciljna platforma je **Android** (razvoj z Expo / React Native + TypeScript).

## 2. Tehnološki sklad
- **Ogrodje:** React Native + Expo (SDK 58)
- **Jezik:** TypeScript
- **Navigacija:** Expo Router (`src/app/`)
- **Lokalna baza:** `expo-sqlite` (`lifeos.db`)
- **Zunanji API-ji:**
  - OpenAI API (`/v1/responses`) – AI asistent za načrtovanje dneva in predloge
  - Open Food Facts API (`/api/v2/product/{barcode}.json`) – podatki o živilih po črtni kodi
- **Testiranje in CI:** Jest, React Native Testing Library, GitHub Actions

## 3. Struktura map
- `src/app/` – zasloni in navigacija (Expo Router)
- `src/components/` – ponovno uporabne UI komponente
- `src/db/` – inicializacija in dostop do lokalne SQLite baze
- `src/types/` – TypeScript tipi in podatkovni modeli
- `src/hooks/` – React hooki po meri
- `src/constants/` – teme, barve in konstante

## 4. Podatkovni model (SQLite)
Podatki so shranjeni lokalno za delovanje tudi brez internetne povezave:
- `uporabniki` (`id`, `ime`, `email`, `geslo_hash`, `ustvarjeno`)
- `opravila` (`id`, `uporabnik_id` -> `uporabniki.id`, `naslov`, `opis`, `rok`, `opomnik`, `dokoncano`, `prioriteta`, `ustvarjeno`, `posodobljeno`)
- `navade` (`id`, `uporabnik_id` -> `uporabniki.id`, `naziv`, `cilj_dnevno`, `zaporedje`, `ustvarjeno`)
- `navade_dnevi` (`id`, `navada_id` -> `navade.id`, `datum`, `opravljeno`)
- `api_predpomnilnik` (`kljuc`, `podatki`, `potek_ob`, `ustvarjeno`) – predpomnjenje odgovorov zunanjih API-jev z rokom veljavnosti

## 5. Nadaljnji razvoj
- [ ] Avtentikacija uporabnika (registracija / prijava)
- [ ] Zaslon za upravljanje opravil (CRUD, dnevni in tedenski pregled)
- [ ] Zaslon za spremljanje navad
- [ ] Integracija OpenAI in Open Food Facts API s predpomnjenjem
- [ ] Sistem *My Career* (OVR, atributi, dosežki)
- [ ] Jest testi in GitHub Actions CI
