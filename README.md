# Backend & Full-Stack Assignments

This repository contains five Node.js assignments covering REST APIs, full-stack CRUD integration, native HTTP servers with custom headers, a multi-relational GraphQL API, and a persistent MongoDB/Mongoose REST API.

## Assignments Overview

| # | Assignment | Tech Stack | Entry Point |
|---|------------|------------|-------------|
| 1 | [Product Management REST API](./assignment-1-product-management-api) | Node.js, Express.js | `server.js` |
| 2 | [Library Management System](./assignment-2-library-management-system) | HTML, CSS, JavaScript, Node.js, Express.js | `server.js` |
| 3 | [Static File & Custom Header Server](./assignment-3-static-header-server) | Node.js built-in `http` module | `server.js` |
| 4 | [Railway Ticket Booking GraphQL API](./assignment-4-railway-booking-graphql) | Node.js, Express.js, `express-graphql`, `graphql` | `server.js` |
| 5 | [Student Records REST API with MongoDB](./assignment-5-student-records-api) | Node.js, Express.js, MongoDB (Mongoose) | `server.js` |

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- `npm` (included with Node.js)

## Quick Start

Navigate into any assignment folder, install dependencies (if any), and start the server:

```bash
cd assignment-1-product-management-api
npm install
npm start
```

> **Note:** Assignment 3 uses only Node.js's built-in `http` module, so it requires no `npm install`.

Each assignment runs on `http://localhost:3000` by default (customizable via the `PORT` environment variable) and includes its own `README.md` with API documentation and sample requests.

## Testing & Developer Tooling

- **Automated tests**: Run `npm test` from the repository root to execute integration tests for Assignments 1–4 and schema/controller validation checks for Assignment 5.
- **Postman collection**: Import [postman/assignments-collection.json](./postman/assignments-collection.json) into Postman.
- **REST Client requests**: Open [requests.http](./requests.http) with the VS Code REST Client extension.
- **CI**: [GitHub Actions workflow](./.github/workflows/ci.yml) installs dependencies and runs `npm test` on every push and pull request.

