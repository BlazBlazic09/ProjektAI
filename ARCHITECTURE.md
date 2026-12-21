# Arhitektura aplikacije LifeOS

## 1. Pregled projekta
**LifeOS** je mobilna aplikacija za organizacijo vsakdanjega življenja, spremljanje navad in osebnega napredka (sistem *My Career* z oceno OVR in atributi). Dizajn je minimalističen v črno-sivo-beli barvni shemi, ciljna platforma pa je **Android** (razvoj z Expo / React Native + TypeScript).

## 2. Tehnološki sklad
- **Ogrodje:** React Native (0.88) + Expo (SDK 58)
- **Jezik:** TypeScript (strict mode)
- **Navigacija:** Expo Router (`src/app/`) – Stack avtentikacijski prehod + spodnji zavihki `(tabs)`
- **Lokalna baza:** `expo-sqlite` (`lifeos.db`) – delovanje brez internetne povezave
- **Ikone:** `@expo/vector-icons` (`Ionicons`)
- **Zunanji API-ji:**
  - OpenAI Responses API (`/v1/responses`) – AI asistent za načrtovanje dneva (`EXPO_PUBLIC_OPENAI_API_KEY`)
  - Open Food Facts API (`/api/v2/product/{barcode}.json`) – prehranski podatki po črtni kodi
- **Testiranje in CI:** Jest 30 (`jest-expo`), React Native Testing Library, GitHub Actions (`.github/workflows/ci.yml`)

## 3. Struktura map
```text
src/
├── app/
│   ├── _layout.tsx            # Korenska navigacija + AuthProvider + seja
│   ├── prijava.tsx            # Registracija, prijava in lokalni gost vstop
│   └── (tabs)/
│       ├── _layout.tsx        # Spodnji zavihki (Opravila, Navade, Napredek, Profil)
│       ├── index.tsx          # Opravila (CRUD, urejanje, dnevni/tedenski pregled, roki, opomniki)
│       ├── navade.tsx         # Navade (CRUD, urejanje, 7-dnevni pregled, zaporedje/streak)
│       ├── napredek.tsx       # Osebni napredek, OVR, atributi in aktivni opomniki
│       └── profil.tsx         # Račun, odjava, SQLite predpomnilnik in API preizkusi
├── components/lifeos/         # Ponovno uporabne komponente (ErrorBanner, SectionCard, modali)
├── constants/lifeosTheme.ts   # Črno-sivo-bela barvna paleta, razmiki in robovi
├── context/AuthContext.tsx    # Upravljanje aktivne uporabniške seje
├── db/                        # SQLite inicializacija in repozitoriji (CRUD + predpomnilnik)
├── services/                  # Open Food Facts in OpenAI API odjemalci
├── types/models.ts            # TypeScript modeli in vmesniki
└── utils/                     # Čiste funkcije (datumi, validacija, izračun napredka/OVR)
__tests__/                     # Jest unit testi in RNTL komponentni testi
```

## 4. Podatkovni model (SQLite)
Podatki so shranjeni lokalno z vključenimi tujimi ključi (`PRAGMA foreign_keys = ON`) in indeksi:
- `uporabniki` (`id`, `ime`, `email`, `geslo_hash`, `ustvarjeno`)
- `opravila` (`id`, `uporabnik_id` → `uporabniki.id`, `naslov`, `opis`, `rok`, `opomnik`, `dokoncano`, `prioriteta`, `ustvarjeno`, `posodobljeno`)
- `navade` (`id`, `uporabnik_id` → `uporabniki.id`, `naziv`, `cilj_dnevno`, `zaporedje`, `ustvarjeno`)
- `navade_dnevi` (`id`, `navada_id` → `navade.id`, `datum`, `opravljeno`) – enolično na `(navada_id, datum)`
- `api_predpomnilnik` (`kljuc`, `podatki`, `potek_ob`, `ustvarjeno`) – predpomnjenje API odgovorov z TTL
- `aplikacija_nastavitve` (`kljuc`, `vrednost`) – hrani `aktivni_uporabnik_id` za ohranitev seje med zagoni

## 5. Zunanji API-ji, predpomnjenje in napake
- **Open Food Facts (`src/services/openFoodFactsService.ts`):** preverjanje črtne kode, predpomnjenje za 24 ur, ob napaki omrežja vrne zadnje shranjene podatke (offline fallback) z opozorilom in možnostjo ponovnega poskusa.
- **OpenAI (`src/services/openAiService.ts`):** uporablja `/v1/responses`, predpomni odgovore za 60 minut, ključ bere iz `EXPO_PUBLIC_OPENAI_API_KEY` (nikoli zapisan v kodi) ter prijazno obdela manjkajoči ključ ali napake omrežja.

> Opomba glede opomnikov: zaradi omejitev Expo Go na Androidu so roki (`rok`) in opomniki (`opomnik`) v tej osnovi shranjeni v SQLite in prikazani v aplikaciji. Sistemska lokalna obvestila (`expo-notifications`) se dodajo ob izdelavi razvojne oziroma končne EAS APK različice.

## 6. Stanje funkcionalnosti
### Osnova (M) – pripravljeno
- [x] Registracija, prijava, lokalna seja v SQLite in odjava (+ hitri lokalni gost vstop)
- [x] Opravila: ustvarjanje, urejanje, označevanje kot dokončano in brisanje
- [x] Dnevni, tedenski, celoten in dokončani pregled opravil
- [x] Določanje rokov (`rok`) in opomnikov (`opomnik`) z validacijo in prikazom zamujenih opravil
- [x] Navade: ustvarjanje, urejanje, brisanje, 7-dnevni pregled in izračun zaporedja (*streak*)
- [x] Osebni napredek in temelj sistema *My Career* (OVR, Disciplina, Doslednost, Fokus)
- [x] SQLite predpomnilnik ter servisa Open Food Facts in OpenAI z obravnavo napak
- [x] Jest unit testi, RNTL test komponente in GitHub Actions CI

### Naslednji koraki (S / C)
- [ ] Beleženje prehrane, vode in spanja (SQLite tabele + namenski zasloni)
- [ ] Polni AI asistent (zgodovina pogovorov in pametno razporejanje opravil)
- [ ] Dosežki (*Achievements*) in Focus Mode
- [ ] Sistemska lokalna obvestila prek `expo-notifications` v EAS APK build-u
- [ ] Estetska nadgradnja, animacije in podrobni grafi
