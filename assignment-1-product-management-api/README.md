# Assignment 1: Product Management REST API

A complete Product Management REST API built with Node.js and Express.js supporting full CRUD operations and category filtering.

## Product Fields

- `id` (number, auto-generated)
- `name` (string)
- `category` (string)
- `price` (number, non-negative)
- `quantity` (integer, non-negative)

## Setup & Run

```bash
npm install
npm start
```

Server starts at `http://localhost:3000`.

## API Endpoints

| Method | Route | Operation |
|--------|-------|-----------|
| `GET` | `/products` | Display all products |
| `GET` | `/products/:id` | Display a particular product |
| `POST` | `/products` | Add a new product |
| `PUT` | `/products/:id` | Update an existing product |
| `DELETE` | `/products/:id` | Delete a product |
| `GET` | `/products/category/:category` | Filter products by category |

## Sample Requests

### Add a Product (`POST /products`)

```bash
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Laptop Stand","category":"Electronics","price":1299,"quantity":25}'
```

### Filter by Category (`GET /products/category/Electronics`)

```bash
curl http://localhost:3000/products/category/Electronics
```

### Update a Product (`PUT /products/1`)

```bash
curl -X PUT http://localhost:3000/products/1 \
  -H "Content-Type: application/json" \
  -d '{"price":749,"quantity":40}'
```

### Delete a Product (`DELETE /products/1`)

```bash
curl -X DELETE http://localhost:3000/products/1
```
