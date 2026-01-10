/**
 * Load More Posts Functionality
 * Handles pagination and loading additional posts in the forum
 */

(function () {
    'use strict';

    let currentSkip = 10; // Start after initial 10 posts
    let isLoading = false;
    let hasMorePosts = true;
    let endMessageShown = false; // Track if end message is already shown

    /**
     * Initialize load more functionality
     */
    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(() => {
            initializeLoadMore();
            console.log('✅ Load More Posts functionality initialized');
        }, 100); // Small delay to ensure DOM is ready
    });

    /**
     * Initialize load more button and event listeners
     */
    function initializeLoadMore() {
        const loadMoreBtn = document.getElementById('loadMoreBtn');

        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', loadMorePosts);
            console.log('✅ Load More button event listener attached');
        } else {
            console.warn('⚠️ Load More button not found');
            // Check if end message should be shown initially
            checkInitialState();
        }

        console.log(`📊 Initial state: skip=${currentSkip}, hasMore=${hasMorePosts}`);
    }

    /**
     * Check initial state and show end message if needed
     */
    function checkInitialState() {
        const posts = document.querySelectorAll('.discussion-post');
        const loadMoreContainer = document.querySelector('.load-more-container');

        // If there's already an end message, don't add another
        if (loadMoreContainer && loadMoreContainer.querySelector('.end-message')) {
            endMessageShown = true;
            hasMorePosts = false;
            console.log('📢 End message already shown in template');
        }
    }

    /**
     * Load more posts from the server
     */
    async function loadMorePosts() {
        if (isLoading || !hasMorePosts || endMessageShown) {
            console.log(`⚠️ Cannot load more: isLoading=${isLoading}, hasMorePosts=${hasMorePosts}, endMessageShown=${endMessageShown}`);
            return;
        }

        console.log(`📥 Loading more posts starting from ${currentSkip}`);

        // Set loading state
        setLoadingState(true);

        try {
            // Use the correct API endpoint
            const response = await fetch(`/forum/api/posts/load-more?skip=${currentSkip}&limit=10`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to load posts');
            }

            console.log(`✅ Loaded ${data.posts.length} more posts`);
            console.log(`📊 Server says hasMore: ${data.hasMore}, total: ${data.totalPosts}`);

            // Update pagination state first
            currentSkip = data.nextSkip;
            hasMorePosts = data.hasMore;

            // Check if we actually got posts
            if (data.posts.length === 0 || !data.hasMore) {
                console.log('📭 No more posts available');
                hasMorePosts = false;
                if (!endMessageShown) {
                    showEndMessage();
                }
            } else {
                // Add new posts to the page
                addPostsToPage(data.posts);
            }

            console.log(`📊 Updated pagination: skip=${currentSkip}, hasMore=${hasMorePosts}`);

        } catch (error) {
            console.error('❌ Error loading more posts:', error);
            showErrorMessage('Failed to load more posts. Please try again.');
        } finally {
            setLoadingState(false);
        }
    }

    /**
     * Add new posts to the page
     */
    function addPostsToPage(posts) {
        const postsContainer = document.getElementById('postsContainer');
        const loadMoreContainer = document.querySelector('.load-more-container');

        if (!postsContainer) {
            console.error('Posts container not found');
            return;
        }

        posts.forEach((post, index) => {
            const postElement = createPostElement(post);

            // Add animation delay for staggered effect
            postElement.style.opacity = '0';
            postElement.style.transform = 'translateY(20px)';

            // Insert before the load more container
            if (loadMoreContainer) {
                postsContainer.insertBefore(postElement, loadMoreContainer);
            } else {
                postsContainer.appendChild(postElement);
            }

            // Animate the post in
            setTimeout(() => {
                postElement.style.transition = 'all 0.5s ease';
                postElement.style.opacity = '1';
                postElement.style.transform = 'translateY(0)';
            }, index * 100); // Staggered animation
        });

        // Reinitialize any functionality for new posts
        reinitializePostFunctionality();

        console.log(`✅ Added ${posts.length} posts to the page`);
    }

    /**
     * Create a post element from post data
     */
    function createPostElement(post) {
        const postDiv = document.createElement('div');
        postDiv.className = 'discussion-post';
        postDiv.setAttribute('data-post-id', post.postId);
        postDiv.setAttribute('data-category', post.category.slug);
        postDiv.setAttribute('data-user-id', post.userId);
        postDiv.setAttribute('data-created-date', post.createdAt);

        // Make post clickable
        postDiv.addEventListener('click', function (e) {
            // Don't navigate if clicking on buttons or interactive elements
            if (e.target.closest('button, .action-btn, .vote-btn, .comment-btn, .share-btn')) {
                return;
            }
            window.location.href = `/discussion-page/${post.postId}`;
        });

        postDiv.innerHTML = `
            <div class="post-meta" onclick="event.stopPropagation();">
                <div class="post-header">
                    <span class="user-info">
                        <img src="${post.user.avatar}" alt="User Icon" class="user-icon" />
                        <span class="username">${post.user.username}</span>
                        ${post.formattedDate}
                    </span>
                </div>

                <div class="post-meta-right">
                    <span class="post-category ${post.category.slug}">
                        ${post.category.icon} ${post.category.name}
                    </span>

                    <div class="discussion-actions">
                        ${getUserActionsHTML(post)}
                    </div>
                </div>
            </div>

            <h2 class="post-title post-clickable" title="View full post">${escapeHtml(post.title)}</h2>

            <div class="post-content post-clickable" title="View full post">
                <p class="post-text">${escapeHtml(post.excerpt)}</p>
                ${post.body && post.body.length > 150 ? `
                    <p class="post-text-full" style="display: none;">${escapeHtml(post.body)}</p>
                    <button class="read-more-btn" onclick="toggleContent(this, '${post.postId}'); event.stopPropagation();">
                        Read more...
                    </button>
                ` : ''}
            </div>

            <div class="post-actions">
                <button class="vote-btn" data-post-id="${post.postId}" title="Like this post">
                    🤍 <span class="vote-count">${post.voteCount || 0}</span>
                </button>
                <button class="comment-btn" onclick="viewPost('${post.postId}')">
                    💬 ${post.commentCount || 0}
                </button>
                <button class="share-btn" onclick="sharePost('${post.postId}')">
                    Share
                </button>
            </div>
        `;

        return postDiv;
    }

    /**
     * Get user-specific action buttons HTML
     */
    function getUserActionsHTML(post) {
        // Check if user is logged in and get user info from auth status
        if (!window.isUserAuthenticated || !window.currentUser) {
            return ''; // No actions for non-logged in users
        }

        let actionsHTML = '';

        // Check if user is admin or owns the post
        if (window.currentUser.isAdmin) {
            actionsHTML = `<button class="action-btn delete-btn" title="Delete Post" data-post-id="${post.postId}">Delete</button>`;
        } else if (window.currentUser.userId === post.userId) {
            actionsHTML = `<button class="action-btn edit-btn" title="Edit Post" data-post-id="${post.postId}">Edit</button>`;
        }

        return actionsHTML;
    }

    /**
     * Set loading state for the load more button
     */
    function setLoadingState(loading) {
        isLoading = loading;
        const loadMoreBtn = document.getElementById('loadMoreBtn');
        const loadingIndicator = document.getElementById('loadingIndicator');

        if (loadMoreBtn && loadingIndicator) {
            if (loading) {
                loadMoreBtn.style.display = 'none';
                loadingIndicator.style.display = 'block';
            } else {
                // Only show the button again if there are more posts and end message not shown
                if (hasMorePosts && !endMessageShown) {
                    loadMoreBtn.style.display = 'block';
                }
                loadingIndicator.style.display = 'none';
            }
        }
    }

    /**
     * Show end of posts message - only once
     */
    function showEndMessage() {
        if (endMessageShown) {
            console.log('📢 End message already shown, skipping');
            return;
        }

        const loadMoreContainer = document.querySelector('.load-more-container');

        if (loadMoreContainer) {
            // Clear existing content and show end message
            loadMoreContainer.innerHTML = `
                <div class="end-message">
                    <p>🎉 You've seen all posts! Check back later for new discussions.</p>
                </div>
            `;

            endMessageShown = true;
            hasMorePosts = false;
            console.log('📢 End message displayed - no more posts available');
        }
    }

    /**
     * Show error message
     */
    function showErrorMessage(message) {
        const loadMoreContainer = document.querySelector('.load-more-container');

        if (loadMoreContainer && !endMessageShown) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            errorDiv.style.cssText = `
                background: #f8d7da;
                color: #721c24;
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
                text-align: center;
                border: 1px solid #f5c6cb;
            `;
            errorDiv.innerHTML = `
                <p>${message}</p>
                <button onclick="this.parentElement.remove()" style="
                    background: #721c24;
                    color: white;
                    border: none;
                    padding: 5px 10px;
                    border-radius: 4px;
                    margin-top: 10px;
                    cursor: pointer;
                ">Dismiss</button>
            `;

            // Insert before the load more button
            const loadMoreBtn = document.getElementById('loadMoreBtn');
            if (loadMoreBtn) {
                loadMoreContainer.insertBefore(errorDiv, loadMoreBtn);
            } else {
                loadMoreContainer.appendChild(errorDiv);
            }

            // Auto-remove after 5 seconds
            setTimeout(() => {
                if (errorDiv.parentNode) {
                    errorDiv.remove();
                }
            }, 5000);
        }
    }

    /**
     * Reinitialize functionality for newly added posts
     */
    function reinitializePostFunctionality() {
        // Reinitialize vote functionality if it exists
        if (window.initializeVoting) {
            window.initializeVoting();
        }

        // Reinitialize edit functionality if it exists
        if (window.reinitializeEditButtons) {
            window.reinitializeEditButtons();
        }

        // Reinitialize any other post functionality
        if (window.initializePostInteractions) {
            window.initializePostInteractions();
        }

        console.log('🔄 Reinitialized functionality for new posts');
    }

    /**
     * Escape HTML to prevent XSS
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Global functions for post interactions
     */
    window.viewPost = function (postId) {
        window.location.href = `/discussion-page/${postId}`;
    };

    window.sharePost = function (postId) {
        const url = `${window.location.origin}/discussion-page/${postId}`;

        if (navigator.share) {
            navigator.share({
                title: 'Beauty Forum Discussion',
                text: 'Check out this discussion!',
                url: url
            }).catch(err => console.log('Error sharing:', err));
        } else {
            navigator.clipboard.writeText(url).then(() => {
                showNotification('Link copied to clipboard!', 'success');
            }).catch(() => {
                console.log('Share URL:', url);
                showNotification('Unable to copy link', 'error');
            });
        }
    };

    /**
     * Show notification (if notification system exists)
     */
    function showNotification(message, type) {
        if (window.showNotification && typeof window.showNotification === 'function') {
            window.showNotification(message, type);
        } else {
            // Fallback to console log
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Make functions globally available
    window.loadMorePosts = loadMorePosts;
    window.initializeLoadMore = initializeLoadMore;

    console.log('📥 Load More Posts module loaded');
})();
