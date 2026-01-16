const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Public user profile page
router.get('/:username', (req, res) => {
    try {
        const username = req.params.username.toLowerCase();

        const user = db.prepare(`
            SELECT id, username, display_name, is_public, created_at 
            FROM users WHERE username = ?
        `).get(username);

        if (!user) {
            return res.status(404).sendFile('404.html', { root: './public' });
        }

        // Check if profile is public or user is viewing their own profile
        const isOwner = req.session.userId === user.id;
        if (!user.is_public && !isOwner) {
            return res.status(403).send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Private Profile - KLink</title>
                    <style>
                        body { font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #f3f4f6; }
                        .container { text-align: center; padding: 2rem; background: white; border-radius: 1rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
                        h1 { color: #6366f1; }
                        a { color: #6366f1; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>🔒 Private Profile</h1>
                        <p>This user's profile is private.</p>
                        <a href="/">Go to KLink</a>
                    </div>
                </body>
                </html>
            `);
        }

        res.sendFile('profile.html', { root: './public' });
    } catch (error) {
        console.error('Public profile error:', error);
        res.status(500).send('Error loading profile');
    }
});

// Get public user data (API)
router.get('/:username/data', (req, res) => {
    try {
        const username = req.params.username.toLowerCase();

        const user = db.prepare(`
            SELECT id, username, display_name, bio, readme, avatar_url, cover_color, theme, social_links, is_public, created_at 
            FROM users WHERE username = ?
        `).get(username);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const isOwner = req.session.userId === user.id;
        if (!user.is_public && !isOwner) {
            return res.status(403).json({ error: 'Profile is private' });
        }

        // Get public pages
        const pagesQuery = isOwner
            ? 'SELECT * FROM pages WHERE user_id = ? ORDER BY sort_order, created_at'
            : 'SELECT * FROM pages WHERE user_id = ? AND is_public = 1 ORDER BY sort_order, created_at';

        const pages = db.prepare(pagesQuery).all(user.id);

        // Get links for each page
        const pagesWithLinks = pages.map(page => {
            const links = db.prepare(`
                SELECT l.*,
                       GROUP_CONCAT(t.id || ':' || t.name || ':' || t.color, '|') as topics_str
                FROM links l
                LEFT JOIN link_topics lt ON l.id = lt.link_id
                LEFT JOIN topics t ON lt.topic_id = t.id
                WHERE l.page_id = ?
                GROUP BY l.id
                ORDER BY l.sort_order, l.created_at DESC
            `).all(page.id);

            const linksWithTopics = links.map(link => {
                const topics = link.topics_str ? link.topics_str.split('|').map(t => {
                    const [id, name, color] = t.split(':');
                    return { id: parseInt(id), name, color };
                }) : [];
                delete link.topics_str;
                return { ...link, topics };
            });

            return { ...page, links: linksWithTopics };
        });

        // Get all topics for the user
        const topics = db.prepare('SELECT * FROM topics WHERE user_id = ? ORDER BY name').all(user.id);

        res.json({
            user: {
                username: user.username,
                displayName: user.display_name,
                bio: user.bio,
                readme: user.readme,
                avatarUrl: user.avatar_url,
                coverColor: user.cover_color,
                theme: user.theme,
                socialLinks: user.social_links,
                createdAt: user.created_at
            },
            pages: pagesWithLinks,
            topics,
            isOwner
        });
    } catch (error) {
        console.error('Public data error:', error);
        res.status(500).json({ error: 'Failed to load data' });
    }
});

// Public page view
router.get('/:username/:pageSlug', (req, res) => {
    try {
        const username = req.params.username.toLowerCase();
        const pageSlug = req.params.pageSlug;

        const user = db.prepare('SELECT id, is_public FROM users WHERE username = ?').get(username);
        if (!user) {
            return res.status(404).sendFile('404.html', { root: './public' });
        }

        const page = db.prepare('SELECT * FROM pages WHERE user_id = ? AND slug = ?').get(user.id, pageSlug);
        if (!page) {
            return res.status(404).sendFile('404.html', { root: './public' });
        }

        const isOwner = req.session.userId === user.id;
        if ((!user.is_public || !page.is_public) && !isOwner) {
            return res.status(403).send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Private Page - KLink</title>
                    <style>
                        body { font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #f3f4f6; }
                        .container { text-align: center; padding: 2rem; background: white; border-radius: 1rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
                        h1 { color: #6366f1; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>🔒 Private Page</h1>
                        <p>This page is private.</p>
                        <a href="/">Go to KLink</a>
                    </div>
                </body>
                </html>
            `);
        }

        res.sendFile('profile.html', { root: './public' });
    } catch (error) {
        console.error('Public page error:', error);
        res.status(500).send('Error loading page');
    }
});

// Track link click from public page
router.post('/click/:linkId', (req, res) => {
    try {
        const linkId = req.params.linkId;
        db.prepare('UPDATE links SET click_count = click_count + 1 WHERE id = ?').run(linkId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to track click' });
    }
});

module.exports = router;
