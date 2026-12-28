const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Handle malformed JSON request bodies
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  return next(err);
});

const VALID_STATUSES = ['Available', 'Borrowed'];

// In-memory catalog of books
let nextBookId = 7;
let books = [
  {
    id: 1,
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '978-0132350884',
    genre: 'Software Engineering',
    year: 2008,
    status: 'Available'
  },
  {
    id: 2,
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '978-1449373320',
    genre: 'Systems Design',
    year: 2017,
    status: 'Borrowed'
  },
  {
    id: 3,
    title: 'The Pragmatic Programmer',
    author: 'David Thomas & Andrew Hunt',
    isbn: '978-0135957059',
    genre: 'Software Engineering',
    year: 2019,
    status: 'Available'
  },
  {
    id: 4,
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen',
    isbn: '978-0262046305',
    genre: 'Computer Science',
    year: 2022,
    status: 'Available'
  },
  {
    id: 5,
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '978-0735211292',
    genre: 'Self-Help',
    year: 2018,
    status: 'Borrowed'
  },
  {
    id: 6,
    title: 'Sapiens: A Brief History of Humankind',
    author: 'Yuval Noah Harari',
    isbn: '978-0062316097',
    genre: 'History',
    year: 2015,
    status: 'Available'
  }
];

function parseBookId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function validateBook(body, { partial = false } = {}) {
  const errors = [];

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim() === '') {
      errors.push('Title is required.');
    }
  }

  if (!partial || body.author !== undefined) {
    if (typeof body.author !== 'string' || body.author.trim() === '') {
      errors.push('Author is required.');
    }
  }

  if (!partial || body.isbn !== undefined) {
    if (typeof body.isbn !== 'string' || body.isbn.trim() === '') {
      errors.push('ISBN is required.');
    }
  }

  if (!partial || body.genre !== undefined) {
    if (typeof body.genre !== 'string' || body.genre.trim() === '') {
      errors.push('Genre is required.');
    }
  }

  if (!partial || body.year !== undefined) {
    const yearNum = Number(body.year);
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(yearNum) || yearNum < 1000 || yearNum > maxYear) {
      errors.push(`Publication year must be an integer between 1000 and ${maxYear}.`);
    }
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    errors.push(`Status must be either "Available" or "Borrowed".`);
  }

  return errors;
}

// GET /api/books - Display all books (supports optional search and status query params)
app.get('/api/books', (req, res) => {
  const { search = '', status = 'All' } = req.query;
  const query = search.trim().toLowerCase();

  const filtered = books.filter((book) => {
    const matchesStatus = status === 'All' || book.status === status;
    const matchesSearch =
      !query ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.isbn.toLowerCase().includes(query) ||
      book.genre.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const stats = {
    total: books.length,
    available: books.filter((b) => b.status === 'Available').length,
    borrowed: books.filter((b) => b.status === 'Borrowed').length
  };

  res.status(200).json({ books: filtered, stats });
});

// GET /api/books/:id - Fetch a single book by ID
app.get('/api/books/:id', (req, res) => {
  const id = parseBookId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: `Invalid book ID "${req.params.id}".` });
  }

  const book = books.find((b) => b.id === id);
  if (!book) {
    return res.status(404).json({ error: `Book with ID ${id} not found.` });
  }

  return res.status(200).json(book);
});

// POST /api/books - Add a new book
app.post('/api/books', (req, res) => {
  const body = req.body || {};
  const errors = validateBook(body, { partial: false });

  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(' ') });
  }

  const duplicateIsbn = books.find(
    (b) => b.isbn.toLowerCase() === body.isbn.trim().toLowerCase()
  );
  if (duplicateIsbn) {
    return res.status(409).json({
      error: `A book with ISBN "${body.isbn.trim()}" already exists.`
    });
  }

  const newBook = {
    id: nextBookId++,
    title: body.title.trim(),
    author: body.author.trim(),
    isbn: body.isbn.trim(),
    genre: body.genre.trim(),
    year: Number(body.year),
    status: VALID_STATUSES.includes(body.status) ? body.status : 'Available'
  };

  books.unshift(newBook);

  return res.status(201).json({
    message: `"${newBook.title}" added to the library.`,
    book: newBook
  });
});

// PUT /api/books/:id - Update book details
app.put('/api/books/:id', (req, res) => {
  const id = parseBookId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: `Invalid book ID "${req.params.id}".` });
  }

  const book = books.find((b) => b.id === id);
  if (!book) {
    return res.status(404).json({ error: `Book with ID ${id} not found.` });
  }

  const body = req.body || {};
  const errors = validateBook(body, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(' ') });
  }

  if (body.isbn !== undefined) {
    const normalizedIsbn = body.isbn.trim().toLowerCase();
    const conflict = books.find(
      (b) => b.id !== id && b.isbn.toLowerCase() === normalizedIsbn
    );
    if (conflict) {
      return res.status(409).json({
        error: `ISBN "${body.isbn.trim()}" is already assigned to "${conflict.title}".`
      });
    }
    book.isbn = body.isbn.trim();
  }

  if (body.title !== undefined) book.title = body.title.trim();
  if (body.author !== undefined) book.author = body.author.trim();
  if (body.genre !== undefined) book.genre = body.genre.trim();
  if (body.year !== undefined) book.year = Number(body.year);
  if (body.status !== undefined) book.status = body.status;

  return res.status(200).json({
    message: `"${book.title}" updated successfully.`,
    book
  });
});

// DELETE /api/books/:id - Delete a book
app.delete('/api/books/:id', (req, res) => {
  const id = parseBookId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: `Invalid book ID "${req.params.id}".` });
  }

  const index = books.findIndex((b) => b.id === id);
  if (index === -1) {
    return res.status(404).json({ error: `Book with ID ${id} not found.` });
  }

  const [deletedBook] = books.splice(index, 1);

  return res.status(200).json({
    message: `"${deletedBook.title}" removed from the library.`,
    book: deletedBook
  });
});

// Unknown API route fallback
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API route ${req.method} ${req.originalUrl} not found.` });
});

app.listen(PORT, () => {
  console.log(`Library Management System running at http://localhost:${PORT}`);
});
