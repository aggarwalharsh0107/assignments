# Assignment 3: Static File & Custom Header Server in Node.js

A lightweight HTTP server built strictly with Node.js's built-in `http` module (`http.createServer()`), serving plain text, HTML, and JSON responses with proper HTTP status codes and custom headers.

## Setup & Run

No external packages are required!

```bash
npm start
```

Server runs at `http://localhost:3000`.

## Routes

| Method | Route | Status Code | Content-Type | Description |
|--------|-------|-------------|--------------|-------------|
| `GET` | `/` | `200` | `text/plain` | Plain text greeting |
| `GET` | `/about` | `200` | `text/html` | Styled HTML page with custom headers |
| `GET` | `/info` | `200` | `application/json` | Server & request metadata |
| `POST` | `/message` | `201` | `application/json` | Demonstrates HTTP `201 Created` response |
| `ANY` | `/*` | `404` | `application/json` | Error response for unknown routes |

## Custom Headers Returned

- `Cache-Control` (route-specific caching policy)
- `X-Powered-By: Node.js-HTTP-Module`
- `X-Assignment: Assignment-3-Static-Header-Server`
- `X-Request-Method`
- `X-Response-Timestamp`
- `X-Custom-Header`

## Quick Test with `curl`

```bash
curl -i http://localhost:3000/
curl -i http://localhost:3000/about
curl -i http://localhost:3000/info
curl -i -X POST http://localhost:3000/message -H "Content-Type: application/json" -d '{"text":"Hello"}'
curl -i http://localhost:3000/unknown
```
