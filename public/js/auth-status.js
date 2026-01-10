/**
 * Authentication Status Module
 * Fetches and stores user authentication status globally
 */

(function () {
    'use strict';

    // Global auth status object
    window.authStatus = {
        authenticated: false,
        user: null,
        loading: true
    };

    /**
     * Fetch authentication status from server
     */
    async function fetchAuthStatus() {
        try {
            console.log('🔍 Fetching authentication status...');

            const response = await fetch('/api/check-auth', {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            // Update global auth status
            window.authStatus = {
                authenticated: data.authenticated || false,
                user: data.user || null,
                loading: false
            };

            console.log('✅ Auth status loaded:', window.authStatus);

            // Dispatch custom event for other scripts to listen to
            const authEvent = new CustomEvent('authStatusLoaded', {
                detail: window.authStatus
            });
            document.dispatchEvent(authEvent);

            return window.authStatus;

        } catch (error) {
            console.error('❌ Error fetching auth status:', error);
            window.authStatus = {
                authenticated: false,
                user: null,
                loading: false,
                error: error.message
            };

            // Dispatch error event
            const errorEvent = new CustomEvent('authStatusError', {
                detail: { error: error.message }
            });
            document.dispatchEvent(errorEvent);

            return window.authStatus;
        }
    }

    // Fetch auth status immediately when script loads
    fetchAuthStatus();

    // Also expose the fetch function globally for manual refresh
    window.refreshAuthStatus = fetchAuthStatus;

    console.log('📝 Auth Status module loaded');
})();
