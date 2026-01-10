// Navigation functions
function viewPost(postId) {
    // Check if edit mode is active
    if (window.editModeActive) {
        console.log('Edit mode is active, preventing navigation to post:', postId);
        return;
    }

    console.log('Navigating to post:', postId);
    window.location.href = `/discussion-page/${postId}`;
}

function sharePost(postId) {
    const url = `${window.location.origin}/discussion-page/${postId}`;
    if (navigator.share) {
        navigator.share({
            title: 'Check out this discussion',
            url: url
        });
    } else {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(url).then(() => {
            showNotification('Link copied to clipboard!', 'success');
        }).catch(() => {
            console.log('Share URL:', url);
            showNotification('Unable to copy link', 'error');
        });
    }
}

/**
 * Toggle post content expansion
 */
function toggleContent(button, postId) {
    // Stop event propagation to prevent post redirect
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }

    const post = document.querySelector(`[data-post-id="${postId}"]`);
    if (!post) return;

    const excerpt = post.querySelector('.post-text');
    const fullContent = post.querySelector('.post-text-full');

    if (fullContent && fullContent.style.display === 'none') {
        // Expand
        if (excerpt) excerpt.style.display = 'none';
        fullContent.style.display = 'block';
        button.textContent = 'Show less';
    } else if (fullContent) {
        // Collapse
        if (excerpt) excerpt.style.display = 'block';
        fullContent.style.display = 'none';
        button.textContent = 'Read more...';
    }
}

// Make function globally available
window.toggleContent = toggleContent;

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
        <span class="notification-text">${message}</span>
    `;

    document.body.appendChild(notification);

    // Show notification
    setTimeout(() => notification.classList.add('show'), 100);

    // Hide and remove notification
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Prevent clicks on post headers from triggering post navigation
document.addEventListener('DOMContentLoaded', function () {
    const postMetas = document.querySelectorAll('.post-meta');

    postMetas.forEach(meta => {
        meta.addEventListener('click', function (e) {
            e.stopPropagation();
            e.preventDefault();
        });
    });

    // Make post bodies clickable (title and content)
    const posts = document.querySelectorAll('.discussion-post');

    posts.forEach(post => {
        const postId = post.dataset.postId;

        // Add click handler to title
        const title = post.querySelector('.post-title');
        if (title) {
            title.addEventListener('click', function (e) {
                // Check if edit mode is active
                if (window.editModeActive) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }

                if (!e.target.closest('button, a')) {
                    viewPost(postId);
                }
            });
        }

        // Add click handler to content area
        const content = post.querySelector('.post-content');
        if (content) {
            content.addEventListener('click', function (e) {
                // Check if edit mode is active
                if (window.editModeActive) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }

                // Don't redirect if clicking on read-more button
                if (!e.target.closest('button, a')) {
                    viewPost(postId);
                }
            });
        }
    });

    // Initialize delete functionality for admin users
    initializeDeleteButtons();
});

/**
 * Initialize delete button functionality
 */
function initializeDeleteButtons() {
    const deleteButtons = document.querySelectorAll('.delete-btn');

    deleteButtons.forEach(button => {
        button.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            const postId = this.getAttribute('data-post-id');
            if (postId) {
                deletePost(postId);
            }
        });
    });
}

// Make reinitializeEditButtons globally available for load-more-posts.js
window.reinitializeEditButtons = initializeDeleteButtons;

/**
 * Delete post function for admin users
 */
async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
        return;
    }

    const postElement = document.querySelector(`[data-post-id="${postId}"]`);
    if (!postElement) {
        console.error('Post element not found');
        return;
    }

    // Show loading state
    postElement.classList.add('deleting');

    try {
        const response = await fetch(`/api/posts/${postId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        const result = await response.json();

        if (result.success) {
            // Animate removal
            postElement.style.transition = 'all 0.5s ease-out';
            postElement.style.opacity = '0';
            postElement.style.transform = 'translateX(-100%)';

            setTimeout(() => {
                postElement.remove();
                showNotification('Post deleted successfully!', 'success');

                // Check if this was the last post
                const remainingPosts = document.querySelectorAll('.discussion-post');
                if (remainingPosts.length === 0) {
                    showEmptyState();
                }
            }, 500);
        } else {
            throw new Error(result.error || 'Failed to delete post');
        }
    } catch (error) {
        console.error('Error deleting post:', error);
        postElement.classList.remove('deleting');
        showNotification('Failed to delete post. Please try again.', 'error');
    }
}

/**
 * Show empty state when no posts remain
 */
function showEmptyState() {
    const container = document.getElementById('postsContainer');
    if (container) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <h3>No Posts Available</h3>
                <p>All posts have been removed or no posts exist yet.</p>
                <button class="btn-primary" onclick="location.reload()">
                    🔄 Refresh Page
                </button>
            </div>
        `;
    }
}

// Make showNotification globally available
window.showNotification = showNotification;