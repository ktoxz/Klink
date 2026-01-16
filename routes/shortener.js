const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Short URL redirect
router.get('/:code', (req, res) => {
    try {
        const shortCode = req.params.code;

        const link = db.prepare(`
            SELECT l.*, u.username, u.is_public as user_public, p.is_public as page_public
            FROM links l
            JOIN users u ON l.user_id = u.id
            JOIN pages p ON l.page_id = p.id
            WHERE l.short_code = ?
        `).get(shortCode);

        if (!link) {
            return res.status(404).send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Link Not Found - KLink</title>
                    <style>
                        body { font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #f3f4f6; }
                        .container { text-align: center; padding: 2rem; background: white; border-radius: 1rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
                        h1 { color: #ef4444; }
                        a { color: #6366f1; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>🔗 Link Not Found</h1>
                        <p>The short link you're looking for doesn't exist.</p>
                        <a href="/">Go to KLink</a>
                    </div>
                </body>
                </html>
            `);
        }

        // Increment click count
        db.prepare('UPDATE links SET click_count = click_count + 1 WHERE id = ?').run(link.id);

        // Redirect to actual URL
        res.redirect(link.url);
    } catch (error) {
        console.error('Short URL redirect error:', error);
        res.status(500).send('Error redirecting');
    }
});

module.exports = router;
