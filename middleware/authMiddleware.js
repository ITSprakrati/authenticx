// ─────────────────────────────────────────────
//  middleware/authMiddleware.js  —  JWT Guard
// ─────────────────────────────────────────────
//
//  CONCEPT: Express middleware is a function with
//  signature (req, res, next). It sits between the
//  incoming request and your route handler.
//
//  Flow:
//    Request → authMiddleware → route handler → Response
//
//  If the token is invalid, we call res.json() and
//  NEVER call next(), so the route handler is skipped.
//
//  HOW JWT works:
//    A JWT has 3 parts separated by dots:
//      HEADER.PAYLOAD.SIGNATURE
//
//    Header  — algorithm used (HS256)
//    Payload — data we stored (userId, role, exp)
//    Signature — HMAC of header+payload using JWT_SECRET
//
//    Anyone can READ the payload (it's base64, not encrypted).
//    No one can FORGE it without the secret key.
//    jwt.verify() checks the signature — if tampered → throws.
// ─────────────────────────────────────────────

const jwt  = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;

  // ── Step 1: Extract token from Authorization header ──────────
  //
  //  Convention: clients send  "Authorization: Bearer <token>"
  //  We split on the space and take index [1] to get the raw token.
  // ────────────────────────────────────────────────────────────

  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1]; // grab token after "Bearer "
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No token provided.",
    });
  }

  // ── Step 2: Verify the token ──────────────────────────────────
  //
  //  jwt.verify(token, secret) does two things:
  //    a) Checks the signature — was this token made with our secret?
  //    b) Checks expiry — is "exp" claim in the future?
  //
  //  If either check fails, it throws a JsonWebTokenError or
  //  TokenExpiredError which we catch below.
  // ────────────────────────────────────────────────────────────

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // decoded looks like: { id: "64abc...", role: "user", iat: ..., exp: ... }

    // ── Step 3: Attach the user to the request object ──────────
    //
    //  We fetch the user from DB to ensure they still exist and
    //  haven't been deleted. We exclude the password with "-password".
    // ──────────────────────────────────────────────────────────

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Token is valid but user no longer exists.",
      });
    }

    // Attach user to req so route handlers can access it
    req.user = user;

    next(); // ✅ Token is valid — proceed to the route handler

  } catch (error) {
    // jwt.verify throws specific error types we can check
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token has expired. Please log in again.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Invalid token. Authentication failed.",
    });
  }
};

// ── Optional: Role-based access control ─────────────────────────
//
//  Usage in routes:  router.get('/admin', protect, authorize('admin'), handler)
//  authorize() returns a middleware function that checks req.user.role
// ───────────────────────────────────────────────────────────────

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this route.`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
