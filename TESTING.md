# Automated Testing Guide — Meridian Career OS

Meridian Career OS includes a full-stack automated test suite covering unit tests, Express API and React module integration tests, end-to-end user journeys, responsive layouts, WCAG accessibility checks (`axe-core`), and V8 code coverage reporting.

## Tech Stack

- **Test Runner & Assertions**: [Vitest](https://vitest.dev/) (`vitest`)
- **Frontend DOM & Component Testing**: [React Testing Library](https://testing-library.com/) (`@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`)
- **Backend HTTP & Middleware Testing**: [Supertest](https://github.com/ladjs/supertest) (`supertest`)
- **Accessibility Auditing**: [axe-core](https://github.com/dequelabs/axe-core) (`axe-core`)
- **Code Coverage**: V8 (`@vitest/coverage-v8`)

## Test Suite Structure

```
tests/
├── setup.ts                             # Global RTL cleanup, jest-dom matchers, DOM polyfills, asyncUtilTimeout
├── helpers/
│   └── fixtures.ts                      # Shared domain fixtures (careers, workspace, GitHub, AI, billing)
├── unit/
│   ├── ai-and-helpers.test.ts           # Gemini AI retries, fallbacks, malformed JSON handling, DB transactions
│   ├── auth-context.test.tsx            # Firebase auth state, popup error mapping, Bearer token apiFetch, logout
│   ├── blueprints-and-motion.test.ts    # Role blueprints and reduced-motion/spring presets
│   ├── challenges.test.ts               # Daily coding challenge pool, timezone rollover, streak math
│   ├── errors.test.ts                   # HTTP & Firebase error normalization (getErrorMessage)
│   ├── github.test.ts                   # GitHub URL/username normalization, API rate-limit errors, sanitization
│   ├── notifications.test.ts            # Local time parsing, quiet hours, weekly due scheduling
│   └── seed-and-dbhelpers.test.ts       # User upsert, analytics logging, workspace aggregation, semantic search
├── integration/
│   ├── api.routes.test.ts               # Express API routes, Firebase auth middleware (401s), validation, errors
│   └── modules/
│       ├── discover.test.tsx            # Career Discovery filters, semantic search, role selection, blueprints
│       ├── drawers-and-video.test.tsx   # AI Career Assistant drawer, Notifications drawer, Video demo modal
│       ├── identity.test.tsx            # Resume/Transcript text parsing, PDF upload, AI feedback
│       ├── learn.test.tsx               # Learn Skills search, resource bookmarking, mentor booking, Pro checkout
│       ├── opportunities.test.tsx       # Opportunity filters, pipeline tracker, AI fit & JD PDF/text analyzer
│       ├── overview.test.tsx            # Dashboard KPIs, expandable telemetry panels, skills CRUD, challenges
│       ├── roadmap.test.tsx             # Personalized Career Roadmap generation, milestones, custom steps, switcher
│       └── showcase.test.tsx            # Project Builder, GitHub Auto-Import, dedup/prefill, manual publish/delete
└── e2e/
    ├── accessibility-responsive.test.tsx # axe-core WCAG audits across shell/dialogs + mobile drawer & KPIs
    └── workflows.e2e.test.tsx           # Full guest-to-signed-in journeys across all 7 modules + error/theme UX
```

## Commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run all unit, integration, and end-to-end tests once |
| `npm run test:watch` | Run Vitest in interactive watch mode |
| `npm run test:unit` | Run unit tests only (`tests/unit`) |
| `npm run test:integration` | Run Express API and React module integration tests (`tests/integration`) |
| `npm run test:e2e` | Run end-to-end workflows and WCAG/responsive suites (`tests/e2e`) |
| `npm run test:coverage` | Run the complete suite and generate V8 coverage reports (`coverage/`) |
| `npm run lint` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm run build` | Build the production Vite bundle |

## Mock & Environment Notes

- All tests run hermetically without requiring live PostgreSQL, Firebase, Gemini, GitHub, or PostHog network calls:
  - Backend route tests invoke `createApp({ serveFrontend: false })` exported from `server.ts` with mocked Drizzle DB (`src/db/index.ts`), Firebase Admin (`src/lib/firebase-admin.ts`), and Gemini AI wrappers (`src/server/ai.ts`).
  - Frontend tests mock Firebase Client SDK (`firebase/auth`) and global `fetch` responses for `/api/*` endpoints.
  - Production startup (`startServer()`) in `server.ts` is guarded when `VITEST === 'true'` so importing `createApp` never binds port `3000`.
