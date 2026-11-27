# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MetaInspector is a self-hosted Next.js 16 (App Router, React 19) application that scrapes and previews Open Graph and Twitter Card meta tags. It shows how links appear on Facebook, Twitter/X, LinkedIn, Discord, and Slack. It is source only, never published to a registry, and it takes no contributions or issues.

## Common Commands

```bash
npm run dev              # Dev server on http://localhost:3000
npm run build            # Production build (downloads Google Fonts, needs network)
npm start                # Production server; run after build, PORT sets the port

npm test                 # All tests with verbose output
npm run test:coverage    # Tests with coverage report
npm test -- --testNamePattern="scrapeUrl"   # Run a specific test pattern

npm run lint             # ESLint flat config (eslint.config.js, Next.js core-web-vitals)
npm run typecheck        # tsc --noEmit
npm run knip             # Unused files, exports, and dependencies
```

Node.js 22.12 or later is required. CI (`.github/workflows/ci.yml`) runs lint, typecheck, knip, audit, tests, and the build.

## Architecture

### Data Flow

1. **URL Input** (`src/components/url-input.tsx`) → User submits URL
2. **API Route** (`src/app/api/scrape/route.ts`) → Validates request, checks rate limit, calls scraper
3. **Scraper** (`src/lib/scraper.ts`) → Fetches HTML with `node-html-parser`, follows redirects one hop at a time, extracts metadata
4. **Previews** (`src/components/previews/*.tsx`) → Platform-specific card renderings

### Key Security Mechanisms

The scraping endpoint has multiple layers:

- **Rate limiting** (`src/lib/rate-limiter.ts`): In-memory map, 30 requests/minute per IP, keyed on `X-Forwarded-For` then `X-Real-IP` (spoofable without a trusted proxy)
- **SSRF protection**: `isSafeUrl()` and `isSafeAddress()` in `src/lib/validators.ts` reject loopback, private, link-local, shared (100.64/10), multicast, and reserved IPv4 and IPv6 targets, cloud metadata hosts, and `.local`, `.internal`, `.localhost` names. `assertPublicHost()` in `src/lib/dns-guard.ts` rejects names that resolve to any such address. The scraper uses `redirect: "manual"` and runs both checks on the submitted URL and on every redirect hop (at most `MAX_REDIRECTS`). Resolution at check time and connect time are separate, so DNS rebinding remains possible
- **Request limits** (`src/lib/constants.ts`): 15s timeout for the whole redirect chain, 5MB max response size
- **Security headers**: X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy in `next.config.js` and the API route; Strict-Transport-Security in `next.config.js`

### Metadata Extraction Priority

The scraper follows a fallback chain for each field:

- **Title**: `og:title` → `twitter:title` → `<title>` tag
- **Description**: `og:description` → `twitter:description` → `meta[name="description"]`
- **Image**: `og:image` → `twitter:image` (with relative URL resolution)
- **Site name**: `og:site_name` → extracted domain
- **Locale**: `og:locale` → `<html lang>` attribute

### Type System

Core types in `src/lib/types.ts`:

- `ScrapeResult`: Complete metadata extraction result
- `MetaTag`: Individual tag with source classification ("og" | "twitter" | "meta" | "link")
- `PlatformId`: Union type for supported platforms

### Testing Pattern

Tests mock `global.fetch` and never touch the network. `src/lib/scraper.test.ts` mocks `./dns-guard` with `jest.mock("./dns-guard")`, and `src/lib/dns-guard.test.ts` mocks `node:dns/promises`. Pattern:

```typescript
const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

// Mock response
global.fetch = jest.fn().mockResolvedValue({
  ok: true, status: 200, url: "...",
  headers: { get: (key: string) => "..." },
  text: () => Promise.resolve(html),
});
```

All test files are co-located with source files (e.g., `scraper.ts` + `scraper.test.ts`). Jest runs with `restoreMocks: true`, so set mock implementations inside each test or `beforeEach`.

### Path Aliases

Uses `@/*` mapped to `./src/*` in both `tsconfig.json` and `jest.config.js`.

## Important Implementation Details

- The scraper uses a Googlebot user agent to get the same meta tags search engines see
- The rate limiter stores state in-memory (reset on server restart; for multi-instance deployments, consider Redis)
- Platform preview components are purely presentational: they receive `ScrapeResult` and render platform-specific layouts
- `src/lib/validators.ts` is imported by client components, so it must not import Node modules; Node-only checks such as DNS live in `src/lib/dns-guard.ts`
- The `rawTags` array in `ScrapeResult` holds every `<meta>` with a `name` or `property` and non-empty `content`, plus canonical and icon `<link>` elements, for the "Raw Meta Tags" inspector table
- Fonts come from `next/font/google` in `src/app/layout.tsx` and are downloaded at build time
- Tailwind contributes only its base reset; components use inline styles and the CSS variables in `src/app/globals.css`
- `next build` rewrites `tsconfig.json` and generates `next-env.d.ts` (git-ignored)
- CI runs `npm audit`, which fails on any advisory; fix by upgrading, and document any exception in `README.md` and `SECURITY.md`
