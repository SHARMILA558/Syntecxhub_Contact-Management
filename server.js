const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { body, validationResult } = require('express-validator');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/contact_manager';

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(mongodb+srv://admin:<db_password>@cluster0.phdpufy.mongodb.net/?appName=Cluster0)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Contact Schema
const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    unique: true
  },
  phone: {
    type: String,
    trim: true,
    match: [/^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/, 'Please enter a valid phone number']
  },
  company: {
    type: String,
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  role: {
    type: String,
    trim: true,
    maxlength: [100, 'Role cannot exceed 100 characters']
  },
  category: {
    type: String,
    enum: ['work', 'personal', 'family', 'other'],
    default: 'other'
  },
  avatar: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  favorite: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const Contact = mongoose.model('Contact', contactSchema);

// Validation middleware
const contactValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Must be a valid email address')
    .normalizeEmail(),
  body('phone')
    .optional({ checkFalsy: true })
    .matches(/^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/)
    .withMessage('Must be a valid phone number'),
  body('category')
    .optional()
    .isIn(['work', 'personal', 'family', 'other'])
    .withMessage('Category must be work, personal, family, or other'),
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
];

// Error handler helper
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

// Routes

// GET /api/contacts - Get all contacts with optional search & filter
app.get('/api/contacts', async (req, res) => {
  try {
    const { search, category, favorite, sort = 'name', order = 'asc' } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    if (category && category !== 'all') query.category = category;
    if (favorite === 'true') query.favorite = true;

    const sortOrder = order === 'desc' ? -1 : 1;
    const contacts = await Contact.find(query).sort({ [sort]: sortOrder });

    res.json({ success: true, count: contacts.length, data: contacts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// GET /api/contacts/:id - Get single contact
app.get('/api/contacts/:id', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    res.json({ success: true, data: contact });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ success: false, message: 'Invalid contact ID' });
    }
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// POST /api/contacts - Create contact
app.post('/api/contacts', contactValidation, handleValidationErrors, async (req, res) => {
  try {
    const existingContact = await Contact.findOne({ email: req.body.email });
    if (existingContact) {
      return res.status(409).json({ success: false, message: 'A contact with this email already exists' });
    }

    const contact = new Contact(req.body);
    await contact.save();
    res.status(201).json({ success: true, data: contact, message: 'Contact created successfully' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A contact with this email already exists' });
    }
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// PUT /api/contacts/:id - Update contact
app.put('/api/contacts/:id', contactValidation, handleValidationErrors, async (req, res) => {
  try {
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    res.json({ success: true, data: contact, message: 'Contact updated successfully' });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ success: false, message: 'Invalid contact ID' });
    }
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A contact with this email already exists' });
    }
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// PATCH /api/contacts/:id/favorite - Toggle favorite
app.patch('/api/contacts/:id/favorite', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    contact.favorite = !contact.favorite;
    await contact.save();
    res.json({ success: true, data: contact, message: `Contact ${contact.favorite ? 'added to' : 'removed from'} favorites` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// DELETE /api/contacts/:id - Delete contact
app.delete('/api/contacts/:id', async (req, res) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    res.json({ success: true, message: 'Contact deleted successfully' });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ success: false, message: 'Invalid contact ID' });
    }
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// DELETE /api/contacts - Delete multiple contacts
app.delete('/api/contacts', async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of contact IDs' });
    }
    const result = await Contact.deleteMany({ _id: { $in: ids } });
    res.json({ success: true, message: `${result.deletedCount} contact(s) deleted successfully` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running', timestamp: new Date() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Something went wrong!', error: err.message });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

module.exports = app;
