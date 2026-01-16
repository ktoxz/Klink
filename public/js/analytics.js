/**
 * KLink Analytics - Client-side tracking script
 * Tracks user activities and sends to server
 */
(function () {
    'use strict';

    // Configuration
    const ANALYTICS_ENDPOINT = '/analytics/log';
    const SESSION_KEY = 'klink_session';
    const DEBOUNCE_TIME = 1000; // Debounce rapid events

    // Generate or get session ID
    function getSessionId() {
        let sessionId = sessionStorage.getItem(SESSION_KEY);
        if (!sessionId) {
            sessionId = 'sess_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
            sessionStorage.setItem(SESSION_KEY, sessionId);
        }
        return sessionId;
    }

    // Get referrer source
    function getReferrer() {
        // Check UTM parameters first
        const urlParams = new URLSearchParams(window.location.search);
        const utmSource = urlParams.get('utm_source');
        if (utmSource) {
            return `utm:${utmSource}`;
        }

        // Check document referrer
        return document.referrer || 'direct';
    }

    // Send analytics event
    async function sendEvent(activity, extra = {}) {
        try {
            const data = {
                activity,
                page: window.location.pathname,
                referrer: getReferrer(),
                sessionId: getSessionId(),
                extra
            };

            // Use sendBeacon if available (better for page unload events)
            if (navigator.sendBeacon && activity === 'session_end') {
                navigator.sendBeacon(ANALYTICS_ENDPOINT, JSON.stringify(data));
                return;
            }

            await fetch(ANALYTICS_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } catch (error) {
            // Silently fail - don't disrupt user experience
            console.debug('[Analytics] Event failed:', error);
        }
    }

    // Debounce function
    function debounce(func, wait) {
        let timeout;
        return function (...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    // Track page view on load
    function trackPageView() {
        // Determine page type from URL
        const path = window.location.pathname;
        let pageType = 'page_view';
        let extra = {};

        if (path.startsWith('/u/')) {
            pageType = 'profile_view';
            const parts = path.split('/');
            if (parts[2]) {
                extra.profileUsername = parts[2];
            }
        }

        sendEvent(pageType, extra);
    }

    // Track link clicks
    function trackLinkClick(linkTitle, linkUrl) {
        sendEvent('link_click', { linkTitle, linkUrl });
    }

    // Track README expand
    function trackReadmeExpand() {
        sendEvent('readme_expand');
    }

    // Track search (debounced)
    const trackSearch = debounce((query) => {
        if (query && query.length >= 2) {
            sendEvent('search', { searchQuery: query });
        }
    }, DEBOUNCE_TIME);

    // Track filter changes
    function trackFilterChange(filterType, value) {
        sendEvent('filter_change', { filterType, filterValue: value });
    }

    // Track session end
    function trackSessionEnd() {
        sendEvent('session_end');
    }

    // Initialize tracking
    function init() {
        // Track initial page view
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', trackPageView);
        } else {
            trackPageView();
        }

        // Track session end on page unload
        window.addEventListener('beforeunload', trackSessionEnd);

        // Track visibility changes (tab switch)
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                // Could track 'tab_hidden' event
            }
        });
    }

    // Expose API globally
    window.KLinkAnalytics = {
        trackLinkClick,
        trackReadmeExpand,
        trackSearch,
        trackFilterChange,
        sendEvent
    };

    // Initialize
    init();
})();
