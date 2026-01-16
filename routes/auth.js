const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');

// Register
router.post('/register', (req, res) => {
    try {
        const { username, password, displayName } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        if (username.length < 3 || username.length > 30) {
            return res.status(400).json({ error: 'Username must be 3-30 characters' });
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
            return res.status(400).json({ error: 'Username can only contain letters, numbers, underscores, and hyphens' });
        }

        // Check if username exists
        const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username.toLowerCase());
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        // Hash password
        const hashedPassword = bcrypt.hashSync(password, 10);

        // Create user
        const result = db.prepare(`
            INSERT INTO users (username, password, display_name) 
            VALUES (?, ?, ?)
        `).run(username.toLowerCase(), hashedPassword, displayName || username);

        const userId = result.lastInsertRowid;

        // Create default page
        db.prepare(`
            INSERT INTO pages (user_id, slug, title, description, is_public) 
            VALUES (?, ?, ?, ?, ?)
        `).run(userId, 'main', 'My Links', 'My collection of useful links', 1);

        // Create default topics
        const insertTopic = db.prepare(`
            INSERT INTO topics (user_id, name, color) 
            VALUES (?, ?, ?)
        `);
        insertTopic.run(userId, 'Work', '#ef4444');
        insertTopic.run(userId, 'Personal', '#22c55e');
        insertTopic.run(userId, 'Learning', '#3b82f6');

        // Set session
        req.session.userId = userId;
        req.session.username = username.toLowerCase();

        res.json({
            success: true,
            user: {
                id: userId,
                username: username.toLowerCase(),
                displayName: displayName || username
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Failed to register' });
    }
});

// Login
router.post('/login', (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        const user = db.prepare(`
            SELECT id, username, password, display_name, is_public 
            FROM users WHERE username = ?
        `).get(username.toLowerCase());

        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        req.session.userId = user.id;
        req.session.username = user.username;

        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                displayName: user.display_name,
                isPublic: user.is_public === 1
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Failed to login' });
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// Get current user
router.get('/me', (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = db.prepare(`
        SELECT id, username, display_name, bio, readme, avatar_url, cover_color, theme, social_links, is_public, created_at 
        FROM users WHERE id = ?
    `).get(req.session.userId);

    if (!user) {
        return res.status(401).json({ error: 'User not found' });
    }

    res.json({
        user: {
            id: user.id,
            username: user.username,
            displayName: user.display_name,
            bio: user.bio,
            readme: user.readme,
            avatarUrl: user.avatar_url,
            coverColor: user.cover_color,
            theme: user.theme,
            socialLinks: user.social_links,
            isPublic: user.is_public === 1,
            createdAt: user.created_at
        }
    });
});

// Update user settings
router.put('/settings', (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    try {
        const { displayName, bio, readme, avatarUrl, coverColor, theme, socialLinks, isPublic, currentPassword, newPassword } = req.body;

        // Build update query dynamically
        const updates = [];
        const params = [];

        if (displayName !== undefined) {
            updates.push('display_name = ?');
            params.push(displayName);
        }
        if (bio !== undefined) {
            updates.push('bio = ?');
            params.push(bio);
        }
        if (readme !== undefined) {
            updates.push('readme = ?');
            params.push(readme);
        }
        if (avatarUrl !== undefined) {
            updates.push('avatar_url = ?');
            params.push(avatarUrl);
        }
        if (coverColor !== undefined) {
            updates.push('cover_color = ?');
            params.push(coverColor);
        }
        if (theme !== undefined) {
            updates.push('theme = ?');
            params.push(theme);
        }
        if (socialLinks !== undefined) {
            updates.push('social_links = ?');
            params.push(socialLinks);
        }
        if (isPublic !== undefined) {
            updates.push('is_public = ?');
            params.push(isPublic ? 1 : 0);
        }

        if (updates.length > 0) {
            params.push(req.session.userId);
            db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
        }

        // Change password
        if (currentPassword && newPassword) {
            const user = db.prepare('SELECT password FROM users WHERE id = ?').get(req.session.userId);

            if (!bcrypt.compareSync(currentPassword, user.password)) {
                return res.status(400).json({ error: 'Current password is incorrect' });
            }

            const hashedPassword = bcrypt.hashSync(newPassword, 10);
            db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, req.session.userId);
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Settings error:', error);
        res.status(500).json({ error: 'Failed to update settings' });
    }
});

module.exports = router;
