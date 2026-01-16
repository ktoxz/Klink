const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
    console.log('Data directory does not exist, nothing to migrate.');
    process.exit(0);
}

const dbPath = path.join(dataDir, 'klink.db');
if (!fs.existsSync(dbPath)) {
    console.log('Database does not exist, nothing to migrate.');
    process.exit(0);
}

const db = new Database(dbPath);

console.log('Running database migrations...');

// Check if columns exist and add them if not
function columnExists(table, column) {
    const result = db.prepare(`PRAGMA table_info(${table})`).all();
    return result.some(col => col.name === column);
}

// Add new columns to users table
const newColumns = [
    { name: 'bio', type: 'TEXT' },
    { name: 'avatar_url', type: 'TEXT' },
    { name: 'cover_color', type: "TEXT DEFAULT '#6366f1'" },
    { name: 'theme', type: "TEXT DEFAULT 'default'" },
    { name: 'social_links', type: 'TEXT' },
    { name: 'readme', type: 'TEXT' }
];

for (const col of newColumns) {
    if (!columnExists('users', col.name)) {
        console.log(`Adding column: users.${col.name}`);
        db.prepare(`ALTER TABLE users ADD COLUMN ${col.name} ${col.type}`).run();
    } else {
        console.log(`Column already exists: users.${col.name}`);
    }
}

console.log('Migration completed successfully!');
db.close();
