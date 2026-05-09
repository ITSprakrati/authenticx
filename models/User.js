// ─────────────────────────────────────────────
//  models/User.js  —  User Schema & Model
// ─────────────────────────────────────────────
//
//  A Mongoose Schema defines:
//    • Shape  — which fields exist
//    • Types  — String, Number, Boolean, Date…
//    • Rules  — required, unique, minlength…
//
//  A Mongoose Model wraps the schema and gives
//  you methods: User.create(), User.findOne()…
// ─────────────────────────────────────────────

const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");

// ── 1. Define the shape of a user document ──
const userSchema = new mongoose.Schema(
  {
    name: {
      type:     String,
      required: [true, "Name is required"],
      trim:     true,            // strips leading/trailing spaces
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },

    email: {
      type:     String,
      required: [true, "Email is required"],
      unique:   true,            // MongoDB creates a unique index
      lowercase: true,           // always stored in lowercase
      trim:     true,
      match: [
        /^\S+@\S+\.\S+$/,        // simple email regex
        "Please provide a valid email address",
      ],
    },

    password: {
      type:      String,
      required:  [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      // select: false means this field is NOT returned by default
      // in queries — you must explicitly ask for it with .select('+password')
      select: false,
    },

    role: {
      type:    String,
      enum:    ["user", "admin"],   // only these two values allowed
      default: "user",
    },

    createdAt: {
      type:    Date,
      default: Date.now,
    },
  },
  {
    // Adds createdAt & updatedAt timestamps automatically
    timestamps: true,
  }
);

// ── 2. Pre-save Hook — Hash password before saving ──────────────
//
//  CONCEPT: Mongoose middleware (hooks) run at specific lifecycle
//  points. "pre('save')" fires BEFORE a document is written to DB.
//
//  WHY hash passwords?
//    Plain-text passwords in a DB are catastrophic if breached.
//    bcrypt turns "mypassword" → "$2a$10$xxxxxxxxxxxxxx" (irreversible).
//
//  HOW bcrypt works:
//    bcrypt.genSalt(10) → generates a random "salt" (10 = cost factor)
//    bcrypt.hash(password, salt) → hashes password + salt together
//    Cost factor 10 means 2^10 = 1024 rounds of hashing → slow by design
//    Slow = brute-force attacks take much longer
// ───────────────────────────────────────────────────────────────

userSchema.pre("save", async function (next) {
  // "this" refers to the current document being saved

  // Only re-hash if the password field was actually changed
  // (prevents re-hashing on unrelated updates like changing name)
  if (!this.isModified("password")) {
    return next();
  }

  // Generate a salt with cost factor 10
  const salt = await bcrypt.genSalt(10);

  // Hash the plain-text password using the salt
  this.password = await bcrypt.hash(this.password, salt);

  next(); // proceed to save
});

// ── 3. Instance Method — Compare passwords at login ─────────────
//
//  Instance methods are available on every document (row).
//  e.g.  const user = await User.findOne(...)
//        await user.comparePassword("enteredPassword")
//
//  bcrypt.compare() hashes the candidate and compares it to the
//  stored hash — it never "decrypts" (bcrypt is one-way).
// ───────────────────────────────────────────────────────────────

userSchema.methods.comparePassword = async function (candidatePassword) {
  // this.password is the hashed password stored in DB
  return await bcrypt.compare(candidatePassword, this.password);
};

// ── 4. Compile Schema into a Model and export ────────────────────
//
//  mongoose.model("User", userSchema) creates (or reuses) a
//  collection called "users" (mongoose lowercases + pluralises).
// ───────────────────────────────────────────────────────────────

const User = mongoose.model("User", userSchema);

module.exports = User;
