# Contact Manager — Full Stack

A full-stack Contact Management application with React frontend and Node.js/Express/MongoDB backend.

## Features

### Frontend (React)
- **CRUD Operations** — Add, view, edit, delete contacts
- **Search** — Real-time search by name, email, or company
- **Filter** — By category (Work, Personal, Family, Other) or Favorites
- **Grid/List Views** — Switch between card grid and table list
- **Bulk Delete** — Select multiple contacts and delete at once
- **Favorites** — Star/unstar any contact
- **Detail Panel** — Click any contact to see full details in a side panel
- **Validation** — Client-side form validation with error messages
- **Persistence** — Data persists via localStorage (demo) or MongoDB (production)
- **Responsive** — Works on desktop and tablet

### Backend (Node.js/Express/MongoDB)
- **RESTful API** — Full CRUD endpoints
- **Validation** — Server-side validation with express-validator
- **Error Handling** — Structured error responses
- **Search & Filter** — Query params for search, category, and favorites
- **Duplicate Detection** — Prevents duplicate emails

## Project Structure

```
contact-manager/
├── frontend/
│   └── index.html          # Self-contained React app (open in browser)
├── backend/
│   ├── server.js           # Express API server
│   └── package.json        # Dependencies
└── README.md
```

## Getting Started

### Frontend (Standalone)
Open `frontend/index.html` directly in any browser — no build step needed.

### Backend Setup
```bash
cd backend
npm install
npm run dev     # Development with hot-reload
# or
npm start       # Production
```

Set environment variables:
```env
MONGODB_URI=mongodb://localhost:27017/contact_manager
PORT=5000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/contacts` | Get all contacts (search & filter support) |
| GET | `/api/contacts/:id` | Get single contact |
| POST | `/api/contacts` | Create new contact |
| PUT | `/api/contacts/:id` | Update contact |
| PATCH | `/api/contacts/:id/favorite` | Toggle favorite |
| DELETE | `/api/contacts/:id` | Delete contact |
| DELETE | `/api/contacts` | Delete multiple contacts |
| GET | `/api/health` | Health check |

### Query Parameters (GET /api/contacts)
- `search` — Search by name, email, or company
- `category` — Filter by category: work | personal | family | other
- `favorite` — Filter favorites: true
- `sort` — Sort field (default: name)
- `order` — Sort order: asc | desc

## Contact Schema

```javascript
{
  name:      String (required, 2-100 chars),
  email:     String (required, valid email, unique),
  phone:     String (optional, valid format),
  company:   String (optional, max 100 chars),
  role:      String (optional, max 100 chars),
  category:  enum: work | personal | family | other,
  notes:     String (optional, max 500 chars),
  favorite:  Boolean (default: false),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

## Connecting Frontend to Backend

In the frontend, replace the in-memory storage with API calls:

```javascript
const API_URL = 'http://localhost:5000/api';

// Fetch contacts
const { data } = await fetch(`${API_URL}/contacts?search=${query}`).then(r => r.json());

// Create contact
await fetch(`${API_URL}/contacts`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(contactData)
});
```
