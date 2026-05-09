// ─────────────────────────────────────────────
//  config/db.js  —  MongoDB Connection
// ─────────────────────────────────────────────
//
//  WHY: We separate DB logic from server.js so
//  it can be reused, tested, and swapped easily.
//
//  HOW mongoose.connect() works:
//    - Opens a connection pool to MongoDB
//    - Returns a Promise (so we await it)
//    - Once connected, all mongoose Models share
//      this single connection automatically
// ─────────────────────────────────────────────

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // mongoose.connect returns a Connection object
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Failed: ${error.message}`);
    // Exit process with failure code so the OS / PM2 can restart the app
    process.exit(1);
  }
};

module.exports = connectDB;
