const express = require('express');
const router = express.Router();
const analyticsConfig = require('../config/analytics');

// Rate limiting storage
const rateLimitMap = new Map();

// Clean up old rate limit entries every 5 minutes
setInterval(() => {
    const now = Date.now();
    for (const [key, data] of rateLimitMap.entries()) {
        if (now - data.timestamp > 60000) {
            rateLimitMap.delete(key);
        }
    }
}, 5 * 60 * 1000);

// Get client IP
function getClientIP(req) {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
        req.headers['x-real-ip'] ||
        req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        'unknown';
}

// Check rate limit
function checkRateLimit(ip) {
    const now = Date.now();
    const data = rateLimitMap.get(ip);

    if (!data || now - data.timestamp > 60000) {
        rateLimitMap.set(ip, { count: 1, timestamp: now });
        return true;
    }

    if (data.count >= analyticsConfig.RATE_LIMIT) {
        return false;
    }

    data.count++;
    return true;
}

// Parse referrer to identify source
function parseReferrer(referrer) {
    if (!referrer) return { source: 'Direct', medium: 'none' };

    const url = referrer.toLowerCase();

    const sources = [
        { pattern: /facebook\.com|fb\.com|fb\.me|m\.facebook/, source: 'Facebook', medium: 'social' },
        { pattern: /zalo\.me|zalo\.vn|chat\.zalo/, source: 'Zalo', medium: 'social' },
        { pattern: /messenger\.com|m\.me/, source: 'Messenger', medium: 'social' },
        { pattern: /instagram\.com/, source: 'Instagram', medium: 'social' },
        { pattern: /twitter\.com|t\.co|x\.com/, source: 'Twitter/X', medium: 'social' },
        { pattern: /tiktok\.com/, source: 'TikTok', medium: 'social' },
        { pattern: /youtube\.com|youtu\.be/, source: 'YouTube', medium: 'social' },
        { pattern: /linkedin\.com/, source: 'LinkedIn', medium: 'social' },
        { pattern: /telegram\.org|t\.me/, source: 'Telegram', medium: 'social' },
        { pattern: /discord\.com|discord\.gg/, source: 'Discord', medium: 'social' },
        { pattern: /reddit\.com/, source: 'Reddit', medium: 'social' },
        { pattern: /threads\.net/, source: 'Threads', medium: 'social' },
        { pattern: /google\.com|google\.co/, source: 'Google', medium: 'organic' },
        { pattern: /bing\.com/, source: 'Bing', medium: 'organic' },
        { pattern: /yahoo\.com/, source: 'Yahoo', medium: 'organic' },
        { pattern: /duckduckgo\.com/, source: 'DuckDuckGo', medium: 'organic' },
        { pattern: /baidu\.com/, source: 'Baidu', medium: 'organic' },
    ];

    for (const { pattern, source, medium } of sources) {
        if (pattern.test(url)) {
            return { source, medium };
        }
    }

    // Extract domain for unknown referrers
    try {
        const domain = new URL(referrer).hostname.replace('www.', '');
        return { source: domain, medium: 'referral' };
    } catch {
        return { source: 'Unknown', medium: 'referral' };
    }
}

// Format activity for Discord
function formatDiscordEmbed(data) {
    const { activity, location, referrer, userAgent, page, timestamp, ip, sessionId, extra } = data;
    const { source, medium } = parseReferrer(referrer);

    // Activity type emojis
    const activityEmojis = {
        'page_view': '👁️',
        'link_click': '🔗',
        'profile_view': '👤',
        'readme_expand': '📖',
        'search': '🔍',
        'filter_change': '🏷️',
        'session_start': '🚀',
        'session_end': '👋'
    };

    const emoji = activityEmojis[activity] || '📊';

    // Color based on activity type
    const colors = {
        'page_view': 0x3498db,      // Blue
        'link_click': 0x2ecc71,     // Green
        'profile_view': 0x9b59b6,   // Purple
        'readme_expand': 0xf39c12,  // Orange
        'search': 0x1abc9c,         // Teal
        'filter_change': 0xe74c3c,  // Red
        'session_start': 0x27ae60,  // Dark Green
        'session_end': 0x95a5a6     // Gray
    };

    const color = colors[activity] || 0x7289da;

    // Parse user agent
    const browser = parseUserAgent(userAgent);

    const fields = [
        {
            name: '📍 Vị trí',
            value: location?.city
                ? `${location.city}, ${location.region || ''} ${location.country || ''}\n🌐 IP: \`${ip}\``
                : `🌐 IP: \`${ip}\``,
            inline: true
        },
        {
            name: '🔗 Nguồn truy cập',
            value: `**${source}**\n${medium}`,
            inline: true
        },
        {
            name: '📱 Thiết bị',
            value: browser,
            inline: true
        },
        {
            name: '📄 Trang',
            value: page || 'N/A',
            inline: true
        }
    ];

    // Add extra data if available
    if (extra) {
        if (extra.linkTitle) {
            fields.push({
                name: '🔗 Link clicked',
                value: extra.linkTitle,
                inline: true
            });
        }
        if (extra.searchQuery) {
            fields.push({
                name: '🔍 Tìm kiếm',
                value: extra.searchQuery,
                inline: true
            });
        }
        if (extra.profileUsername) {
            fields.push({
                name: '👤 Profile xem',
                value: `@${extra.profileUsername}`,
                inline: true
            });
        }
    }

    return {
        embeds: [{
            title: `${emoji} ${formatActivityName(activity)}`,
            color: color,
            fields: fields,
            footer: {
                text: `Session: ${sessionId?.substring(0, 8) || 'N/A'} • KLink Analytics`
            },
            timestamp: timestamp || new Date().toISOString()
        }]
    };
}

function formatActivityName(activity) {
    const names = {
        'page_view': 'Xem trang',
        'link_click': 'Click link',
        'profile_view': 'Xem profile',
        'readme_expand': 'Mở README',
        'search': 'Tìm kiếm',
        'filter_change': 'Thay đổi filter',
        'session_start': 'Bắt đầu session',
        'session_end': 'Kết thúc session'
    };
    return names[activity] || activity;
}

function parseUserAgent(ua) {
    if (!ua) return 'Unknown';

    // Detect browser
    let browser = 'Unknown';
    if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Edg')) browser = 'Edge';
    else if (ua.includes('Chrome')) browser = 'Chrome';
    else if (ua.includes('Safari')) browser = 'Safari';
    else if (ua.includes('Opera') || ua.includes('OPR')) browser = 'Opera';

    // Detect OS
    let os = 'Unknown';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Mac')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

    // Detect device type
    const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
    const device = isMobile ? '📱' : '💻';

    return `${device} ${browser} / ${os}`;
}

// Send to Discord webhook
async function sendToDiscord(embedData) {
    if (!analyticsConfig.DISCORD_WEBHOOK_URL) {
        console.log('[Analytics] Discord webhook URL not configured');
        return false;
    }

    try {
        const response = await fetch(analyticsConfig.DISCORD_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(embedData)
        });

        if (!response.ok) {
            console.error('[Analytics] Discord webhook error:', response.status);
            return false;
        }

        return true;
    } catch (error) {
        console.error('[Analytics] Failed to send to Discord:', error.message);
        return false;
    }
}

// Get location from IP using free API
async function getLocationFromIP(ip) {
    // Skip for localhost
    if (ip === '127.0.0.1' || ip === '::1' || ip === 'unknown' || ip.startsWith('192.168') || ip.startsWith('10.')) {
        return { city: 'Local', region: '', country: 'Development' };
    }

    try {
        const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,regionName,city`);
        const data = await response.json();

        if (data.status === 'success') {
            return {
                city: data.city,
                region: data.regionName,
                country: data.country
            };
        }
    } catch (error) {
        console.error('[Analytics] IP lookup failed:', error.message);
    }

    return null;
}

// Main analytics endpoint
router.post('/log', async (req, res) => {
    if (!analyticsConfig.ANALYTICS_ENABLED) {
        return res.json({ success: true, message: 'Analytics disabled' });
    }

    const ip = getClientIP(req);

    // Check rate limit
    if (!checkRateLimit(ip)) {
        return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const { activity, page, referrer, sessionId, extra } = req.body;

    if (!activity) {
        return res.status(400).json({ error: 'Activity is required' });
    }

    // Get location from IP
    const location = await getLocationFromIP(ip);

    // Prepare data
    const logData = {
        activity,
        page,
        referrer,
        sessionId,
        extra,
        ip,
        location,
        userAgent: req.headers['user-agent'],
        timestamp: new Date().toISOString()
    };

    // Format and send to Discord
    const embedData = formatDiscordEmbed(logData);
    await sendToDiscord(embedData);

    res.json({ success: true });
});

// Batch log endpoint for multiple events
router.post('/batch', async (req, res) => {
    if (!analyticsConfig.ANALYTICS_ENABLED) {
        return res.json({ success: true, message: 'Analytics disabled' });
    }

    const ip = getClientIP(req);

    if (!checkRateLimit(ip)) {
        return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const { events } = req.body;

    if (!Array.isArray(events) || events.length === 0) {
        return res.status(400).json({ error: 'Events array is required' });
    }

    // Limit batch size
    const limitedEvents = events.slice(0, 10);
    const location = await getLocationFromIP(ip);

    for (const event of limitedEvents) {
        const logData = {
            ...event,
            ip,
            location,
            userAgent: req.headers['user-agent'],
            timestamp: event.timestamp || new Date().toISOString()
        };

        const embedData = formatDiscordEmbed(logData);
        await sendToDiscord(embedData);

        // Small delay to avoid Discord rate limit
        await new Promise(r => setTimeout(r, 500));
    }

    res.json({ success: true, processed: limitedEvents.length });
});

module.exports = router;
