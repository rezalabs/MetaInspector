# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-11-27

First public release.

### Added

- Web app that scrapes Open Graph and Twitter Card meta tags from a submitted URL and previews the link card as Facebook, X (Twitter), LinkedIn, Discord, and Slack render it.
- Filterable raw meta tag table with per-tag and bulk copy.
- `POST /api/scrape` endpoint with a 30 requests per minute per IP rate limit, a 15 second timeout, and a 5 MB response limit.
- Request-forgery protection that rejects private, loopback, link-local, shared, multicast, and other reserved targets by address and by DNS resolution, and validates every redirect hop before requesting it.
- Self-hosted DM Sans and Source Serif 4 fonts, bundled at build time.
- MIT license, security policy, and GitHub Actions workflows for CI, scheduled dependency audits, and releases.

[Unreleased]: https://github.com/rezalabs/MetaInspector/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/rezalabs/MetaInspector/releases/tag/v0.1.0
