/**
 * Post Content Toggle Functionality
 * Handles expand/collapse of long post content
 */

(function () {
    'use strict';

    /**
     * Toggle post content expansion
     */
    window.toggleContent = function (button, postId) {
        console.log('Toggling content for post:', postId);

        const post = document.querySelector(`[data-post-id="${postId}"]`);
        if (!post) {
            console.error('Post not found:', postId);
            return;
        }

        const excerpt = post.querySelector('.post-text');
        const fullContent = post.querySelector('.post-text-full');

        if (!fullContent) {
            console.error('Full content element not found for post:', postId);
            return;
        }

        if (fullContent.style.display === 'none' || !fullContent.style.display) {
            // Expand
            if (excerpt) excerpt.style.display = 'none';
            fullContent.style.display = 'block';
            button.textContent = 'Show less';
            button.setAttribute('aria-expanded', 'true');
        } else {
            // Collapse
            if (excerpt) excerpt.style.display = 'block';
            fullContent.style.display = 'none';
            button.textContent = 'Read more...';
            button.setAttribute('aria-expanded', 'false');
        }
    };

    console.log('✅ Post content toggle initialized');
})();
