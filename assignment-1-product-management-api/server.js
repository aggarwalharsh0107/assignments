const express = require('express');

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

// In-memory product store
let nextId = 6;
let products = [
  { id: 1, name: 'Wireless Mouse', category: 'Electronics', price: 799, quantity: 45 },
  { id: 2, name: 'Mechanical Keyboard', category: 'Electronics', price: 2999, quantity: 20 },
  { id: 3, name: 'Clean Code', category: 'Books', price: 650, quantity: 15 },
  { id: 4, name: 'Cotton T-Shirt', category: 'Clothing', price: 499, quantity: 60 },
  { id: 5, name: 'Ceramic Coffee Mug', category: 'Home', price: 299, quantity: 35 }
];

// Validate numeric product ID from route params
function parseProductId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

// Validate product fields for POST / PUT requests
function validateProductFields(body, { partial = false } = {}) {
  const errors = [];

  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      errors.push('name must be a non-empty string');
    }
  }

  if (!partial || body.category !== undefined) {
    if (typeof body.category !== 'string' || body.category.trim() === '') {
      errors.push('category must be a non-empty string');
    }
  }

  if (!partial || body.price !== undefined) {
    if (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0) {
      errors.push('price must be a non-negative number');
    }
  }

  if (!partial || body.quantity !== undefined) {
    if (
      typeof body.quantity !== 'number' ||
      !Number.isInteger(body.quantity) ||
      body.quantity < 0
    ) {
      errors.push('quantity must be a non-negative integer');
    }
  }

  return errors;
}

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Product Management REST API is running.',
    endpoints: {
      getAll: 'GET /products',
      getById: 'GET /products/:id',
      getByCategory: 'GET /products/category/:category',
      create: 'POST /products',
      update: 'PUT /products/:id',
      delete: 'DELETE /products/:id'
    }
  });
});

// GET /products - Display all products
app.get('/products', (req, res) => {
  res.status(200).json({
    count: products.length,
    products
  });
});

// GET /products/category/:category - Filter products by category
// Registered before /products/:id so "category" is not treated as an ID
app.get('/products/category/:category', (req, res) => {
  const requestedCategory = req.params.category.trim();
  const matchedProducts = products.filter(
    (product) => product.category.toLowerCase() === requestedCategory.toLowerCase()
  );

  if (matchedProducts.length === 0) {
    return res.status(404).json({
      error: 'Category Not Found',
      message: `No products found in category "${requestedCategory}".`
    });
  }

  return res.status(200).json({
    category: requestedCategory,
    count: matchedProducts.length,
    products: matchedProducts
  });
});

// GET /products/:id - Display a particular product
app.get('/products/:id', (req, res) => {
  const id = parseProductId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: 'Invalid Product ID',
      message: `Product ID "${req.params.id}" must be a positive integer.`
    });
  }

  const product = products.find((item) => item.id === id);
  if (!product) {
    return res.status(404).json({
      error: 'Product Not Found',
      message: `Product with ID ${id} was not found.`
    });
  }

  return res.status(200).json(product);
});

// POST /products - Add a new product
app.post('/products', (req, res) => {
  const body = req.body || {};
  const errors = validateProductFields(body, { partial: false });

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation Failed',
      messages: errors
    });
  }

  const newProduct = {
    id: nextId++,
    name: body.name.trim(),
    category: body.category.trim(),
    price: body.price,
    quantity: body.quantity
  };

  products.push(newProduct);

  return res.status(201).json({
    message: 'Product added successfully.',
    product: newProduct
  });
});

// PUT /products/:id - Update an existing product
app.put('/products/:id', (req, res) => {
  const id = parseProductId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: 'Invalid Product ID',
      message: `Product ID "${req.params.id}" must be a positive integer.`
    });
  }

  const product = products.find((item) => item.id === id);
  if (!product) {
    return res.status(404).json({
      error: 'Product Not Found',
      message: `Cannot update: product with ID ${id} was not found.`
    });
  }

  const body = req.body || {};
  const hasUpdatableField =
    body.name !== undefined ||
    body.category !== undefined ||
    body.price !== undefined ||
    body.quantity !== undefined;

  if (!hasUpdatableField) {
    return res.status(400).json({
      error: 'Empty Update',
      message: 'Provide at least one field to update: name, category, price, or quantity.'
    });
  }

  const errors = validateProductFields(body, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation Failed',
      messages: errors
    });
  }

  if (body.name !== undefined) product.name = body.name.trim();
  if (body.category !== undefined) product.category = body.category.trim();
  if (body.price !== undefined) product.price = body.price;
  if (body.quantity !== undefined) product.quantity = body.quantity;

  return res.status(200).json({
    message: `Product with ID ${id} updated successfully.`,
    product
  });
});

// DELETE /products/:id - Delete a product
app.delete('/products/:id', (req, res) => {
  const id = parseProductId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: 'Invalid Product ID',
      message: `Product ID "${req.params.id}" must be a positive integer.`
    });
  }

  const index = products.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({
      error: 'Product Not Found',
      message: `Cannot delete: product with ID ${id} was not found.`
    });
  }

  const [deletedProduct] = products.splice(index, 1);

  return res.status(200).json({
    message: `Product with ID ${id} deleted successfully.`,
    product: deletedProduct
  });
});

// Fallback for unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route Not Found',
    message: `No route found for ${req.method} ${req.originalUrl}.`
  });
});

app.listen(PORT, () => {
  console.log(`Product Management REST API running at http://localhost:${PORT}`);
});
