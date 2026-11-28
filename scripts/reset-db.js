#!/usr/bin/env node
// scripts/reset-db.js
// Wipes and re-seeds the SQLite database.
// Usage: npm run reset-db

const path = require("path");
const fs = require("fs");

console.log("⚠️  Stop the dev server before running this script (Ctrl+C in the terminal where `npm run dev` is running).");
console.log("");

const DATA_DIR = path.join(__dirname, "..", "data");
const FILES = ["app.db", "app.db-wal", "app.db-shm"];

let anyDeleted = false;
for (const file of FILES) {
  const filePath = path.join(DATA_DIR, file);
  if (fs.existsSync(filePath)) {
    fs.rmSync(filePath);
    console.log("✓ Deleted", filePath);
    anyDeleted = true;
  }
}

if (!anyDeleted) {
  console.log("ℹ  No database files found at", DATA_DIR);
}

// Trigger re-seed by importing the db module.
// We can't easily run TS here, so just delete; the app will re-seed on first request.
console.log("");
console.log("✓ Database will be re-seeded automatically on next server start.");
