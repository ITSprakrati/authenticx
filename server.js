// ─────────────────────────────────────────────
//  server.js  —  Application Entry Point
// ─────────────────────────────────────────────
//
//  This file ties everything together:
//    1. Load environment variables
//    2. Connect to MongoDB
//    3. Create and configure Express app
//    4. Mount routes
//    5. Start the HTTP server
// ─────────────────────────────────────────────

// ── Load .env variables FIRST ────────────────────────────────────
//  dotenv reads .env file and puts each key onto process.env
//  Must be called before any other module that reads process.env
require("dotenv").config();

const express    = require("express");
const connectDB  = require("./config/db");
const authRoutes = require("./routes/authRoutes");

// ── Connect to MongoDB ────────────────────────────────────────────
connectDB();

// ── Create Express Application ────────────────────────────────────
const app = express();

// ── Global Middleware ─────────────────────────────────────────────

// express.json() parses incoming requests with JSON bodies.
// Without this, req.body is undefined when clients POST JSON.
// It sets Content-Type: application/json automatically.
app.use(express.json());

// express.urlencoded() parses form-submitted data (optional but good practice)
app.use(express.urlencoded({ extended: true }));

// ── Security Headers (manual — no helmet dependency) ─────────────
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

// ── Health Check Route ────────────────────────────────────────────
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Auth API is running",
    version: "1.0.0",
    endpoints: {
      register: "POST /api/auth/register",
      login:    "POST /api/auth/login",
      profile:  "GET  /api/auth/profile  (Protected)",
      admin:    "GET  /api/auth/admin    (Protected + Admin)",
    },
  });
});

// ── Mount Auth Routes ─────────────────────────────────────────────
//
//  All routes defined in authRoutes.js will be prefixed with /api/auth
//  e.g. router.post('/register') becomes POST /api/auth/register
app.use("/api/auth", authRoutes);

// ── 404 Handler — catches any unmatched routes ────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// ── Global Error Handler ──────────────────────────────────────────
//
//  Express recognizes a 4-argument function as an error handler.
//  Call next(error) from any middleware to land here.
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// ── Start HTTP Server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║     Auth System Server Started           ║
╠══════════════════════════════════════════╣
║  Port    : ${PORT}                           ║
║  Mode    : ${process.env.NODE_ENV || "development"}                 ║
║  DB      : MongoDB                       ║
╠══════════════════════════════════════════╣
║  POST  /api/auth/register                ║
║  POST  /api/auth/login                   ║
║  GET   /api/auth/profile   [Protected]   ║
║  GET   /api/auth/admin     [Admin Only]  ║
╚══════════════════════════════════════════╝
  `);
});
