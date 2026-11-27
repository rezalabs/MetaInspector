# Security Policy

## Reporting a vulnerability

Report vulnerabilities privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability** ([rezalabs/MetaInspector security advisories](https://github.com/rezalabs/MetaInspector/security/advisories/new)). Do not open a public issue or pull request for a vulnerability.

MetaInspector is maintained by RezaLabs on a best-effort basis. There is no response-time commitment, and fixes ship in the next release.

## Supported versions

Only the latest release receives fixes.

## Scope and known limits

MetaInspector fetches URLs that its users submit, so the scraping endpoint (`POST /api/scrape`) is the security-relevant surface. The following limits are known and documented:

- **Request-forgery guard.** The server rejects URLs that name or resolve to loopback, private, link-local, shared (100.64.0.0/10), multicast, and other reserved addresses, and it validates every redirect hop before requesting it. Name resolution at check time and at connection time happen separately, so a DNS server that answers differently the second time (DNS rebinding) can still bypass the check. Deployments that need a hard guarantee must restrict outbound traffic from the host at the network level.
- **Rate limiting.** The limiter keys on the `X-Forwarded-For` header (falling back to `X-Real-IP`). Any client can send those headers, so the limit is only meaningful behind a reverse proxy that overwrites them. State is in memory, per process, and resets on restart.
- **Transport security.** The app sends `Strict-Transport-Security` with `includeSubDomains; preload`. Serve it over HTTPS and review the header in `next.config.js` before deploying on a domain that also hosts services that cannot use HTTPS.
- **No authentication.** Anyone who can reach a deployment can use it.
