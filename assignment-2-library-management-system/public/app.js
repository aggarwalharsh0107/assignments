const API_URL = '/api/books';

const state = {
  books: [],
  pendingDeleteId: null
};

// DOM references
const statTotal = document.getElementById('statTotal');
const statAvailable = document.getElementById('statAvailable');
const statBorrowed = document.getElementById('statBorrowed');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const refreshBtn = document.getElementById('refreshBtn');
const bookTableBody = document.getElementById('bookTableBody');
const lastRequestLog = document.getElementById('lastRequestLog');

// Add/Edit modal references
const openAddBtn = document.getElementById('openAddBtn');
const bookModal = document.getElementById('bookModal');
const modalTitle = document.getElementById('modalTitle');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const bookForm = document.getElementById('bookForm');
const bookIdInput = document.getElementById('bookId');
const titleInput = document.getElementById('titleInput');
const authorInput = document.getElementById('authorInput');
const isbnInput = document.getElementById('isbnInput');
const genreInput = document.getElementById('genreInput');
const yearInput = document.getElementById('yearInput');
const statusInput = document.getElementById('statusInput');
const saveBookBtn = document.getElementById('saveBookBtn');
const formError = document.getElementById('formError');

// Delete modal references
const deleteModal = document.getElementById('deleteModal');
const deleteBookTitle = document.getElementById('deleteBookTitle');
const closeDeleteBtn = document.getElementById('closeDeleteBtn');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

const toastContainer = document.getElementById('toastContainer');

function logRequest(method, path, status) {
  lastRequestLog.textContent = `${method} ${path} → HTTP ${status}`;
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function updateStats(stats) {
  statTotal.textContent = stats.total;
  statAvailable.textContent = stats.available;
  statBorrowed.textContent = stats.borrowed;
}

function renderBooks(books) {
  if (!books.length) {
    bookTableBody.innerHTML =
      '<tr><td colspan="6" class="empty-cell">No books match your current filter. Try adding a new book!</td></tr>';
    return;
  }

  bookTableBody.innerHTML = books
    .map((book) => {
      const isAvailable = book.status === 'Available';
      const badgeClass = isAvailable ? 'badge-available' : 'badge-borrowed';
      return `
        <tr>
          <td>
            <div class="book-title">${escapeHtml(book.title)}</div>
            <div class="book-author">${escapeHtml(book.author)}</div>
          </td>
          <td class="mono">${escapeHtml(book.isbn)}</td>
          <td>${escapeHtml(book.genre)}</td>
          <td>${book.year}</td>
          <td>
            <button
              class="badge ${badgeClass}"
              type="button"
              data-action="toggle"
              data-id="${book.id}"
              title="Click to toggle status"
            >
              ${escapeHtml(book.status)}
            </button>
          </td>
          <td class="actions-col">
            <div class="row-actions">
              <button class="btn btn-secondary btn-sm" type="button" data-action="edit" data-id="${book.id}">
                Edit
              </button>
              <button class="btn btn-ghost-danger btn-sm" type="button" data-action="delete" data-id="${book.id}">
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

// GET /api/books
async function fetchBooks() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (statusFilter.value !== 'All') params.set('status', statusFilter.value);

  const query = params.toString() ? `?${params.toString()}` : '';
  const path = `${API_URL}${query}`;

  try {
    const response = await fetch(path);
    const data = await response.json();
    logRequest('GET', path, response.status);

    if (!response.ok) {
      throw new Error(data.error || 'Failed to load books.');
    }

    state.books = data.books;
    updateStats(data.stats);
    renderBooks(data.books);
  } catch (error) {
    showToast(error.message, 'error');
    bookTableBody.innerHTML =
      '<tr><td colspan="6" class="empty-cell">Could not load books from the server.</td></tr>';
  }
}

function openBookModal(book = null) {
  formError.classList.add('hidden');
  formError.textContent = '';

  if (book) {
    modalTitle.textContent = 'Edit Book';
    saveBookBtn.textContent = 'Update Book';
    bookIdInput.value = book.id;
    titleInput.value = book.title;
    authorInput.value = book.author;
    isbnInput.value = book.isbn;
    genreInput.value = book.genre;
    yearInput.value = book.year;
    statusInput.value = book.status;
  } else {
    modalTitle.textContent = 'Add New Book';
    saveBookBtn.textContent = 'Add Book';
    bookForm.reset();
    bookIdInput.value = '';
    yearInput.value = new Date().getFullYear();
    statusInput.value = 'Available';
  }

  bookModal.classList.remove('hidden');
  titleInput.focus();
}

function closeBookModal() {
  bookModal.classList.add('hidden');
}

function openDeleteModal(book) {
  state.pendingDeleteId = book.id;
  deleteBookTitle.textContent = `"${book.title}"`;
  deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
  state.pendingDeleteId = null;
  deleteModal.classList.add('hidden');
}

// POST /api/books or PUT /api/books/:id
bookForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  formError.classList.add('hidden');

  const id = bookIdInput.value;
  const payload = {
    title: titleInput.value.trim(),
    author: authorInput.value.trim(),
    isbn: isbnInput.value.trim(),
    genre: genreInput.value.trim(),
    year: Number(yearInput.value),
    status: statusInput.value
  };

  const method = id ? 'PUT' : 'POST';
  const path = id ? `${API_URL}/${id}` : API_URL;

  try {
    const response = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    logRequest(method, path, response.status);

    if (!response.ok) {
      formError.textContent = data.error || 'Could not save book.';
      formError.classList.remove('hidden');
      return;
    }

    closeBookModal();
    showToast(data.message, 'success');
    await fetchBooks();
  } catch (error) {
    formError.textContent = error.message;
    formError.classList.remove('hidden');
  }
});

// Table row actions: toggle status (PUT), edit (modal), delete (modal)
bookTableBody.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const id = Number(button.dataset.id);
  const action = button.dataset.action;
  const book = state.books.find((item) => item.id === id);
  if (!book) return;

  if (action === 'edit') {
    openBookModal(book);
  } else if (action === 'delete') {
    openDeleteModal(book);
  } else if (action === 'toggle') {
    const nextStatus = book.status === 'Available' ? 'Borrowed' : 'Available';
    const path = `${API_URL}/${id}`;
    try {
      const response = await fetch(path, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await response.json();
      logRequest('PUT', path, response.status);

      if (!response.ok) {
        throw new Error(data.error || 'Could not update status.');
      }

      showToast(`"${book.title}" marked as ${nextStatus}.`, 'success');
      await fetchBooks();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }
});

// DELETE /api/books/:id
confirmDeleteBtn.addEventListener('click', async () => {
  const id = state.pendingDeleteId;
  if (!id) return;

  const path = `${API_URL}/${id}`;
  try {
    const response = await fetch(path, { method: 'DELETE' });
    const data = await response.json();
    logRequest('DELETE', path, response.status);

    if (!response.ok) {
      throw new Error(data.error || 'Could not delete book.');
    }

    closeDeleteModal();
    showToast(data.message, 'success');
    await fetchBooks();
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// Controls & modal bindings
let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(fetchBooks, 180);
});
statusFilter.addEventListener('change', fetchBooks);
refreshBtn.addEventListener('click', fetchBooks);

openAddBtn.addEventListener('click', () => openBookModal());
closeModalBtn.addEventListener('click', closeBookModal);
cancelModalBtn.addEventListener('click', closeBookModal);
closeDeleteBtn.addEventListener('click', closeDeleteModal);
cancelDeleteBtn.addEventListener('click', closeDeleteModal);

bookModal.addEventListener('click', (event) => {
  if (event.target === bookModal) closeBookModal();
});
deleteModal.addEventListener('click', (event) => {
  if (event.target === deleteModal) closeDeleteModal();
});

// Initial load
fetchBooks();
