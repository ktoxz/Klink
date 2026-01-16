// Discord Webhook Configuration for Analytics
module.exports = {
    // Set your Discord webhook URL here or use environment variable
    DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL || '',

    // Enable/disable analytics logging
    ANALYTICS_ENABLED: process.env.ANALYTICS_ENABLED !== 'false',

    // Rate limiting (max logs per IP per minute)
    RATE_LIMIT: parseInt(process.env.ANALYTICS_RATE_LIMIT) || 30,

    // Activity types to track
    TRACK_ACTIVITIES: {
        PAGE_VIEW: true,
        LINK_CLICK: true,
        PROFILE_VIEW: true,
        README_EXPAND: true,
        SEARCH: true,
        FILTER_CHANGE: true
    }
};
