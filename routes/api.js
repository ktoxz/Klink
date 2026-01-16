const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { nanoid } = require('nanoid');

// Auth middleware
const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
    }
    next();
};

// ============== PAGES ==============

// Get all pages for current user
router.get('/pages', requireAuth, (req, res) => {
    try {
        const pages = db.prepare(`
            SELECT p.*, 
                   (SELECT COUNT(*) FROM links WHERE page_id = p.id) as link_count
            FROM pages p 
            WHERE p.user_id = ? 
            ORDER BY p.sort_order, p.created_at
        `).all(req.session.userId);

        res.json({ pages });
    } catch (error) {
        console.error('Get pages error:', error);
        res.status(500).json({ error: 'Failed to get pages' });
    }
});

// Create page
router.post('/pages', requireAuth, (req, res) => {
    try {
        const { title, description, isPublic } = req.body;

        if (!title) {
            return res.status(400).json({ error: 'Title is required' });
        }

        // Generate slug from title
        let slug = title.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

        // Check if slug exists and make it unique
        const existing = db.prepare('SELECT id FROM pages WHERE user_id = ? AND slug = ?')
            .get(req.session.userId, slug);

        if (existing) {
            slug = `${slug}-${Date.now()}`;
        }

        const result = db.prepare(`
            INSERT INTO pages (user_id, slug, title, description, is_public) 
            VALUES (?, ?, ?, ?, ?)
        `).run(req.session.userId, slug, title, description || '', isPublic !== false ? 1 : 0);

        const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(result.lastInsertRowid);

        res.json({ success: true, page });
    } catch (error) {
        console.error('Create page error:', error);
        res.status(500).json({ error: 'Failed to create page' });
    }
});

// Update page
router.put('/pages/:id', requireAuth, (req, res) => {
    try {
        const { title, description, isPublic, sortOrder } = req.body;
        const pageId = req.params.id;

        // Verify ownership
        const page = db.prepare('SELECT * FROM pages WHERE id = ? AND user_id = ?')
            .get(pageId, req.session.userId);

        if (!page) {
            return res.status(404).json({ error: 'Page not found' });
        }

        const updates = [];
        const params = [];

        if (title !== undefined) {
            updates.push('title = ?');
            params.push(title);
        }
        if (description !== undefined) {
            updates.push('description = ?');
            params.push(description);
        }
        if (isPublic !== undefined) {
            updates.push('is_public = ?');
            params.push(isPublic ? 1 : 0);
        }
        if (sortOrder !== undefined) {
            updates.push('sort_order = ?');
            params.push(sortOrder);
        }

        if (updates.length > 0) {
            params.push(pageId);
            db.prepare(`UPDATE pages SET ${updates.join(', ')} WHERE id = ?`).run(...params);
        }

        const updatedPage = db.prepare('SELECT * FROM pages WHERE id = ?').get(pageId);
        res.json({ success: true, page: updatedPage });
    } catch (error) {
        console.error('Update page error:', error);
        res.status(500).json({ error: 'Failed to update page' });
    }
});

// Delete page
router.delete('/pages/:id', requireAuth, (req, res) => {
    try {
        const pageId = req.params.id;

        // Verify ownership
        const page = db.prepare('SELECT * FROM pages WHERE id = ? AND user_id = ?')
            .get(pageId, req.session.userId);

        if (!page) {
            return res.status(404).json({ error: 'Page not found' });
        }

        // Check if this is the only page
        const pageCount = db.prepare('SELECT COUNT(*) as count FROM pages WHERE user_id = ?')
            .get(req.session.userId).count;

        if (pageCount <= 1) {
            return res.status(400).json({ error: 'Cannot delete the only page' });
        }

        db.prepare('DELETE FROM pages WHERE id = ?').run(pageId);
        res.json({ success: true });
    } catch (error) {
        console.error('Delete page error:', error);
        res.status(500).json({ error: 'Failed to delete page' });
    }
});

// ============== TOPICS ==============

// Get all topics for current user
router.get('/topics', requireAuth, (req, res) => {
    try {
        const topics = db.prepare(`
            SELECT t.*, 
                   (SELECT COUNT(*) FROM link_topics WHERE topic_id = t.id) as link_count
            FROM topics t 
            WHERE t.user_id = ? 
            ORDER BY t.name
        `).all(req.session.userId);

        res.json({ topics });
    } catch (error) {
        console.error('Get topics error:', error);
        res.status(500).json({ error: 'Failed to get topics' });
    }
});

// Create topic
router.post('/topics', requireAuth, (req, res) => {
    try {
        const { name, color } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const result = db.prepare(`
            INSERT INTO topics (user_id, name, color) 
            VALUES (?, ?, ?)
        `).run(req.session.userId, name, color || '#6366f1');

        const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(result.lastInsertRowid);
        res.json({ success: true, topic });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(400).json({ error: 'Topic already exists' });
        }
        console.error('Create topic error:', error);
        res.status(500).json({ error: 'Failed to create topic' });
    }
});

// Update topic
router.put('/topics/:id', requireAuth, (req, res) => {
    try {
        const { name, color } = req.body;
        const topicId = req.params.id;

        const topic = db.prepare('SELECT * FROM topics WHERE id = ? AND user_id = ?')
            .get(topicId, req.session.userId);

        if (!topic) {
            return res.status(404).json({ error: 'Topic not found' });
        }

        db.prepare('UPDATE topics SET name = ?, color = ? WHERE id = ?')
            .run(name || topic.name, color || topic.color, topicId);

        const updatedTopic = db.prepare('SELECT * FROM topics WHERE id = ?').get(topicId);
        res.json({ success: true, topic: updatedTopic });
    } catch (error) {
        console.error('Update topic error:', error);
        res.status(500).json({ error: 'Failed to update topic' });
    }
});

// Delete topic
router.delete('/topics/:id', requireAuth, (req, res) => {
    try {
        const topicId = req.params.id;

        const topic = db.prepare('SELECT * FROM topics WHERE id = ? AND user_id = ?')
            .get(topicId, req.session.userId);

        if (!topic) {
            return res.status(404).json({ error: 'Topic not found' });
        }

        db.prepare('DELETE FROM topics WHERE id = ?').run(topicId);
        res.json({ success: true });
    } catch (error) {
        console.error('Delete topic error:', error);
        res.status(500).json({ error: 'Failed to delete topic' });
    }
});

// ============== LINKS ==============

// Get all links for a page
router.get('/pages/:pageId/links', requireAuth, (req, res) => {
    try {
        const pageId = req.params.pageId;

        // Verify ownership
        const page = db.prepare('SELECT * FROM pages WHERE id = ? AND user_id = ?')
            .get(pageId, req.session.userId);

        if (!page) {
            return res.status(404).json({ error: 'Page not found' });
        }

        const links = db.prepare(`
            SELECT l.*,
                   GROUP_CONCAT(t.id || ':' || t.name || ':' || t.color, '|') as topics_str
            FROM links l
            LEFT JOIN link_topics lt ON l.id = lt.link_id
            LEFT JOIN topics t ON lt.topic_id = t.id
            WHERE l.page_id = ?
            GROUP BY l.id
            ORDER BY l.sort_order, l.created_at DESC
        `).all(pageId);

        // Parse topics
        const linksWithTopics = links.map(link => {
            const topics = link.topics_str ? link.topics_str.split('|').map(t => {
                const [id, name, color] = t.split(':');
                return { id: parseInt(id), name, color };
            }) : [];
            delete link.topics_str;
            return { ...link, topics };
        });

        res.json({ links: linksWithTopics, page });
    } catch (error) {
        console.error('Get links error:', error);
        res.status(500).json({ error: 'Failed to get links' });
    }
});

// Get all links for current user (across all pages)
router.get('/links', requireAuth, (req, res) => {
    try {
        const { search, topicId, pageId } = req.query;

        let query = `
            SELECT l.*, p.title as page_title, p.slug as page_slug,
                   GROUP_CONCAT(t.id || ':' || t.name || ':' || t.color, '|') as topics_str
            FROM links l
            JOIN pages p ON l.page_id = p.id
            LEFT JOIN link_topics lt ON l.id = lt.link_id
            LEFT JOIN topics t ON lt.topic_id = t.id
            WHERE l.user_id = ?
        `;
        const params = [req.session.userId];

        if (topicId) {
            query += ` AND l.id IN (SELECT link_id FROM link_topics WHERE topic_id = ?)`;
            params.push(topicId);
        }

        if (pageId) {
            query += ` AND l.page_id = ?`;
            params.push(pageId);
        }

        query += ` GROUP BY l.id`;

        if (search) {
            query = `
                SELECT * FROM (${query}) AS filtered
                WHERE title LIKE ? OR description LIKE ? OR url LIKE ?
            `;
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        query += ` ORDER BY created_at DESC`;

        const links = db.prepare(query).all(...params);

        // Parse topics
        const linksWithTopics = links.map(link => {
            const topics = link.topics_str ? link.topics_str.split('|').map(t => {
                const [id, name, color] = t.split(':');
                return { id: parseInt(id), name, color };
            }) : [];
            delete link.topics_str;
            return { ...link, topics };
        });

        res.json({ links: linksWithTopics });
    } catch (error) {
        console.error('Get all links error:', error);
        res.status(500).json({ error: 'Failed to get links' });
    }
});

// Get single link by ID
router.get('/links/:id', requireAuth, (req, res) => {
    try {
        const linkId = req.params.id;

        const link = db.prepare(`
            SELECT l.*, p.title as page_title, p.slug as page_slug
            FROM links l
            JOIN pages p ON l.page_id = p.id
            WHERE l.id = ? AND l.user_id = ?
        `).get(linkId, req.session.userId);

        if (!link) {
            return res.status(404).json({ error: 'Link not found' });
        }

        // Get topics for this link
        const topics = db.prepare(`
            SELECT t.* FROM topics t
            JOIN link_topics lt ON t.id = lt.topic_id
            WHERE lt.link_id = ?
        `).all(linkId);

        res.json({ link: { ...link, topics } });
    } catch (error) {
        console.error('Get link error:', error);
        res.status(500).json({ error: 'Failed to get link' });
    }
});

// Create link
router.post('/links', requireAuth, (req, res) => {
    try {
        const { pageId, title, url, description, article, topicIds, createShortUrl } = req.body;

        if (!pageId || !title || !url) {
            return res.status(400).json({ error: 'Page ID, title, and URL are required' });
        }

        // Verify page ownership
        const page = db.prepare('SELECT * FROM pages WHERE id = ? AND user_id = ?')
            .get(pageId, req.session.userId);

        if (!page) {
            return res.status(404).json({ error: 'Page not found' });
        }

        // Generate short code if requested
        let shortCode = null;
        if (createShortUrl) {
            shortCode = nanoid(8);
        }

        // Try to get favicon
        let favicon = null;
        try {
            const urlObj = new URL(url);
            favicon = `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`;
        } catch (e) {
            // Invalid URL, skip favicon
        }

        const result = db.prepare(`
            INSERT INTO links (user_id, page_id, title, url, short_code, description, article, favicon) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(req.session.userId, pageId, title, url, shortCode, description || '', article || '', favicon);

        const linkId = result.lastInsertRowid;

        // Add topic associations
        if (topicIds && topicIds.length > 0) {
            const insertTopicLink = db.prepare('INSERT INTO link_topics (link_id, topic_id) VALUES (?, ?)');
            for (const topicId of topicIds) {
                try {
                    insertTopicLink.run(linkId, topicId);
                } catch (e) {
                    // Skip invalid topic IDs
                }
            }
        }

        const link = db.prepare('SELECT * FROM links WHERE id = ?').get(linkId);

        // Get topics for response
        const topics = db.prepare(`
            SELECT t.* FROM topics t
            JOIN link_topics lt ON t.id = lt.topic_id
            WHERE lt.link_id = ?
        `).all(linkId);

        res.json({ success: true, link: { ...link, topics } });
    } catch (error) {
        console.error('Create link error:', error);
        res.status(500).json({ error: 'Failed to create link' });
    }
});

// Update link
router.put('/links/:id', requireAuth, (req, res) => {
    try {
        const linkId = req.params.id;
        const { title, url, description, article, topicIds, pageId, sortOrder, createShortUrl } = req.body;

        // Verify ownership
        const link = db.prepare('SELECT * FROM links WHERE id = ? AND user_id = ?')
            .get(linkId, req.session.userId);

        if (!link) {
            return res.status(404).json({ error: 'Link not found' });
        }

        const updates = ['updated_at = CURRENT_TIMESTAMP'];
        const params = [];

        if (title !== undefined) {
            updates.push('title = ?');
            params.push(title);
        }
        if (url !== undefined) {
            updates.push('url = ?');
            params.push(url);

            // Update favicon
            try {
                const urlObj = new URL(url);
                updates.push('favicon = ?');
                params.push(`https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`);
            } catch (e) { }
        }
        if (description !== undefined) {
            updates.push('description = ?');
            params.push(description);
        }
        if (article !== undefined) {
            updates.push('article = ?');
            params.push(article);
        }
        if (pageId !== undefined) {
            // Verify new page ownership
            const newPage = db.prepare('SELECT * FROM pages WHERE id = ? AND user_id = ?')
                .get(pageId, req.session.userId);
            if (!newPage) {
                return res.status(404).json({ error: 'Target page not found' });
            }
            updates.push('page_id = ?');
            params.push(pageId);
        }
        if (sortOrder !== undefined) {
            updates.push('sort_order = ?');
            params.push(sortOrder);
        }
        if (createShortUrl && !link.short_code) {
            updates.push('short_code = ?');
            params.push(nanoid(8));
        }

        params.push(linkId);
        db.prepare(`UPDATE links SET ${updates.join(', ')} WHERE id = ?`).run(...params);

        // Update topic associations
        if (topicIds !== undefined) {
            db.prepare('DELETE FROM link_topics WHERE link_id = ?').run(linkId);

            if (topicIds.length > 0) {
                const insertTopicLink = db.prepare('INSERT INTO link_topics (link_id, topic_id) VALUES (?, ?)');
                for (const topicId of topicIds) {
                    try {
                        insertTopicLink.run(linkId, topicId);
                    } catch (e) { }
                }
            }
        }

        const updatedLink = db.prepare('SELECT * FROM links WHERE id = ?').get(linkId);
        const topics = db.prepare(`
            SELECT t.* FROM topics t
            JOIN link_topics lt ON t.id = lt.topic_id
            WHERE lt.link_id = ?
        `).all(linkId);

        res.json({ success: true, link: { ...updatedLink, topics } });
    } catch (error) {
        console.error('Update link error:', error);
        res.status(500).json({ error: 'Failed to update link' });
    }
});

// Delete link
router.delete('/links/:id', requireAuth, (req, res) => {
    try {
        const linkId = req.params.id;

        const link = db.prepare('SELECT * FROM links WHERE id = ? AND user_id = ?')
            .get(linkId, req.session.userId);

        if (!link) {
            return res.status(404).json({ error: 'Link not found' });
        }

        db.prepare('DELETE FROM links WHERE id = ?').run(linkId);
        res.json({ success: true });
    } catch (error) {
        console.error('Delete link error:', error);
        res.status(500).json({ error: 'Failed to delete link' });
    }
});

// Generate short URL for existing link
router.post('/links/:id/shorten', requireAuth, (req, res) => {
    try {
        const linkId = req.params.id;

        const link = db.prepare('SELECT * FROM links WHERE id = ? AND user_id = ?')
            .get(linkId, req.session.userId);

        if (!link) {
            return res.status(404).json({ error: 'Link not found' });
        }

        if (link.short_code) {
            return res.json({ success: true, shortCode: link.short_code });
        }

        const shortCode = nanoid(8);
        db.prepare('UPDATE links SET short_code = ? WHERE id = ?').run(shortCode, linkId);

        res.json({ success: true, shortCode });
    } catch (error) {
        console.error('Shorten link error:', error);
        res.status(500).json({ error: 'Failed to generate short URL' });
    }
});

// ============== STATS ==============

router.get('/stats', requireAuth, (req, res) => {
    try {
        const stats = {
            totalLinks: db.prepare('SELECT COUNT(*) as count FROM links WHERE user_id = ?')
                .get(req.session.userId).count,
            totalPages: db.prepare('SELECT COUNT(*) as count FROM pages WHERE user_id = ?')
                .get(req.session.userId).count,
            totalTopics: db.prepare('SELECT COUNT(*) as count FROM topics WHERE user_id = ?')
                .get(req.session.userId).count,
            totalClicks: db.prepare('SELECT SUM(click_count) as count FROM links WHERE user_id = ?')
                .get(req.session.userId).count || 0,
            recentLinks: db.prepare(`
                SELECT l.*, p.title as page_title 
                FROM links l 
                JOIN pages p ON l.page_id = p.id 
                WHERE l.user_id = ? 
                ORDER BY l.created_at DESC 
                LIMIT 5
            `).all(req.session.userId),
            topLinks: db.prepare(`
                SELECT l.*, p.title as page_title 
                FROM links l 
                JOIN pages p ON l.page_id = p.id 
                WHERE l.user_id = ? 
                ORDER BY l.click_count DESC 
                LIMIT 5
            `).all(req.session.userId)
        };

        res.json({ stats });
    } catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({ error: 'Failed to get stats' });
    }
});

module.exports = router;
