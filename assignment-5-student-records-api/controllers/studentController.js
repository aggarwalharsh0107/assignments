const mongoose = require('mongoose');
const Student = require('../models/Student');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
}

function handleMongooseError(res, error) {
  // Duplicate key error (unique email constraint)
  if (error.code === 11000) {
    const duplicateValue = error.keyValue && error.keyValue.email ? ` "${error.keyValue.email}"` : '';
    return res.status(400).json({
      error: 'Duplicate Email',
      message: `A student with email${duplicateValue} already exists.`
    });
  }

  // Mongoose schema validation error
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      error: 'Validation Failed',
      messages
    });
  }

  // Invalid ObjectId cast error
  if (error.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid Student ID',
      message: `The provided ID "${error.value}" is not a valid MongoDB ObjectId.`
    });
  }

  return res.status(500).json({
    error: 'Server Error',
    message: error.message
  });
}

// POST /students - Add a new student record (201 Created)
async function createStudent(req, res) {
  try {
    const { name, email, age, course, enrollmentDate } = req.body || {};

    // Check duplicate email upfront for clear 400 error message
    if (typeof email === 'string' && email.trim() !== '') {
      const existing = await Student.findOne({ email: email.trim().toLowerCase() });
      if (existing) {
        return res.status(400).json({
          error: 'Duplicate Email',
          message: `A student with email "${email.trim().toLowerCase()}" already exists.`
        });
      }
    }

    const student = await Student.create({
      name,
      email,
      age,
      course,
      ...(enrollmentDate !== undefined ? { enrollmentDate } : {})
    });

    return res.status(201).json({
      message: 'Student record created successfully.',
      student
    });
  } catch (error) {
    return handleMongooseError(res, error);
  }
}

// GET /students - Retrieve all students (supports optional ?minAge=20)
async function getAllStudents(req, res) {
  try {
    const filter = {};

    if (req.query.minAge !== undefined && req.query.minAge !== '') {
      const minAge = Number(req.query.minAge);
      if (Number.isNaN(minAge) || minAge < 0) {
        return res.status(400).json({
          error: 'Invalid Query Parameter',
          message: 'Query parameter "minAge" must be a non-negative number.'
        });
      }
      filter.age = { $gte: minAge };
    }

    const students = await Student.find(filter).sort({ enrollmentDate: -1 });

    return res.status(200).json({
      count: students.length,
      filter: req.query.minAge ? { minAge: Number(req.query.minAge) } : null,
      students
    });
  } catch (error) {
    return handleMongooseError(res, error);
  }
}

// GET /students/:id - Fetch a student by MongoDB ObjectId
async function getStudentById(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      error: 'Invalid Student ID',
      message: `"${id}" is not a valid MongoDB ObjectId.`
    });
  }

  try {
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({
        error: 'Student Not Found',
        message: `No student found with ID "${id}".`
      });
    }

    return res.status(200).json(student);
  } catch (error) {
    return handleMongooseError(res, error);
  }
}

// PUT /students/:id - Update a student's age or details using $set
async function updateStudent(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      error: 'Invalid Student ID',
      message: `"${id}" is not a valid MongoDB ObjectId.`
    });
  }

  const allowedFields = ['name', 'email', 'age', 'course', 'enrollmentDate'];
  const updates = {};
  const body = req.body || {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updates[field] = body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      error: 'Empty Update',
      message: `Provide at least one field to update: ${allowedFields.join(', ')}.`
    });
  }

  try {
    if (typeof updates.email === 'string' && updates.email.trim() !== '') {
      const normalizedEmail = updates.email.trim().toLowerCase();
      const conflict = await Student.findOne({ email: normalizedEmail, _id: { $ne: id } });
      if (conflict) {
        return res.status(400).json({
          error: 'Duplicate Email',
          message: `Email "${normalizedEmail}" is already registered to another student.`
        });
      }
      updates.email = normalizedEmail;
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedStudent) {
      return res.status(404).json({
        error: 'Student Not Found',
        message: `Cannot update: no student found with ID "${id}".`
      });
    }

    return res.status(200).json({
      message: 'Student record updated successfully.',
      student: updatedStudent
    });
  } catch (error) {
    return handleMongooseError(res, error);
  }
}

// DELETE /students/:id - Delete a student from the database
async function deleteStudent(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      error: 'Invalid Student ID',
      message: `"${id}" is not a valid MongoDB ObjectId.`
    });
  }

  try {
    const deletedStudent = await Student.findByIdAndDelete(id);
    if (!deletedStudent) {
      return res.status(404).json({
        error: 'Student Not Found',
        message: `Cannot delete: no student found with ID "${id}".`
      });
    }

    return res.status(200).json({
      message: 'Student record deleted successfully.',
      student: deletedStudent
    });
  } catch (error) {
    return handleMongooseError(res, error);
  }
}

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent
};
