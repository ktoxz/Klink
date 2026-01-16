const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'klink.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        display_name TEXT,
        bio TEXT,
        avatar_url TEXT,
        cover_color TEXT DEFAULT '#6366f1',
        theme TEXT DEFAULT 'default',
        social_links TEXT,
        is_public INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Pages table (each user can have multiple pages)
    CREATE TABLE IF NOT EXISTS pages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        slug TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        is_public INTEGER DEFAULT 1,
        sort_order INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, slug)
    );

    -- Topics table
    CREATE TABLE IF NOT EXISTS topics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        color TEXT DEFAULT '#6366f1',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, name)
    );

    -- Links table
    CREATE TABLE IF NOT EXISTS links (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        page_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        short_code TEXT UNIQUE,
        description TEXT,
        article TEXT,
        favicon TEXT,
        sort_order INTEGER DEFAULT 0,
        click_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
    );

    -- Link-Topic relationship (many-to-many)
    CREATE TABLE IF NOT EXISTS link_topics (
        link_id INTEGER NOT NULL,
        topic_id INTEGER NOT NULL,
        PRIMARY KEY (link_id, topic_id),
        FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE,
        FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
    );

    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_pages_user_id ON pages(user_id);
    CREATE INDEX IF NOT EXISTS idx_links_page_id ON links(page_id);
    CREATE INDEX IF NOT EXISTS idx_links_short_code ON links(short_code);
    CREATE INDEX IF NOT EXISTS idx_link_topics_link_id ON link_topics(link_id);
    CREATE INDEX IF NOT EXISTS idx_link_topics_topic_id ON link_topics(topic_id);
`);

// Create demo user
const demoPassword = bcrypt.hashSync('demo123', 10);
try {
    const insertUser = db.prepare(`
        INSERT OR IGNORE INTO users (username, password, display_name, is_public) 
        VALUES (?, ?, ?, ?)
    `);
    insertUser.run('demo', demoPassword, 'Demo User', 1);

    // Get the demo user id
    const user = db.prepare('SELECT id FROM users WHERE username = ?').get('demo');

    if (user) {
        // Create default page for demo user
        const insertPage = db.prepare(`
            INSERT OR IGNORE INTO pages (user_id, slug, title, description, is_public) 
            VALUES (?, ?, ?, ?, ?)
        `);
        insertPage.run(user.id, 'main', 'My Links', 'My collection of useful links', 1);

        // Create some default topics
        const insertTopic = db.prepare(`
            INSERT OR IGNORE INTO topics (user_id, name, color) 
            VALUES (?, ?, ?)
        `);
        insertTopic.run(user.id, 'Work', '#ef4444');
        insertTopic.run(user.id, 'Personal', '#22c55e');
        insertTopic.run(user.id, 'Learning', '#3b82f6');
        insertTopic.run(user.id, 'Entertainment', '#f59e0b');
    }

    console.log('✅ Database initialized successfully!');
    console.log('📝 Demo account created:');
    console.log('   Username: demo');
    console.log('   Password: demo123');
} catch (err) {
    console.error('Error initializing database:', err);
}

db.close();
