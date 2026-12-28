require('dotenv').config();
const express = require('express');
const connectDB = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse incoming JSON request bodies
app.use(express.json());

// Handle malformed JSON payloads cleanly
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON',
      message: 'Please provide a valid JSON request body.'
    });
  }
  return next(err);
});

app.get('/', (req, res) => {
  res.json({
    message: 'Student Records REST API with MongoDB is running.',
    endpoints: {
      create: 'POST /students',
      getAll: 'GET /students (optional: ?minAge=20)',
      getById: 'GET /students/:id',
      update: 'PUT /students/:id',
      delete: 'DELETE /students/:id'
    }
  });
});

app.use('/students', studentRoutes);

// 404 fallback for unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route Not Found',
    message: `No route found for ${req.method} ${req.originalUrl}.`
  });
});

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Student Records REST API running at http://localhost:${PORT}`);
    });
  } catch {
    process.exit(1);
  }
}

startServer();
