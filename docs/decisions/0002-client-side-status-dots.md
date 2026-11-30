# 0002: Live status dots are read from Gatus in the browser

Date: 2026-11-30 · Status: accepted

## Context

Cards show a live up/down dot. The static build must not depend on the status page, and the page must
work fully when `status.dominikadam.sk` is down.

## Decision

- Dots render grey ("Live status unavailable") in the HTML. A ~1 KB module script fetches
  `https://status.dominikadam.sk/api/v1/endpoints/statuses` once (5 s timeout, no credentials) and
  paints dots whose `data-status-key` matches a Gatus endpoint **name** (or key). The most recent
  result decides up or down. Any failure leaves the dot grey; nothing else on the page depends on it.
- Dots appear only for projects with `status: "live"` and a `demo_url`. Planned projects get no demo
  button either, because their subdomains do not resolve yet.
- The endpoint URL can be overridden with `PUBLIC_STATUS_API` at build time.

## Requirement on infra

The Gatus API sends no `Access-Control-Allow-Origin` header (checked 2026-11-30), so browsers block
the request and the dots stay grey. The status site in the infra repo needs:

```caddy
@api path /api/v1/endpoints/statuses
header @api Access-Control-Allow-Origin "*"
```

The data is already public on the status page, so `*` exposes nothing new and also keeps local
previews and Lighthouse CI free of console errors.

## Consequences

- Until the header is added, the site works but every dot is grey, and Lighthouse "Best practices"
  drops from 100 to 96 on the home page (a console CORS error). Still above the 95 gate.
- Tested in `tests/status.test.ts`, including a status page that is offline.

## Update 2026-12-01

The status site now sends `Access-Control-Allow-Origin: *`. Dots are painted and the console is clean:
Best practices is 100 on every page.
