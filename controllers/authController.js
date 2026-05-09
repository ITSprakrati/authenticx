// ─────────────────────────────────────────────
//  controllers/authController.js
// ─────────────────────────────────────────────
//
//  Controllers contain the actual business logic.
//  They are plain async functions: (req, res) => {}
//
//  Keeping them separate from routes keeps each file
//  focused — routes map URLs, controllers do the work.
// ─────────────────────────────────────────────

const jwt  = require("jsonwebtoken");
const User = require("../models/User");

// ── Helper: Generate a JWT ───────────────────────────────────────
//
//  jwt.sign(payload, secret, options) creates a signed token.
//
//  Payload  — data embedded in the token (keep it small — no passwords!)
//  Secret   — our private key used to sign (from .env)
//  Options  — expiresIn sets the exp claim automatically
//
//  The returned string is the JWT:
//    eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.<payload>.<signature>
// ───────────────────────────────────────────────────────────────

const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role: role },   // payload
    process.env.JWT_SECRET,       // secret
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" } // options
  );
};

// ── Helper: Build a safe user object (no password) ───────────────
const sanitizeUser = (user) => ({
  id:        user._id,
  name:      user.name,
  email:     user.email,
  role:      user.role,
  createdAt: user.createdAt,
});

// ════════════════════════════════════════════
//  @route   POST /api/auth/register
//  @desc    Register a new user
//  @access  Public
// ════════════════════════════════════════════
//
//  Steps:
//    1. Extract fields from request body
//    2. Check if email is already taken
//    3. Create user (password is hashed in the model's pre-save hook)
//    4. Generate JWT
//    5. Return token + user data
// ════════════════════════════════════════════

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // ── Validate required fields ──────────────────────────────
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email, and password.",
      });
    }

    // ── Check for duplicate email ─────────────────────────────
    //  findOne returns null if not found, a document if found.
    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.status(409).json({   // 409 Conflict
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // ── Create the user document ──────────────────────────────
    //  User.create() is shorthand for: new User({...}).save()
    //  The pre-save hook in User.js will hash the password.
    const user = await User.create({ name, email, password });

    // ── Sign a JWT for this new user ──────────────────────────
    const token = generateToken(user._id, user.role);

    // ── Respond with 201 Created ──────────────────────────────
    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token,
      user: sanitizeUser(user),
    });

  } catch (error) {
    // Mongoose validation errors (e.g. invalid email format, too short password)
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }

    console.error("Register Error:", error);
    return res.status(500).json({ success: false, message: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  @route   POST /api/auth/login
//  @desc    Authenticate user & return token
//  @access  Public
// ════════════════════════════════════════════
//
//  Steps:
//    1. Extract email & password from body
//    2. Find user by email (include password field — it's select:false)
//    3. Compare passwords using bcrypt (via model method)
//    4. Generate JWT
//    5. Return token + user data
// ════════════════════════════════════════════

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // ── Validate fields ───────────────────────────────────────
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password.",
      });
    }

    // ── Find user — MUST use .select('+password') ─────────────
    //  Because password has select:false in the schema, mongoose
    //  excludes it by default. We re-include it only here for
    //  the login comparison, then it never leaves the server.
    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

    if (!user) {
      // Use a generic message — don't reveal whether email exists
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // ── Compare candidate password against stored hash ────────
    //  user.comparePassword() calls bcrypt.compare() internally
    //  (defined as an instance method in User.js)
    const isPasswordMatch = await user.comparePassword(password);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // ── Sign JWT ──────────────────────────────────────────────
    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: sanitizeUser(user),
    });

  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({ success: false, message: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  @route   GET /api/auth/profile
//  @desc    Get logged-in user's profile
//  @access  Private (requires valid JWT)
// ════════════════════════════════════════════
//
//  The "protect" middleware (authMiddleware.js) runs first.
//  It verifies the token and attaches req.user.
//  This controller just reads req.user — no DB call needed.
// ════════════════════════════════════════════

const getProfile = async (req, res) => {
  try {
    // req.user was set by the protect middleware
    return res.status(200).json({
      success: true,
      user: sanitizeUser(req.user),
    });
  } catch (error) {
    console.error("Profile Error:", error);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

// ════════════════════════════════════════════
//  @route   GET /api/auth/admin
//  @desc    Admin-only route example
//  @access  Private + Admin role
// ════════════════════════════════════════════

const adminOnly = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: `Welcome Admin ${req.user.name}! You have elevated access.`,
  });
};

module.exports = { register, login, getProfile, adminOnly };
