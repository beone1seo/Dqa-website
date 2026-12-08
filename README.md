# DQA Website

Web application for **DQA – دقة للحلول المالية والمراجعة**: Arabic, right-to-left sign-in, registration,
email verification, password recovery and the home page for guests and signed-in users, with
browser (Web Push) notifications.

Built with React 19, Vite, React Router, React Hook Form and Zod. The React Compiler is enabled.

## Prerequisites

- Node.js 20.19 or newer (developed on Node 22)
- A running DQA Backend API (separate repository: `DQA-Backend`)

## Getting started

```bash
npm install
cp .env.example .env     # set VITE_API_URL
npm run dev              # http://localhost:5173
```

## Scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Development server with hot reload       |
| `npm run build`   | Production build to `dist/`              |
| `npm run preview` | Serve the production build locally       |
| `npm run lint`    | ESLint                                   |

## Environment variables

| Variable       | Description                                                                |
| -------------- | -------------------------------------------------------------------------- |
| `VITE_API_URL` | Backend origin without `/api`, e.g. `http://localhost:5000`               |

`VITE_*` variables are embedded in the public JavaScript bundle. **Never put secrets in them.**

- `npm run dev` reads `.env` (local backend, e.g. `http://localhost:5000`).
- `npm run build` reads `.env.production` (committed, public: `https://api.dqaaccounting.com`).
  A `VITE_API_URL` set in the build environment overrides it. The build fails if the value is
  missing, not `https://`, points to localhost or ends with `/api`.
The browser origin of the website must be listed in the backend's `WEB_URL`. In development,
any `localhost` origin is accepted.

## Production deployment (Hostinger)

The site is a static build: **only the contents of `dist/` are published**, never the repository
itself (the repository's `index.html` loads `/src/main.jsx`, which browsers cannot run).

| Setting | Value |
| --- | --- |
| Node.js | 22.x (22.12 or newer) |
| Install | `npm ci` |
| Build | `npm run build` |
| Output directory | `dist` |
| Web root | `public_html` receives the **contents** of `dist/` (`index.html`, `.htaccess`, `assets/`, ...) |
| Build variable | `VITE_API_URL=https://api.dqaaccounting.com` (already in `.env.production`) |

`dist/.htaccess` (from `public/.htaccess`) provides the React Router fallback, redirects `www` to
the bare domain, blocks hidden files and sets cache headers.

## Authentication

Sessions live in HttpOnly cookies set by the backend. The website never stores tokens, and the
API client refreshes an expired session automatically. Guest mode is a per-tab preference
(sessionStorage).

## Browser notifications

- `public/sw.js` is the service worker. It shows push notifications and opens the in-site page
  named by a notification when it is clicked.
- An in-app explanation is shown first. The browser's own permission prompt only opens when the
  user clicks **Enable**, never on page load.
- "Not now" is remembered. Users can turn notifications on or off from the switch on the home page.
- Requires a secure context: HTTPS in production (`localhost` works in development). The
  backend must have VAPID keys configured.

## Input standard

Every form control uses the shared components in `src/components/ui` (TextField, PasswordInput,
PhoneInput, SearchInput, TextArea, Checkbox, OtpInput) with the global focus, error and disabled states
defined in `src/styles/inputs.css`. Raw `<input>`, `<textarea>` and `<select>` elements are
blocked by ESLint outside that folder. See [`docs/inputs.md`](docs/inputs.md).

## Project structure

```
public/sw.js            service worker (Web Push)
src/
  api/                  Axios client (cookies, refresh, normalized Arabic errors)
  components/ui/        shared UI and input components
  design-system/        tokens, fonts, icon component
  features/auth/        auth state, schemas, form hooks, screens' components
  features/notifications/ Web Push provider, prompt and settings
  pages/                route pages
  styles/               global styles (auth, inputs, notifications)
```

## Legal documents

`/terms` (الشروط والأحكام) and `/privacy` (سياسة الخصوصية) are public pages, linked from the
footers of the auth pages and the home page and from the registration consent checkbox (in a new
tab, so the form is kept). Their text and versions come from
`src/features/legal/legal-documents.json`, a byte-identical copy of the mobile app's file: edit
both together. Registration sends
`legalConsent: { accepted: true, termsVersion, privacyVersion }` with those versions; the backend
refuses any version other than the ones in force (`DQA-Backend/src/modules/legal/legal-documents.ts`).
When a document changes, bump its version in all three places.

Direct visits and refreshes of `/terms` and `/privacy` need the SPA fallback (`public/.htaccess`
on Hostinger).
