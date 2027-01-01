# InternHub Backend API

Backend REST API for **InternHub – One Platform. Every Internship Opportunity.** built with Node.js (ES Modules), Express 5, Mongoose 9, and MongoDB Atlas.

---

## Tech Stack
- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 5
- **Database:** MongoDB Atlas + Mongoose 9
- **Auth & Security:** `bcryptjs`, `jsonwebtoken`, `express-rate-limit`, `express-validator`, `cors`, `dotenv`
- **Testing:** Vitest + Supertest

---

## Environment Variables (`server/.env`)

See `.env.example` for the full template:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
NODE_ENV=development
ADMIN_NAME=Admin Officer
ADMIN_EMAIL=admin@internhub.io
ADMIN_PASSWORD=YourStrongAdminPassword123
```

---

## Running Locally

```powershell
cd server
npm install
npm run seed         # Seed 24 sample internships (idempotent)
npm run seed:admin   # Provision initial admin from .env
npm run dev          # Start server with nodemon on port 5000
npm test             # Run Vitest + Supertest automated tests
```

---

## API Endpoints

### Health & Public Internships
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `GET` | `/api/internships` | Public | List internships (`q`, `location`, `category`, `workMode`, `stipendMin`, `duration`, `experienceLevel`, `source`, `sortBy`, `page`, `limit`) |
| `GET` | `/api/internships/:id` | Public | Get single internship by frontend `id` or MongoDB `_id` |

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (Rate limited) | Register a student account (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public (Rate limited) | Login and receive JWT token (`email`, `password`) |
| `GET` | `/api/auth/me` | `Bearer JWT` | Get current authenticated user |

### Student Profile & Skills (`/api/users`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/profile` | `Bearer JWT` | Get authenticated student's profile |
| `PUT` | `/api/users/profile` | `Bearer JWT` | Update `name`, `bio`, `location`, `avatar`, `college`, `educationLevel` |
| `PUT` | `/api/users/skills` | `Bearer JWT` | Replace `skills` array (trimmed, deduplicated, max 50) |
| `POST` | `/api/users/skills` | `Bearer JWT` | Add one (`skill`) or multiple (`skills`) without duplicates |
| `DELETE` | `/api/users/skills/:skill` | `Bearer JWT` | Remove a skill from profile |

### User Bookmarks (`/api/users/bookmarks`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/bookmarks` | `Bearer JWT` | Get current user's populated bookmarks (paginated) |
| `POST` | `/api/users/bookmarks/:internshipId` | `Bearer JWT` | Bookmark an internship |
| `DELETE` | `/api/users/bookmarks/:internshipId` | `Bearer JWT` | Remove a bookmark |
| `GET` | `/api/users/bookmarks/check/:internshipId` | `Bearer JWT` | Check if internship is bookmarked (`{ isBookmarked: boolean }`) |

### Admin Management (Requires `Bearer JWT` + `role === 'admin'`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/internships` | Admin | Create a new internship listing |
| `PUT` | `/api/internships/:id` | Admin | Partially update an existing internship |
| `DELETE` | `/api/internships/:id` | Admin | Delete an internship and clean up bookmarks |
| `GET` | `/api/admin/stats` | Admin | Dashboard stats (totals, category/workMode counts, recent internships) |

---

## Example Requests & Responses

### Update Profile (`PUT /api/users/profile`)
Request:
```json
{
  "name": "Rahul Sharma",
  "bio": "3rd year CSE student building MERN apps",
  "location": "Bengaluru",
  "college": "NIT Delhi",
  "educationLevel": "B.Tech CSE"
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "user": {
    "id": "...",
    "name": "Rahul Sharma",
    "email": "student@example.com",
    "role": "student",
    "skills": [],
    "bio": "3rd year CSE student building MERN apps",
    "location": "Bengaluru",
    "college": "NIT Delhi",
    "educationLevel": "B.Tech CSE"
  }
}
```

### Add Bookmark (`POST /api/users/bookmarks/intern-1`)
Response (`201 Created`):
```json
{
  "success": true,
  "message": "Internship bookmarked successfully",
  "internshipId": "intern-1"
}
```
