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

// Load more posts functionality
let currentPage = 1;
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loadingIndicator = document.getElementById('loadingIndicator');

if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', loadMorePosts);
}

async function loadMorePosts() {
    currentPage++;

    // Show loading state
    loadMoreBtn.style.display = 'none';
    loadingIndicator.style.display = 'block';

    try {
        const response = await fetch(`/api/posts?page=${currentPage}&limit=10`);
        const data = await response.json();

        if (data.posts && data.posts.length > 0) {
            appendPostsToContainer(data.posts);

            if (!data.pagination.hasMore) {
                loadMoreBtn.style.display = 'none';
                showEndMessage();
            } else {
                loadMoreBtn.style.display = 'block';
            }
        } else {
            loadMoreBtn.style.display = 'none';
            showEndMessage();
        }

    } catch (error) {
        console.error('Error loading more posts:', error);
        showNotification('Failed to load more posts', 'error');
        loadMoreBtn.style.display = 'block';
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

function appendPostsToContainer(posts) {
    const container = document.getElementById('postsContainer');

    posts.forEach(post => {
        const postHTML = createPostHTML(post);
        container.insertAdjacentHTML('beforeend', postHTML);
    });

    // Re-initialize functionality for new posts
    if (typeof makePostsClickable === 'function') {
        makePostsClickable();
    }
}

function createPostHTML(post) {
    const excerpt = post.body && post.body.length > 150 ? post.body.substring(0, 150) + '...' : (post.body || 'No content available');
    const readMoreBtn = post.body && post.body.length > 150 ?
        `<button class="read-more-btn" onclick="toggleContent(this, '${post.postId}')">Read more...</button>` : '';

    // Ensure category has default values
    const category = post.category || {
        name: 'General',
        slug: 'general',
        icon: '💬',
        color: '#6c757d'
    };
    const categorySlug = category.slug || 'general';
    const categoryName = category.name || 'General';
    const categoryIcon = category.icon || '💬';
    const categoryColor = category.color || '#6c757d';

    // Use random avatar function
    const userAvatar = post.user?.avatar || getRandomAvatar();

    return `
        <div class="discussion-post" 
             data-post-id="${post.postId}" 
             data-category="${categorySlug}"
             data-user-id="${post.userId || 'unknown'}">
          
          <div class="post-meta">
            <div class="post-header">
              <span class="user-info">
                <img src="${userAvatar}" alt="User Icon" class="user-icon" />
                <span class="username">${post.user?.username || '@Unknown'}</span> 
                <span class="post-time">• ${post.timeAgo || 'Just now'}</span>
              </span>
              <div class="post-category-container">
                <span class="post-category ${categorySlug}" 
                      style="background-color: ${categoryColor};">
                  ${categoryIcon} ${categoryName}
                </span>
              </div>
            </div>
            
            <div class="discussion-actions">
              <button class="action-btn edit-btn" title="Edit Post">Edit</button>
              <button class="action-btn delete-btn" title="Delete Post">Delete</button>
            </div>
          </div>
          
          <h2 class="post-title">${post.title || 'Untitled Post'}</h2>
          
          <div class="post-content">
            <p class="post-text">${excerpt}</p>
            <p class="post-text-full" style="display: none;">${post.body || 'No content available'}</p>
            ${readMoreBtn}
          </div>

          <div class="post-stats">
            <span class="comment-count">
              💬 ${post.commentCount || 0} comment${(post.commentCount || 0) !== 1 ? 's' : ''}
            </span>
            <span class="post-date">📅 ${post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Unknown date'}</span>
            <span class="post-id">#${post.postId || 'UNKNOWN'}</span>
          </div>

          <div class="post-actions">
            <button class="vote-btn" data-post-id="${post.postId}">
              ❤️ <span class="vote-count">0</span>
            </button>
            <button class="comment-btn" onclick="viewPost('${post.postId}')">
              💬 Reply
            </button>
            <button class="share-btn" onclick="sharePost('${post.postId}')">
              📤 Share
            </button>
          </div>
        </div>
    `;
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

function showEndMessage() {
    const container = document.getElementById('postsContainer');
    const endMessageHTML = `
        <div class="end-message">
            <p>🎉 You've seen all posts! Check back later for new discussions.</p>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', endMessageHTML);
}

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