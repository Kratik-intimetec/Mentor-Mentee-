# Mentor Mentee Platform (Frontend)

Angular 19 SPA for MentorConnect login and dashboard. The app calls the Mentor Mentee Platform API for JWT authentication.

## Prerequisites

- Node.js 20+ and npm
- [.NET 9 SDK](https://dotnet.microsoft.com/download) for the API (sibling repo)

## Backend API

Clone or open the API from **`Mentor Mentee Backend`** (same workspace parent folder).

From the API project directory:

```bash
dotnet run --project MentorMenteePlatform.API/MentorMenteePlatform.API.csproj --launch-profile http
```

The API listens at **`http://localhost:5203`**. Swagger UI: **`http://localhost:5203/swagger`**.

Configure SQL Server in `MentorMenteePlatform.API/appsettings.Development.json`. Set the JWT signing key locally (not in git)—see **`Mentor Mentee Backend/README.md`** (`dotnet user-secrets set "Jwt:Key" "..."`). Development seeding creates a demo user:

- **Email:** `demo@mentormentee.com`
- **Password:** `Password123!`

Run API unit tests:

```bash
dotnet test MentorMenteePlatform.Test/MentorMenteePlatform.Test.csproj
```

### Auth endpoints

Base URL used by this app (see `src/environments/environment.ts`): **`http://localhost:5203/api`**

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/login` | None | Body: `{ "email", "password" }`. **200** returns `{ userId, email, fullName, token }`. **401** returns `{ message }`. |
| `GET` | `/auth/me` | Bearer JWT | **200** returns current user profile. **401** if token is missing or invalid. |

The login page stores the JWT in `localStorage` and sends `Authorization: Bearer <token>` on API requests via an HTTP interceptor.

## Frontend

Install dependencies and start the dev server:

```bash
npm install
npm start
```

Open **`http://localhost:4200/`**. Unauthenticated users are redirected to `/login`; after login they land on the dashboard.

The API base URL is set in `src/environments/environment.ts` (`apiUrl: 'http://localhost:5203/api'`). Change it if your API runs on a different host or port.

### Build

```bash
npm run build
```

Output is under `dist/`.

### Unit tests

```bash
npm test -- --no-watch --browsers=ChromeHeadless
```

## Project layout

- `src/app/core` — auth service, guards, HTTP interceptor
- `src/app/features/auth` — login
- `src/app/features/dashboard` — protected home after login
