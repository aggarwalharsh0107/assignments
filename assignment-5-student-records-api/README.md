# Assignment 5: Student Records REST API with MongoDB

A persistent Student Record Management REST API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)** following a clean MVC-style folder structure.

## Project Structure

```text
assignment-5-student-records-api/
├── config/
│   └── db.js                    # MongoDB connection setup
├── controllers/
│   └── studentController.js     # CRUD business logic & validation
├── models/
│   └── Student.js               # Mongoose Student schema
├── routes/
│   └── studentRoutes.js         # Express route definitions
├── .env.example                 # Environment variable template
├── .gitignore                   # Excludes node_modules and .env
├── package.json
├── README.md
└── server.js                    # Express app entry point
```

## Student Schema Fields

| Field | Type | Rules |
|-------|------|-------|
| `name` | `String` | Required |
| `email` | `String` | Required, Unique (duplicate returns `400 Bad Request`) |
| `age` | `Number` | Required, `min: 18` |
| `course` | `String` | Required |
| `enrollmentDate` | `Date` | Default: `Date.now` |

## Setup & Run

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and update `MONGODB_URI` with your local MongoDB or MongoDB Atlas connection string:
   ```bash
   cp .env.example .env
   ```
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/studentDB
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

Server runs at `http://localhost:3000`.

## API Endpoints

| Method | Route | Description | Status Codes |
|--------|-------|-------------|--------------|
| `POST` | `/students` | Add a new student record | `201`, `400` (validation / duplicate email) |
| `GET` | `/students` | Get all students (supports `?minAge=20`) | `200`, `400` (invalid `minAge`) |
| `GET` | `/students/:id` | Fetch a student by ObjectId | `200`, `400` (invalid ID), `404` |
| `PUT` | `/students/:id` | Update student details using `$set` | `200`, `400` (invalid ID / validation / duplicate email), `404` |
| `DELETE` | `/students/:id` | Delete a student record | `200`, `400` (invalid ID), `404` |

## Sample `curl` Requests

### Add a Student (`POST /students`)

```bash
curl -X POST http://localhost:3000/students \
  -H "Content-Type: application/json" \
  -d '{"name":"Harsh Aggarwal","email":"harsh@example.com","age":21,"course":"B.Tech CSE"}'
```

### Get All Students / Filter by Minimum Age (`GET /students`)

```bash
curl http://localhost:3000/students
curl "http://localhost:3000/students?minAge=20"
```

### Fetch Student by ID (`GET /students/:id`)

```bash
curl http://localhost:3000/students/<OBJECT_ID>
```

### Update Student Using `$set` (`PUT /students/:id`)

```bash
curl -X PUT http://localhost:3000/students/<OBJECT_ID> \
  -H "Content-Type: application/json" \
  -d '{"age":22,"course":"B.Tech AI"}'
```

### Delete a Student (`DELETE /students/:id`)

```bash
curl -X DELETE http://localhost:3000/students/<OBJECT_ID>
```

## Error Handling

- **Invalid ObjectId**: Returns `400 Bad Request` with a clear message before hitting MongoDB.
- **Duplicate Email**: Checked both upfront and via MongoDB error code `11000`, returning `400 Bad Request`.
- **Missing Student**: Returns `404 Not Found`.
- **Validation Errors**: Returns `400 Bad Request` with all field error messages (e.g., `age < 18`).
