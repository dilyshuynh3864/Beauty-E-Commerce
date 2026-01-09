/**
 * Enhanced Edit Mode Handler
 * Manages edit mode state and prevents navigation during editing
 */

(function () {
    'use strict';

    // Edit mode state management
    let activeEditSessions = new Set();

    // Function to enter edit mode
    window.enterEditMode = function (postId) {
        activeEditSessions.add(postId);
        window.editModeActive = activeEditSessions.size > 0;

        const postElement = document.querySelector(`[data-post-id="${postId}"]`);
        if (postElement) {
            postElement.classList.add('edit-mode');

            // Disable all clickable elements in this post
            const clickableElements = postElement.querySelectorAll('.post-clickable');
            clickableElements.forEach(el => {
                el.style.pointerEvents = 'none';
                el.style.cursor = 'default';
            });
        }

        console.log(`✏️ Edit mode enabled for post ${postId}`);
    };

    // Function to exit edit mode
    window.exitEditMode = function (postId) {
        activeEditSessions.delete(postId);
        window.editModeActive = activeEditSessions.size > 0;

        const postElement = document.querySelector(`[data-post-id="${postId}"]`);
        if (postElement) {
            postElement.classList.remove('edit-mode');

            // Re-enable all clickable elements in this post
            const clickableElements = postElement.querySelectorAll('.post-clickable');
            clickableElements.forEach(el => {
                el.style.pointerEvents = '';
                el.style.cursor = '';
            });
        }

        console.log(`✅ Edit mode disabled for post ${postId}`);
    };

    // Enhanced navigation blocker
    window.isNavigationBlocked = function () {
        return window.editModeActive || activeEditSessions.size > 0;
    };

    // Initialize edit mode state
    window.editModeActive = false;

    console.log('✅ Enhanced edit mode handler initialized');
})();
