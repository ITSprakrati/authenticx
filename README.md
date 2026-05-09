# 🔐 User Authentication System

A clean, concept-driven JWT authentication system built with **Node.js**, **Express**, and **MongoDB**.  
Every line is commented to explain *why*, not just *what*.

---

## 📁 Project Structure

```
auth-system/
├── server.js                  # Entry point — app setup & server start
├── .env.example               # Environment variable template
├── package.json
│
├── config/
│   └── db.js                  # MongoDB connection via Mongoose
│
├── models/
│   └── User.js                # User schema + pre-save hash hook + comparePassword()
│
├── middleware/
│   └── authMiddleware.js      # JWT verification guard (protect + authorize)
│
├── controllers/
│   └── authController.js      # Register, Login, Profile, Admin logic
│
└── routes/
    └── authRoutes.js          # Route definitions — maps URLs to controllers
```

---

## ⚙️ Setup & Run

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env and fill in your MongoDB URI and JWT secret
```

### 3. Start the server
```bash
# Development (auto-restarts with nodemon)
npm run dev

# Production
npm start
```

Server starts on `http://localhost:5000`

---

## 🛣️ API Endpoints

### Base URL: `http://localhost:5000`

| Method | Endpoint              | Access    | Description              |
|--------|-----------------------|-----------|--------------------------|
| GET    | `/`                   | Public    | Health check             |
| POST   | `/api/auth/register`  | Public    | Register a new user      |
| POST   | `/api/auth/login`     | Public    | Login and get JWT token  |
| GET    | `/api/auth/profile`   | Protected | Get logged-in user info  |
| GET    | `/api/auth/admin`     | Admin     | Admin-only route example |

---

## 📬 Request / Response Examples

### Register — `POST /api/auth/register`

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Account created successfully.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64abc123...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "createdAt": "2024-05-09T..."
  }
}
```

---

### Login — `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "secret123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { ... }
}
```

---

### Profile — `GET /api/auth/profile`

**Headers:**
```
Authorization: Bearer <your_jwt_token>
```

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "64abc123...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

---

## 🧠 Core Concepts Explained

### 1. Password Hashing (bcrypt)
```
Plain Text Password  →  bcrypt.hash()  →  $2a$10$xyz...abc (stored in DB)
Login Attempt        →  bcrypt.compare(candidate, hash)  →  true / false
```
- bcrypt is **one-way** — the hash cannot be reversed
- `saltRounds: 10` means 2¹⁰ = 1024 iterations → slow on purpose (defeats brute force)
- The salt is embedded in the hash string, so no separate salt column needed

### 2. JSON Web Token (JWT)
```
jwt.sign({ id, role }, SECRET, { expiresIn: '7d' })
→ eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9   ← Header (base64)
  .eyJpZCI6IjY0YWJjLi4uIiwicm9sZSI6InVzZXIifQ  ← Payload (base64)
  .HMAC_SIGNATURE                          ← Signed with SECRET
```
- **Anyone** can decode the header & payload (not encrypted)
- **No one** can forge a signature without the SECRET
- `jwt.verify()` checks signature + expiry atomically

### 3. Middleware Chain
```
Request
  → express.json()           (parse body)
  → protect()                (verify JWT → set req.user)
  → authorize('admin')       (check role)
  → Controller               (business logic)
  → Response
```

### 4. select: false on password field
The password field has `select: false` in the schema.  
This means `User.findOne()` never returns the password by default.  
Only `User.findOne().select('+password')` includes it — used only in login.

---

## 🔒 Security Practices Used

| Practice | Where |
|---|---|
| Password never stored in plain text | `User.js` pre-save hook |
| Password never returned in responses | `select: false` + `sanitizeUser()` |
| Generic error message on failed login | `authController.js` login |
| JWT expiry enforced | `jwt.verify()` in middleware |
| Role-based access control | `authorize()` middleware |
| Environment variables for secrets | `.env` + `dotenv` |

---

## 🧪 Testing with cURL

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","password":"pass1234"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"pass1234"}'

# Profile (replace TOKEN with value from login response)
curl http://localhost:5000/api/auth/profile \
  -H "Authorization: Bearer TOKEN"
```
