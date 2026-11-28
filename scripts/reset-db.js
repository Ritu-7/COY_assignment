#!/usr/bin/env node
// scripts/reset-db.js
// Wipes and re-seeds the SQLite database.
// Usage: npm run reset-db

const path = require("path");
const fs = require("fs");

const DB_PATH = path.join(__dirname, "..", "data", "app.db");

if (fs.existsSync(DB_PATH)) {
  fs.rmSync(DB_PATH);
  console.log("✓ Deleted", DB_PATH);
} else {
  console.log("ℹ  No database found at", DB_PATH);
}

// Trigger re-seed by importing the db module
// We can't easily run TS here, so just delete; the app will re-seed on first request.
console.log("✓ Database will be re-seeded automatically on next server start.");
