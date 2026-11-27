# MetaInspector

MetaInspector is a self-hosted web app that debugs Open Graph and Twitter Card meta tags. Enter a URL and it shows how the link card looks on Facebook, X (Twitter), LinkedIn, Discord, and Slack, next to a table of every meta tag it found.

![MetaInspector showing the link previews and raw meta tags for example.com](docs/screenshot.png)

## Features

- **Server-side scraping.** The server fetches the page, so cross-origin (CORS) restrictions do not apply.
- **Five platform previews.** Facebook, X (Twitter), LinkedIn, Discord, and Slack cards rendered from the page's tags. They approximate each platform's layout, which the platforms change over time, so treat them as a guide.
- **Raw tag inspector.** A filterable table of every meta tag that has a `name` or `property` and a `content` value, plus the canonical and icon links, with one-click copy.
- **Fallback chain.** Each field falls back in a fixed order: title from `og:title`, `twitter:title`, then `<title>`; description from `og:description`, `twitter:description`, then `meta[name="description"]`; image from `og:image` then `twitter:image`; site name from `og:site_name` then the domain; locale from `og:locale` then the `<html lang>` attribute.
- **Rate limiting.** 30 requests per minute per client IP address. See [Security notes](#security-notes) for its limits.
- **Keyboard support.** Press `/` to focus the URL field, and the platform tabs follow the ARIA tab pattern with arrow, Home, and End keys. The app has not had a formal accessibility audit.

## Requirements

- Node.js 22.12 or later
- npm

## Quick start

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Self-hosting

This project is source only. It is not deployed anywhere, and you run your own instance.

```bash
npm ci
npm run build
npm start
```

- The server listens on port 3000. Set the `PORT` environment variable to change it, for example `PORT=8080 npm start`.
- The app needs no environment variables, database, or other services.
- `npm run build` downloads the DM Sans and Source Serif 4 fonts from Google Fonts and bundles them into the build, so the build machine needs internet access. The running app makes no request to Google.
- Run one process behind a reverse proxy that terminates HTTPS and overwrites `X-Forwarded-For` with the real client address. Rate-limit state lives in the memory of each process, so every instance keeps its own counters.
- Restrict outbound traffic from the host to the public internet. The app rejects private and internal targets, and a network-level restriction adds a second layer. See [Security notes](#security-notes).

## API

`POST /api/scrape` with a JSON body.

```bash
curl -X POST http://localhost:3000/api/scrape \
  -H 'content-type: application/json' \
  -d '{"url":"example.com"}'
```

```json
{
  "success": true,
  "data": {
    "url": "https://example.com",
    "finalUrl": "https://example.com/",
    "title": "Example Domain",
    "description": "",
    "siteName": "example.com",
    "type": "website",
    "locale": "en",
    "image": null,
    "twitterCard": "summary",
    "twitterSite": "",
    "twitterCreator": "",
    "twitterTitle": "Example Domain",
    "twitterDescription": "",
    "twitterImage": "",
    "themeColor": "",
    "favicon": "data:,",
    "canonicalUrl": "",
    "author": "",
    "publishedTime": "",
    "rawTags": [
      { "property": "viewport", "content": "width=device-width,initial-scale=1", "source": "meta" },
      { "property": "link:icon", "content": "data:,", "source": "link" }
    ]
  },
  "error": null,
  "scrapedAt": "2026-11-27T13:57:07.882Z"
}
```

A URL without a scheme gets `https://` prepended, and any scheme other than `http` or `https` is rejected. Failures return `success: false` with a message in `error`:

| Status | Meaning |
| --- | --- |
| 400 | The body is not valid JSON, the URL is invalid, or the URL names a private or internal address |
| 429 | The rate limit is exceeded |
| 502 | The target could not be fetched: it did not resolve, resolved to a private address, redirected to one, redirected more than 5 times, timed out after 15 seconds, answered with an error status, returned something other than HTML, or exceeded 5 MB |

## How it works

1. The URL input (`src/components/url-input.tsx`) sends the URL to the API route.
2. The route (`src/app/api/scrape/route.ts`) applies the rate limit and validates the URL.
3. The scraper (`src/lib/scraper.ts`) fetches the HTML, follows redirects one hop at a time, and extracts the metadata with `node-html-parser`.
4. The preview components (`src/components/previews/`) render platform-specific cards from the result.

The scraper identifies itself with a Googlebot user agent so it receives the same tags that search engines see. Some sites treat that user agent specially or forbid impersonating it in their terms, so only scrape sites you are allowed to access this way.

## Privacy

- The server stores nothing: no database, no logs written by the app, no cookies, and no analytics. Client IP addresses are held in memory for the rate limiter, pruned a few minutes after their one-minute window ends, and lost on restart.
- The server sends each submitted URL, and the URLs of its redirects, to the target site.
- The browser loads preview images and favicons directly from the scraped site, so that site can see the visitor's IP address.

## Security notes

- **Private targets.** The server rejects URLs that name or resolve to loopback, private, link-local, shared (100.64.0.0/10), multicast, and other reserved addresses, and it validates every redirect hop before requesting it. Name resolution at check time and at connection time happen separately, so DNS rebinding can still bypass the check. Restrict egress at the network level if you need a hard guarantee.
- **Rate limiting.** The limiter trusts the `X-Forwarded-For` header, which any client can set when the app is reachable without a proxy. Run it behind a proxy that overwrites the header.
- **HSTS.** `next.config.js` sends `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`. Review it before deploying on a domain whose subdomains cannot use HTTPS.
- **No authentication.** Anyone who can reach an instance can use it.

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Development

```bash
npm test               # Jest unit tests
npm run test:coverage  # tests with a coverage report
npm run lint           # ESLint (Next.js core-web-vitals rules)
npm run typecheck      # TypeScript
npm run knip           # unused files, exports, and dependencies
```

Tests mock `global.fetch` and DNS resolution, so they need no network.

### Project structure

```text
src/
  app/
    layout.tsx          Root layout, fonts, and metadata
    page.tsx            Home page (URL input and results)
    not-found.tsx       404 page
    globals.css         Design tokens and global styles
    api/scrape/route.ts POST endpoint for scraping meta tags
  components/
    url-input.tsx       URL input form with validation
    tag-table.tsx       Filterable raw meta tag table
    preview-card.tsx    Tabbed platform preview container
    error-boundary.tsx  Render error fallback
    logo.tsx            SVG logo component
    previews/           Facebook, X (Twitter), LinkedIn, Discord, and Slack cards
  lib/
    scraper.ts          HTML fetcher, redirect handling, and meta tag parser
    dns-guard.ts        Rejects hosts that resolve to private addresses
    validators.ts       URL validation and address safety checks
    rate-limiter.ts     In-memory per-IP rate limiter
    types.ts            TypeScript interfaces
    constants.ts        Named constants
```

### Tech stack

- Next.js 16 (App Router) with React 19 and TypeScript
- `node-html-parser` for HTML parsing
- Tailwind CSS 3 for the base style reset, with components styled through inline styles and CSS variables in `globals.css`
- Jest and ts-jest for tests

## Project status

This is version 0.1.0. Expect breaking changes before 1.0.0.

MetaInspector does not accept contributions, pull requests, or issues, and it comes with no support. The MIT license lets you fork it and change it freely. Release notes are in [CHANGELOG.md](CHANGELOG.md).

## AI use

Most of the code in this repository was generated by AI coding agents (Claude Code) working under the maintainer's direction. The maintainer reviews the output and is responsible for the repository. `CLAUDE.md` holds the instructions given to those agents. The project accepts no contributions, so it has no policy for AI-assisted contributions.

## License

[MIT](LICENSE), copyright (c) 2026 RezaLabs.

The DM Sans and Source Serif 4 fonts bundled at build time are licensed under the [SIL Open Font License 1.1](https://openfontlicense.org). Dependency licenses are listed in `package-lock.json`.

MetaInspector is created by [RezaLabs](https://rezalabs.com).
