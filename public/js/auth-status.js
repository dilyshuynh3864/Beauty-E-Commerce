/**
 * Initialize user authentication status from server-rendered data
 * This script should be loaded before other scripts that depend on auth status
 */

(function () {
    'use strict';

    // Get authentication data from data attributes on body element
    const bodyElement = document.body;
    const isAuthenticated = bodyElement.getAttribute('data-user-authenticated') === 'true';
    const userDataStr = bodyElement.getAttribute('data-user-info');

    // Parse user data if available
    let userData = null;
    if (userDataStr && userDataStr !== 'null') {
        try {
            userData = JSON.parse(userDataStr);
        } catch (e) {
            console.error('❌ Failed to parse user data:', e);
            userData = null;
        }
    }

    // Set global variables for authentication status
    window.isUserAuthenticated = isAuthenticated;
    window.currentUser = userData;

    // Log authentication status
    console.log('🔐 User authentication status:', window.isUserAuthenticated);
    console.log('👤 Current user:', window.currentUser);

    // Optional: Dispatch custom event when auth status is loaded
    const authLoadedEvent = new CustomEvent('authStatusLoaded', {
        detail: {
            authenticated: isAuthenticated,
            user: userData
        }
    });
    document.dispatchEvent(authLoadedEvent);
})();
