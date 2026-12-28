# Assignment 2: Library Management System

A full-stack Library Management System built with **HTML, CSS, JavaScript, Node.js, and Express.js**. All CRUD operations are performed directly through the web interface.

## Features

- View all books with live summary counts (Total, Available, Borrowed)
- Search by title, author, genre, or ISBN and filter by availability status
- Add new books (`POST /api/books`)
- Edit existing books or toggle availability status (`PUT /api/books/:id`)
- Delete books with a confirmation dialog (`DELETE /api/books/:id`)
- Live HTTP operation log strip and toast notifications

## Setup & Run

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser.

## Backend API Routes

| Method | Route | Operation |
|--------|-------|-----------|
| `GET` | `/api/books` | Display all books (supports `?search=` and `?status=`) |
| `GET` | `/api/books/:id` | Display a single book |
| `POST` | `/api/books` | Add a new book |
| `PUT` | `/api/books/:id` | Update book details |
| `DELETE` | `/api/books/:id` | Delete a book |
