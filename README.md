# cmdsSimpleUserManagement

Prosta aplikacja webowa do zarządzania użytkownikami zbudowana w Node.js + Express + TypeScript z bazą SQLite.

## Wymagania

- Node.js 22+
- npm 9+

## Instalacja

```bash
npm install
```

## Uruchomienie

```bash
# Tryb deweloperski (hot-reload)
npm run dev

# Budowanie wersji produkcyjnej
npm run build

# Uruchomienie zbudowanej wersji
npm start
```

Aplikacja domyślnie działa na `http://localhost:3000`.

## Domyślne dane logowania

| Pole     | Wartość     |
|----------|-------------|
| Username | `admin_usr` |
| Password | `Admin123!` |

Konto admina jest tworzone automatycznie przy pierwszym uruchomieniu.

---

## Funkcjonalności

- Logowanie przez formularz lub JSON (sesja HTTP + cookie)
- Dashboard z listą użytkowników i wyszukiwaniem na żywo
- Dodawanie, edytowanie i usuwanie użytkowników
- Aktywacja / dezaktywacja kont użytkowników
- Ochrona własnego konta przed usunięciem i dezaktywacją
- Rate limiting na endpoint logowania (10 prób / 15 min / IP)
- Hasła przechowywane jako hash bcrypt
- Nagłówki bezpieczeństwa (X-Content-Type-Options, X-Frame-Options, itp.)

---

## API — dokumentacja Swagger

Po uruchomieniu serwera interaktywna dokumentacja API dostępna jest pod:

```
http://localhost:3000/api-docs
```

Swagger UI pozwala przeglądać wszystkie endpointy, ich parametry i schematy odpowiedzi oraz wysyłać żywe requesty bezpośrednio z przeglądarki (po zalogowaniu przez `POST /login`).

### Dostępne endpointy

| Metoda   | Ścieżka                       | Opis                                        | Wymaga       |
|----------|-------------------------------|---------------------------------------------|--------------|
| `GET`    | `/login`                      | Strona logowania (HTML)                     | —            |
| `POST`   | `/login`                      | Logowanie (form lub JSON)                   | —            |
| `POST`   | `/logout`                     | Wylogowanie, niszczy sesję                  | sesja        |
| `GET`    | `/dashboard`                  | Strona główna po zalogowaniu (HTML)         | sesja        |
| `GET`    | `/users`                      | Lista użytkowników (opcjonalnie `?search=`) | sesja        |
| `POST`   | `/users`                      | Tworzenie użytkownika                       | admin        |
| `GET`    | `/users/:id`                  | Pobieranie użytkownika po ID                | sesja        |
| `PUT`    | `/users/:id`                  | Aktualizacja użytkownika                    | admin        |
| `DELETE` | `/users/:id`                  | Usuwanie użytkownika                        | admin        |
| `PATCH`  | `/users/:id/toggle-active`    | Zmiana statusu aktywności                   | admin        |

---

## Testy

Projekt zawiera trzy niezależne warstwy testów uruchamiane osobnymi komendami.

### Testy jednostkowe i integracyjne

```bash
npm test               # jednorazowe uruchomienie
npm run test:watch     # tryb watch
npm run test:coverage  # raport pokrycia kodu
```

**Jednostkowe** (`tests/unit/`) — testują serwisy w izolacji z bazą SQLite `:memory:`:

| Plik                  | Zakres                                                                    |
|-----------------------|---------------------------------------------------------------------------|
| `userService.test.ts` | createUser, getUserById, updateUser, deleteUser, searchUsers, toggleActive |
| `authService.test.ts` | validateCredentials: poprawne dane, złe hasło, nieistniejący user, nieaktywny |

**Integracyjne** (`tests/integration/`) — testują pełny stos HTTP przez Supertest:

| Plik            | Zakres                                                               |
|-----------------|----------------------------------------------------------------------|
| `auth.test.ts`  | POST /login, POST /logout, ochrona /dashboard                        |
| `users.test.ts` | GET/POST/PUT/DELETE /users, wyszukiwanie, autoryzacja               |

---

### Testy API — Vitest + Supertest + Zod

Oddzielny zestaw testów HTTP w folderze `api/`, niezależny od testów unit/integracyjnych.

```bash
npm run test:api        # jednorazowe uruchomienie
npm run test:api:watch  # tryb watch
```

Każdy test uruchamia świeżą bazę SQLite `:memory:` — pełna izolacja między scenariuszami.

| Plik                  | Zakres                                         | Testy |
|-----------------------|------------------------------------------------|-------|
| `api/auth.test.ts`    | GET/POST /login, /logout, /dashboard, rate limiting | 20 |
| `api/users.test.ts`   | Pełny CRUD, wyszukiwanie, role, toggle-active  | 47    |
| `api/boundary.test.ts`| Granice długości pól, zestaw znaków, email, ID | 26    |
| `api/security.test.ts`| SQL injection, XSS, bcrypt, oversized payloads | 19    |
| **Łącznie**           |                                                | **112** |

**Walidacja odpowiedzi przez Zod** — kluczowe endpointy weryfikują kształt odpowiedzi względem schematu `UserSchema` (z `.strict()`), co wykrywa wyciek pola `password` lub zmianę struktury.

**Logger HTTP** — każdy request wykonany podczas testów jest zapisywany do `api/logs/requests.log` z metodą, ścieżką, statusem i czasem odpowiedzi. Przydatne przy debugowaniu.

```
22:48:13.418 [HTTP ] POST /login → 302 (54ms)
22:48:13.628 [HTTP ] POST /users → 201 (48ms)
```

---

### Testy E2E — Cucumber + Playwright

Testy end-to-end symulujące interakcje użytkownika w przeglądarce.

```bash
npm run test:e2e           # przeglądarka w trybie headless
npm run test:e2e:headed    # przeglądarka widoczna (HEADLESS=false)
```

Scenariusze opisane w języku Gherkin (`e2e/features/`), implementacja w TypeScript (`e2e/steps/`). Każdy scenariusz uruchamia serwer na losowym porcie z bazą `:memory:`.

---

## Struktura projektu

```
src/
├── server.ts                  # Klasa Application — bootstrap serwera Express
├── swagger.ts                 # Specyfikacja OpenAPI 3.0 + router /api-docs
├── types.ts                   # Interfejsy TypeScript (User, CreateUserInput, …)
├── database/
│   ├── connection.ts          # Połączenie z SQLite
│   └── migrations.ts          # Tworzenie tabel i seed admina
├── routes/
│   ├── auth.ts                # GET/POST /login, POST /logout
│   └── users.ts               # CRUD /users (z wymaganymi rolami)
├── services/
│   ├── authService.ts         # Walidacja danych logowania
│   └── userService.ts         # Operacje CRUD na użytkownikach
└── middleware/
    ├── requireAuth.ts         # requireAuth / requireAdmin
    └── rateLimiter.ts         # Rate limiting po IP

tests/
├── unit/                      # Testy jednostkowe (Vitest)
└── integration/               # Testy integracyjne (Vitest + Supertest)

api/
├── support/
│   ├── app-factory.ts         # Buduje instancję Express na potrzeby testów
│   ├── setup.ts               # makeCtx(), makeAdminAgent(), makeRegularAgent()
│   ├── schemas.ts             # Schematy Zod do walidacji odpowiedzi
│   └── logger.ts              # Winston logger → api/logs/requests.log
├── auth.test.ts
├── users.test.ts
├── boundary.test.ts
└── security.test.ts

e2e/
├── features/                  # Pliki Gherkin (.feature)
├── steps/                     # Implementacje kroków TypeScript
└── support/                   # World, hooks, konfiguracja Playwright

views/                         # Szablony HTML (login, dashboard, user)
public/                        # Pliki statyczne (CSS, JS frontendu)
```

---

## Stack technologiczny

| Warstwa           | Technologia                              |
|-------------------|------------------------------------------|
| Runtime           | Node.js 22                               |
| Framework         | Express 4                                |
| Język             | TypeScript 5                             |
| Baza danych       | SQLite — better-sqlite3                  |
| Sesje             | express-session                          |
| Hasła             | bcrypt                                   |
| Walidacja danych  | Zod 4                                    |
| Dokumentacja API  | Swagger UI + OpenAPI 3.0                 |
| Testy jednostkowe | Vitest                                   |
| Testy HTTP        | Vitest + Supertest                       |
| Testy E2E         | Playwright + Cucumber/Gherkin            |
| Logger testów     | Winston                                  |
| Frontend          | Vanilla HTML / CSS / JavaScript          |
