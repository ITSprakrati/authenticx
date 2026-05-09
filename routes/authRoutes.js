// ─────────────────────────────────────────────
//  routes/authRoutes.js  —  Auth Route Definitions
// ─────────────────────────────────────────────
//
//  Express Router is a mini-application capable of
//  performing middleware and routing functions.
//
//  All routes here are mounted at /api/auth in server.js
//  So router.post('/register') = POST /api/auth/register
// ─────────────────────────────────────────────

const express = require("express");
const router  = express.Router();

const { register, login, getProfile, adminOnly } = require("../controllers/authController");
const { protect, authorize } = require("../middleware/authMiddleware");

// ── Public Routes (no token required) ───────────────────────────

// POST /api/auth/register
router.post("/register", register);

// POST /api/auth/login
router.post("/login", login);

// ── Protected Routes (valid JWT required) ───────────────────────
//
//  Middleware chain:  protect → controller
//  protect() validates the JWT before getProfile() runs.
//  If protect fails, controller is never called.

// GET /api/auth/profile
router.get("/profile", protect, getProfile);

// ── Role-Protected Route (JWT + admin role required) ─────────────
//
//  Middleware chain:  protect → authorize('admin') → controller
//  Two guards in sequence — must pass both.

// GET /api/auth/admin
router.get("/admin", protect, authorize("admin"), adminOnly);

module.exports = router;
